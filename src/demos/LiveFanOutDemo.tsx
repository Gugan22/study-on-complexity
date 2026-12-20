"use client";

import { useMemo, useState } from "react";

export function LiveFanOutDemo({ monteCarlo = false }: { monteCarlo?: boolean }) {
  const [calls, setCalls] = useState(100);
  const [simResult, setSimResult] = useState<{ rate: number; buckets: number[] } | null>(null);

  const theoretical = 1 - Math.pow(0.99, calls);

  const spokes = useMemo(() => {
    return Array.from({ length: calls }, (_, i) => {
      const angle = (i / calls) * Math.PI * 2;
      // deterministic visual sample (~1% slow)
      const isSlow = i === 17 || (calls >= 85 && i === 73);
      return { angle, isSlow };
    });
  }, [calls]);

  const runMonteCarlo = () => {
    const trials = 50000;
    let slow = 0;
    const buckets = [0, 0, 0, 0, 0];
    for (let t = 0; t < trials; t++) {
      let slowInTrial = 0;
      for (let c = 0; c < calls; c++) {
        if (Math.random() < 0.01) slowInTrial++;
      }
      if (slowInTrial > 0) slow++;
      buckets[Math.min(4, slowInTrial)]++;
    }
    setSimResult({ rate: slow / trials, buckets });
  };

  return (
    <div style={{ border: "1px solid var(--border)", background: "var(--panel-bg)", padding: "14px 18px", pointerEvents: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
        <div style={{ fontSize: 20 }}>
          calls = <strong style={{ color: "var(--accent)" }}>{calls}</strong> · P(≥1 slow) ={" "}
          <strong style={{ color: theoretical > 0.3 ? "var(--bad)" : "var(--warn)" }}>
            {(theoretical * 100).toFixed(1)}%
          </strong>
        </div>
        <input
          type="range"
          min={1}
          max={100}
          value={calls}
          onChange={(e) => setCalls(Number(e.target.value))}
          style={{ width: 260, accentColor: "var(--accent)" }}
        />
        {monteCarlo && (
          <button
            type="button"
            onClick={runMonteCarlo}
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
            RUN 50,000 TRIALS
          </button>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 12 }}>
        <svg viewBox="0 0 180 180" style={{ width: 150, height: 150, flexShrink: 0 }}>
          <circle cx="90" cy="90" r="6" fill="var(--accent)" />
          {spokes.map((sp, i) => (
            <line
              key={i}
              x1="90"
              y1="90"
              x2={90 + Math.cos(sp.angle) * 78}
              y2={90 + Math.sin(sp.angle) * 78}
              stroke={sp.isSlow ? "var(--bad)" : "var(--dim)"}
              strokeWidth={sp.isSlow ? 2.5 : 1}
              opacity={sp.isSlow ? 1 : 0.6}
              style={{
                transition:
                  "x2 460ms cubic-bezier(0.22, 1, 0.36, 1), y2 460ms cubic-bezier(0.22, 1, 0.36, 1), stroke 360ms ease, opacity 360ms ease",
              }}
            />
          ))}
        </svg>

        {monteCarlo && simResult ? (
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, marginBottom: 8 }}>
              Monte Carlo observed:{" "}
              <strong style={{ color: "var(--accent)" }}>
                {(simResult.rate * 100).toFixed(2)}%
              </strong>{" "}
              requests had ≥1 slow call
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 84 }}>
              {simResult.buckets.map((count, k) => {
                const maxB = Math.max(1, ...simResult.buckets);
                const h = Math.max(4, (count / maxB) * 68);
                return (
                  <div key={k} style={{ flex: 1, textAlign: "center" }}>
                    <div
                      style={{
                        height: h,
                        background: k === 0 ? "var(--accent)" : "var(--bad)",
                        opacity: 0.85,
                        transition: "height 640ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                    />
                    <div style={{ fontSize: 15, color: "var(--dim)", marginTop: 4 }}>
                      {k === 4 ? "4+" : k} slow
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 20, color: "var(--dim)" }}>
            1 − 0.99^{calls} = {(theoretical * 100).toFixed(1)}% chance at least one downstream call hits its p99 tail.
          </div>
        )}
      </div>
    </div>
  );
}
