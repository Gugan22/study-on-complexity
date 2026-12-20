"use client";

import { useState } from "react";

type Span = { id: number; start: number; end: number };
type RunResult = { label: string; totalMs: number; spans: Span[] };

function fakeFetch(id: number, delay = 50): Promise<number> {
  return new Promise((r) => setTimeout(() => r(id), delay));
}

export function LiveWaterfallDemo({ interactive = true }: { interactive?: boolean }) {
  const [runs, setRuns] = useState<RunResult[]>([]);
  const [running, setRunning] = useState(false);

  const count = 20; // 20 calls at 50 ms so sequential = ~1000 ms, capped(5) = ~200 ms, Promise.all = ~50 ms

  const runLive = async () => {
    setRunning(true);
    const out: RunResult[] = [];

    // 1. Sequential
    const t0 = performance.now();
    const seqSpans: Span[] = [];
    for (let i = 0; i < count; i++) {
      const s = performance.now() - t0;
      await fakeFetch(i, 45);
      seqSpans.push({ id: i, start: s, end: performance.now() - t0 });
    }
    out.push({ label: "Sequential (20 × 45ms)", totalMs: Math.round(performance.now() - t0), spans: seqSpans });
    setRuns([...out]);

    // 2. Promise.all
    const t1 = performance.now();
    const allSpans: Span[] = [];
    await Promise.all(
      Array.from({ length: count }, async (_, i) => {
        const s = performance.now() - t1;
        await fakeFetch(i, 45);
        allSpans.push({ id: i, start: s, end: performance.now() - t1 });
      })
    );
    out.push({ label: "Promise.all (all at once)", totalMs: Math.round(performance.now() - t1), spans: allSpans });
    setRuns([...out]);

    // 3. Capped at 5
    const t2 = performance.now();
    const capSpans: Span[] = [];
    let nextIdx = 0;
    const worker = async () => {
      while (nextIdx < count) {
        const i = nextIdx++;
        const s = performance.now() - t2;
        await fakeFetch(i, 45);
        capSpans.push({ id: i, start: s, end: performance.now() - t2 });
      }
    };
    await Promise.all(Array.from({ length: 5 }, worker));
    out.push({ label: "Capped concurrency (5)", totalMs: Math.round(performance.now() - t2), spans: capSpans });
    setRuns([...out]);
    setRunning(false);
  };

  const maxMs = Math.max(200, ...runs.map((r) => r.totalMs));

  return (
    <div style={{ border: "1px solid var(--border)", background: "var(--panel-bg)", padding: "14px 18px", pointerEvents: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <span style={{ color: "var(--accent)", fontSize: 19 }}>
          WATERFALL GANTT ({interactive ? "LIVE setTimeout DEMO" : "CONCURRENCY SHAPES"})
        </span>
        <button
          type="button"
          onClick={runLive}
          disabled={running}
          style={{
            background: "color-mix(in srgb, var(--accent) 14%, transparent)",
            border: "1px solid var(--accent)",
            color: "var(--accent)",
            fontFamily: "inherit",
            fontSize: 17,
            padding: "5px 14px",
            cursor: "pointer",
          }}
        >
          {running ? "MEASURING..." : "RUN LIVE WATERFALL"}
        </button>
      </div>

      {runs.length === 0 ? (
        <div style={{ color: "var(--dim)", fontSize: 20 }}>
          Click RUN LIVE WATERFALL to execute 20 async calls sequentially, unbounded, and capped.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {runs.map((run) => (
            <div key={run.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, marginBottom: 4 }}>
                <span>{run.label}</span>
                <span style={{ color: "var(--accent)", fontWeight: 700 }}>{run.totalMs} ms</span>
              </div>
              <div style={{ position: "relative", height: 22, background: "rgba(0,0,0,0.45)", border: "1px solid var(--border)" }}>
                {run.spans.map((sp) => (
                  <div
                    key={sp.id}
                    style={{
                      position: "absolute",
                      left: `${(sp.start / maxMs) * 100}%`,
                      width: `${Math.max(1.5, ((sp.end - sp.start) / maxMs) * 100)}%`,
                      top: 2 + (sp.id % 4) * 4,
                      height: 3,
                      background: "var(--accent)",
                      transformOrigin: "left center",
                      animation: `traceSpanSweep 640ms cubic-bezier(0.22, 1, 0.36, 1) ${sp.id * 22}ms both`,
                      transition:
                        "left 560ms cubic-bezier(0.22, 1, 0.36, 1), width 560ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
