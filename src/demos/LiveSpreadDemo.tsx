"use client";

import { useState, type CSSProperties } from "react";

type Point = { n: number; spreadMs: number; mapMs: number };

function runBenchPoint(n: number): Point {
  const users = Array.from({ length: n }, (_, i) => ({ id: String(i) }));

  const t0 = performance.now();
  void users.reduce(
    (acc, u) => ({ ...acc, [u.id]: u }),
    {} as Record<string, { id: string }>
  );
  const spreadMs = performance.now() - t0;

  const t1 = performance.now();
  void new Map(users.map((u) => [u.id, u] as const));
  const mapMs = performance.now() - t1;

  return { n, spreadMs, mapMs };
}

export function LiveSpreadDemo() {
  const [results, setResults] = useState<Point[]>([]);
  const [running, setRunning] = useState(false);

  const runLive = () => {
    setRunning(true);
    setTimeout(() => {
      const pts = [1000, 3000, 6000].map(runBenchPoint);
      setResults(pts);
      setRunning(false);
    }, 20);
  };

  const maxMs = Math.max(10, ...results.map((r) => r.spreadMs));

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>
        <span>LIVE IN-BROWSER BENCHMARK (TypeScript)</span>
        <button type="button" onClick={runLive} disabled={running} style={btnStyle}>
          {running ? "RUNNING..." : results.length ? "RE-RUN BENCH" : "RUN LIVE BENCH"}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 20, marginTop: 12 }}>
        <div style={{ fontSize: 21, lineHeight: 1.5 }}>
          {results.length === 0 ? (
            <div style={{ color: "var(--dim)" }}>
              Click RUN LIVE BENCH to execute reduce-spread vs new Map() in V8 right now.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ color: "var(--accent)", textAlign: "left" }}>
                  <th>n</th>
                  <th>spread</th>
                  <th>Map</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.n}>
                    <td>{r.n.toLocaleString()}</td>
                    <td style={{ color: "var(--bad)" }}>{r.spreadMs.toFixed(1)} ms</td>
                    <td style={{ color: "var(--accent)" }}>{r.mapMs.toFixed(2)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <svg viewBox="0 0 360 150" style={{ width: "100%", height: 150, border: "1px solid var(--border)" }}>
          <line x1="36" y1="126" x2="340" y2="126" stroke="var(--dim)" strokeWidth="1" />
          <line x1="36" y1="16" x2="36" y2="126" stroke="var(--dim)" strokeWidth="1" />
          {results.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="var(--bad)"
                strokeWidth="3"
                points={results
                  .map((r, i) => {
                    const x = 48 + (i / (results.length - 1)) * 275;
                    const y = 122 - (r.spreadMs / maxMs) * 96;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                points={results
                  .map((r, i) => {
                    const x = 48 + (i / (results.length - 1)) * 275;
                    const y = 122 - (r.mapMs / maxMs) * 96;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />
            </>
          )}
          <text x="240" y="28" fill="var(--bad)" fontSize="12">spread O(n²)</text>
          <text x="240" y="46" fill="var(--accent)" fontSize="12">Map O(n)</text>
        </svg>
      </div>
    </div>
  );
}

const panelStyle: CSSProperties = {
  border: "1px solid var(--border)",
  background: "var(--panel-bg)",
  padding: "16px 20px",
  pointerEvents: "auto",
};

const headerStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: 20,
  color: "var(--accent)",
};

const btnStyle: CSSProperties = {
  background: "color-mix(in srgb, var(--accent) 14%, transparent)",
  border: "1px solid var(--accent)",
  color: "var(--accent)",
  fontFamily: "inherit",
  fontSize: 18,
  padding: "6px 14px",
  cursor: "pointer",
};
