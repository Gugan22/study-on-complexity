"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createRng } from "../fx/particles/engine";
import { damp, getThemeColors, useRafCanvas, VisualCard } from "./VisualShared";
import benchmarks from "../data/benchmarks.json";

export function GaugesVisual({ stepIndex }: { stepIndex: number }) {
  const pctsRef = useRef([0.12, 0.1, 0.14]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);
      const targets = [
        stepIndex >= 1 ? 0.78 : 0.35,
        stepIndex >= 2 ? 0.86 : 0.32,
        stepIndex >= 3 ? 0.96 : 0.4,
      ];
      const labels = ["LATENCY", "CLOUD BILL", "LOAD"];
      const colors = [c.warn, c.warn, c.bad];

      for (let idx = 0; idx < 3; idx++) {
        pctsRef.current[idx] = damp(pctsRef.current[idx], targets[idx], 3.2, dt);
        const curPct = pctsRef.current[idx];
        const y = 26 + idx * 78;

        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = colors[idx];
        ctx.fillText(labels[idx], 14, y + 19);

        const barW = w - 248;
        ctx.strokeStyle = c.dim;
        ctx.strokeRect(170, y, barW, 26);

        const pulse = idx === 2 && stepIndex >= 3 ? 0.025 * Math.sin(t * 1.4) : 0;
        const fillW = Math.max(8, (barW - 4) * Math.min(1, curPct + pulse));
        ctx.fillStyle = colors[idx];
        ctx.globalAlpha = idx === 2 ? 0.82 + 0.12 * Math.sin(t * 1.4) : 0.85;
        ctx.fillRect(172, y + 2, fillW, 22);
        ctx.globalAlpha = 1;

        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillStyle = c.fg;
        ctx.fillText(`${Math.round(curPct * 100)}%`, 178 + barW, y + 18);
      }
    },
    [stepIndex]
  );
  const ref = useRafCanvas(draw, 620, 250);
  return (
    <VisualCard title="SYSTEM GAUGES" tag="PROD">
      <canvas ref={ref} width={620} height={250} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}

export function FloodClockVisual({ stepIndex }: { stepIndex: number }) {
  const stateRef = useRef({ count: 1, hrsBlend: 0 });

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.34;
      const cy = h * 0.5;
      const r = 110;

      const targetCount = stepIndex >= 2 ? 900 : stepIndex >= 1 ? 140 : 6;
      const targetBlend = stepIndex >= 2 ? 1 : stepIndex >= 1 ? 0.25 : 0;
      stateRef.current.count = damp(stateRef.current.count, targetCount, 2.5, dt);
      stateRef.current.hrsBlend = damp(stateRef.current.hrsBlend, targetBlend, 2.4, dt);

      ctx.strokeStyle = c.dim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = stateRef.current.hrsBlend > 0.5 ? c.warn : c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        r,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, stateRef.current.hrsBlend)
      );
      ctx.stroke();
      ctx.lineWidth = 1;

      const drawCount = Math.max(1, Math.round(stateRef.current.count));
      const rng = createRng(12);
      ctx.fillStyle = stateRef.current.hrsBlend > 0.6 ? c.warn : c.accent;
      for (let i = 0; i < drawCount; i++) {
        const a = rng() * Math.PI * 2 + t * (0.09 + (i % 5) * 0.018);
        const rad = Math.sqrt(rng()) * (r - 10);
        const x = Math.round(cx + Math.cos(a) * rad);
        const y = Math.round(cy + Math.sin(a) * rad);
        ctx.fillRect(x, y, 2, 2);
      }

      const blend = stateRef.current.hrsBlend;
      let label = "5 ms";
      if (blend > 0.08 && blend < 0.85) {
        label = `${(blend * 13.9).toFixed(1)} hrs`;
      } else if (blend >= 0.85) {
        label = "13.9 hrs";
      }

      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillStyle = stepIndex >= 2 ? c.warn : c.accent;
      ctx.fillText(label, cx + 145, cy - 10);
      ctx.font = '400 17px "JetBrains Mono", monospace';
      ctx.fillStyle = c.dim;
      ctx.fillText("1 dot ≈ 11,111 reqs", cx + 145, cy + 26);
    },
    [stepIndex]
  );
  const ref = useRafCanvas(draw, 640, 270);
  return (
    <VisualCard title="SCALE MULTIPLIER" tag="5ms × 10M">
      <canvas ref={ref} width={640} height={270} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}

export function StragglersVisual({ stepIndex }: { stepIndex: number }) {
  const driftRef = useRef(0);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);
      const baseY = h - 46;
      ctx.strokeStyle = c.dim;
      ctx.beginPath();
      ctx.moveTo(30, baseY);
      ctx.lineTo(w - 30, baseY);
      ctx.stroke();

      const targetDrift = stepIndex >= 1 ? 1 : Math.min(1, t / 2.2);
      driftRef.current = damp(driftRef.current, targetDrift, 2.6, dt);
      const drift = driftRef.current;

      const rng = createRng(980);
      ctx.fillStyle = c.accent;
      for (let i = 0; i < 420; i++) {
        const x = 55 + rng() * 52;
        const jitterY = Math.abs(Math.sin(t * 0.9 + i)) * 3.5;
        const y = baseY - 6 - (i % 24) * 5 - jitterY;
        ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
      }

      ctx.fillStyle = c.bad;
      for (let i = 0; i < 20; i++) {
        const startX = 72 + (i % 5) * 6;
        const endX = w - 115 + rng() * 65;
        const x = startX + (endX - startX) * drift;
        const floatY = Math.sin(t * 1.3 + i * 0.7) * 2;
        const y = baseY - 8 - (i % 5) * 8 + floatY;
        ctx.fillRect(Math.round(x), Math.round(y), 5, 5);
      }

      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = c.accent;
      ctx.fillText("avg: 89 ms", 64, baseY + 26);
      ctx.fillStyle = c.bad;
      ctx.globalAlpha = Math.max(0.25, drift);
      ctx.fillText("p99: 2,000 ms", w - 180, baseY + 26);
      ctx.globalAlpha = 1;
    },
    [stepIndex]
  );
  const ref = useRafCanvas(draw, 640, 230);
  return (
    <VisualCard title="LATENCY DISTRIBUTION" tag="1 dot ≈ 2.3 reqs">
      <canvas ref={ref} width={640} height={230} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}

export function TwinTerminalsJavaVisual() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <VisualCard title="RECORDED JAVA COMPARISON" tag="1 ns/step">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 19 }}>
        <div style={{ border: "1px solid var(--bad)", padding: 12 }}>
          <div style={{ color: "var(--bad)", fontWeight: 700, marginBottom: 8 }}>
            Pane A · hasDuplicateA O(n²)
          </div>
          {benchmarks.hasDuplicate.rows.map((r, idx) => {
            const pct = Math.min(100, Math.max(8, (Math.log10(r.versionA_ms + 1) / 5.7) * 100));
            return (
              <div key={r.n} style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", lineHeight: 1.45 }}>
                  <span>n={r.n.toLocaleString()}</span>
                  <span style={{ color: "var(--bad)" }}>
                    {r.versionA_ms >= 1000 ? `${(r.versionA_ms / 1000).toFixed(0)}s` : `${r.versionA_ms}ms`}
                  </span>
                </div>
                <div style={{ height: 4, background: "rgba(255,255,255,0.06)", marginTop: 3 }}>
                  <div
                    style={{
                      height: "100%",
                      width: mounted ? `${pct}%` : "0%",
                      background: "var(--bad)",
                      transition: `width 920ms cubic-bezier(0.22, 1, 0.36, 1) ${180 + idx * 180}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ border: "1px solid var(--accent)", padding: 12 }}>
          <div style={{ color: "var(--accent)", fontWeight: 700, marginBottom: 8 }}>
            Pane B · hasDuplicateB O(n)
          </div>
          {benchmarks.hasDuplicate.rows.map((r, idx) => {
            const pct = Math.min(100, Math.max(4, (Math.log10(r.versionB_ms + 1) / 5.7) * 100));
            return (
              <div key={r.n} style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", lineHeight: 1.45 }}>
                  <span>n={r.n.toLocaleString()}</span>
                  <span style={{ color: "var(--accent)" }}>{r.versionB_ms} ms</span>
                </div>
                <div style={{ height: 4, background: "rgba(255,255,255,0.06)", marginTop: 3 }}>
                  <div
                    style={{
                      height: "100%",
                      width: mounted ? `${pct}%` : "0%",
                      background: "var(--accent)",
                      transition: `width 920ms cubic-bezier(0.22, 1, 0.36, 1) ${260 + idx * 180}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </VisualCard>
  );
}

export function OPulseVisual() {
  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => {
    const c = getThemeColors();
    ctx.clearRect(0, 0, w, h);
    const scale = 1 + 0.045 * Math.sin(t * 1.4);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.font = '700 84px "JetBrains Mono", monospace';
    ctx.fillStyle = c.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("O( )", 0, 0);
    ctx.restore();
  }, []);
  const ref = useRafCanvas(draw, 420, 180);
  return <canvas ref={ref} width={420} height={180} style={{ width: 420, height: 180 }} />;
}
