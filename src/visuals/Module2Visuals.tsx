"use client";

import { useCallback, useRef, useState } from "react";
import { damp, drawPretextCaption, easeOutQuart, getThemeColors, useRafCanvas, VisualCard } from "./VisualShared";
import benchmarks from "../data/benchmarks.json";
import type { VisualId } from "../engine/slideFx";

export function NSliderVisual() {
  const [logN, setLogN] = useState(4); // 10^4 = 10,000
  const n = Math.round(Math.pow(10, logN));
  const nSq = n * n;
  const linBarPct = Math.min(100, Math.max(4, ((logN - 1) / 6) * 45));
  const quadBarPct = Math.min(100, Math.max(6, ((logN - 1) / 6) * 100));

  return (
    <VisualCard title="INTERACTIVE INPUT SCALE" tag="10 .. 10^7">
      <div style={{ pointerEvents: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, marginBottom: 8 }}>
          <span>
            n = <strong style={{ color: "var(--accent)" }}>{n.toLocaleString()}</strong>
          </span>
          <span style={{ color: "var(--dim)" }}>drag slider (log scale)</span>
        </div>
        <input
          type="range"
          min={1}
          max={7}
          step={0.1}
          value={logN}
          onChange={(e) => setLogN(Number(e.target.value))}
          style={{ width: "100%", accentColor: "var(--accent)", marginBottom: 14 }}
        />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 20 }}>
          <div
            style={{
              border: "1px solid var(--accent)",
              padding: 12,
              transition: "border-color 480ms ease, background-color 480ms ease",
            }}
          >
            <div style={{ color: "var(--accent)", fontWeight: 700 }}>O(n) · calm</div>
            <div style={{ fontSize: 28, marginTop: 4 }}>{n.toLocaleString()} steps</div>
            <div style={{ color: "var(--dim)", fontSize: 16 }}>
              {(n * 1e-6).toFixed(2)} ms @ 1ns/step
            </div>
            <div style={{ height: 4, background: "rgba(255,255,255,0.06)", marginTop: 10 }}>
              <div
                style={{
                  height: "100%",
                  width: `${linBarPct}%`,
                  background: "var(--accent)",
                  transition: "width 460ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            </div>
          </div>
          <div
            style={{
              border: `1px solid ${logN > 4.5 ? "var(--bad)" : "var(--warn)"}`,
              padding: 12,
              background: logN > 5 ? "rgba(255,77,77,0.12)" : "transparent",
              transition: "border-color 480ms ease, background-color 480ms ease",
            }}
          >
            <div
              style={{
                color: logN > 4.5 ? "var(--bad)" : "var(--warn)",
                fontWeight: 700,
                transition: "color 480ms ease",
              }}
            >
              O(n²) · explodes
            </div>
            <div style={{ fontSize: 28, marginTop: 4 }}>
              {nSq > 1e12 ? nSq.toExponential(2) : nSq.toLocaleString()} steps
            </div>
            <div style={{ color: "var(--dim)", fontSize: 16 }}>
              {nSq * 1e-9 > 60
                ? `${(nSq * 1e-9 / 60).toFixed(1)} min`
                : `${(nSq * 1e-6).toFixed(1)} ms`}{" "}
              @ 1ns/step
            </div>
            <div style={{ height: 4, background: "rgba(255,255,255,0.06)", marginTop: 10 }}>
              <div
                style={{
                  height: "100%",
                  width: `${quadBarPct}%`,
                  background: logN > 4.5 ? "var(--bad)" : "var(--warn)",
                  transition:
                    "width 460ms cubic-bezier(0.22, 1, 0.36, 1), background-color 460ms ease",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </VisualCard>
  );
}

export function Module2CanvasVisual({
  visual,
  stepIndex,
}: {
  visual: VisualId;
  stepIndex: number;
}) {
  const animRef = useRef({
    barAlphas: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
    barLifts: [0, 0, 0, 0, 0, 0],
    hookCount: 10,
    halvingFrac: 1,
    handshakePts: 10,
    handshakePairs: 45,
    findNBars: [0, 0, 0],
    stepCursorX: 48,
  });

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);

      if (visual === "find-n") {
        const examples = [
          { label: "orders list", nText: "n = 500", logPct: 0.42, col: c.cyan, stepReq: 2 },
          { label: "20-char string", nText: "n = 20", logPct: 0.21, col: c.accent, stepReq: 3 },
          { label: "database table", nText: "n = 2,000,000", logPct: 1.0, col: c.warn, stepReq: 4 },
        ];
        const maxBarW = w - 260;

        examples.forEach((ex, i) => {
          const unlocked = stepIndex === 0 || stepIndex >= ex.stepReq;
          const isFocused = stepIndex === ex.stepReq;
          const targetFill = unlocked ? ex.logPct : 0.03;
          animRef.current.findNBars[i] = damp(animRef.current.findNBars[i], targetFill, 3.4, dt);

          const y = 26 + i * 62;
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = unlocked ? c.fg : c.dim;
          ctx.globalAlpha = unlocked ? 1 : 0.4;
          ctx.fillText(ex.label, 24, y + 18);

          // Track frame
          ctx.strokeStyle = isFocused ? ex.col : c.dim;
          ctx.lineWidth = isFocused ? 2 : 1;
          ctx.strokeRect(190, y + 2, maxBarW, 24);
          ctx.lineWidth = 1;

          // Animated log-scale magnitude bar segmented into discrete items
          const curW = Math.max(4, (maxBarW - 4) * animRef.current.findNBars[i]);
          ctx.fillStyle = ex.col;
          ctx.globalAlpha = unlocked ? 0.85 : 0.2;
          ctx.fillRect(192, y + 4, curW, 20);

          ctx.globalAlpha = unlocked ? 1 : 0.35;
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = ex.col;
          ctx.fillText(ex.nText, 192, y + 44);
        });
        ctx.globalAlpha = 1;
        return;
      }

      if (visual === "step-counter") {
        const items = [14, 8, 23, 5, 10];
        const cycleIdx = Math.floor(t * 0.85) % (items.length + 1); // 0..4 visiting, 5 brief pause
        const activeIdx = Math.min(items.length - 1, cycleIdx);
        const boxW = 74;
        const gap = 18;
        const startX = 46;
        const targetX = startX + activeIdx * (boxW + gap);
        animRef.current.stepCursorX = damp(animRef.current.stepCursorX, targetX, 5.2, dt);

        let runningTotal = 0;
        for (let i = 0; i <= activeIdx; i++) runningTotal += items[i];

        for (let i = 0; i < items.length; i++) {
          const x = startX + i * (boxW + gap);
          const visited = i <= activeIdx;
          const isCurrent = i === activeIdx;
          ctx.fillStyle = visited ? "rgba(212, 247, 62, 0.1)" : "transparent";
          ctx.fillRect(x, 62, boxW, 56);
          ctx.strokeStyle = visited ? c.accent : c.dim;
          ctx.lineWidth = isCurrent ? 2 : 1;
          ctx.strokeRect(x, 62, boxW, 56);
          ctx.lineWidth = 1;

          ctx.font = '700 20px "JetBrains Mono", monospace';
          ctx.fillStyle = visited ? c.fg : c.dim;
          ctx.fillText(String(items[i]), x + 24, 96);

          ctx.font = '400 12px "JetBrains Mono", monospace';
          ctx.fillStyle = visited ? c.accent : c.dim;
          ctx.fillText(`#${i + 1}`, x + 28, 52);
        }

        // Gliding pointer bracket for `x`
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(animRef.current.stepCursorX - 3, 59, boxW + 6, 62);
        ctx.lineWidth = 1;

        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText(`steps: ${activeIdx + 1} / 5`, startX, 158);
        ctx.fillStyle = c.fg;
        ctx.fillText(`total += x  →  ${runningTotal}`, startX + 200, 158);
        ctx.font = '400 15px "JetBrains Mono", monospace';
        ctx.fillStyle = c.dim;
        ctx.fillText("1 item read + added = 1 step (hardware-independent)", startX, 190);
        return;
      }

      if (visual === "linear-scan") {
        const vals = [18, 42, 11, 67, 29, 84, 35, 51];
        const scanFloat = (t * 1.15) % vals.length;
        const scanIdx = Math.floor(scanFloat);
        const bw = 50;
        const gap = 16;
        let best = vals[0];
        for (let i = 0; i <= scanIdx; i++) {
          if (vals[i] > best) best = vals[i];
        }

        for (let i = 0; i < vals.length; i++) {
          const x = 42 + i * (bw + gap);
          const bh = Math.round((vals[i] / 95) * 116);
          const touched = i <= scanIdx;
          const isBest = vals[i] === best && touched;
          ctx.fillStyle = isBest ? c.accent : touched ? c.cyan : c.dim;
          ctx.globalAlpha = i === scanIdx ? 1 : touched ? 0.78 : 0.25;
          ctx.fillRect(x, 156 - bh, bw, bh);
          ctx.globalAlpha = 1;
          ctx.font = '700 14px "JetBrains Mono", monospace';
          ctx.fillStyle = isBest ? c.accent : c.fg;
          ctx.fillText(String(vals[i]), x + 13, 150 - bh);
        }

        const bestY = 156 - Math.round((best / 95) * 116);
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = c.accent;
        ctx.beginPath();
        ctx.moveTo(36, bestY);
        ctx.lineTo(w - 36, bestY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText(`checked ${scanIdx + 1}/${vals.length} items · best = ${best}`, 42, 194);
        return;
      }

      if (visual === "merge-tree") {
        const levels = [1, 2, 4, 8];
        const activeLvl = Math.floor(t * 0.75) % 4;
        levels.forEach((segments, lvl) => {
          const y = 22 + lvl * 38;
          const totalW = w - 160;
          const segGap = 8;
          const segW = (totalW - segGap * (segments - 1)) / segments;
          const isHot = lvl === activeLvl;
          for (let s = 0; s < segments; s++) {
            const x = 36 + s * (segW + segGap);
            ctx.fillStyle = isHot ? c.accent : c.cyan;
            ctx.globalAlpha = isHot ? 0.88 : 0.32;
            ctx.fillRect(x, y, segW, 22);
          }
          ctx.globalAlpha = 1;
          ctx.font = '700 14px "JetBrains Mono", monospace';
          ctx.fillStyle = isHot ? c.accent : c.dim;
          ctx.fillText(lvl === 0 ? "8 items" : `lvl ${lvl}: 8 ops`, w - 112, y + 16);
        });
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillStyle = c.fg;
        ctx.fillText("log₂(8) = 3 levels × 8 items/level = 24 steps", 36, 198);
        return;
      }

      if (visual === "conveyor") {
        const slots = 8;
        const offset = (t * 1.1) % 1;
        const gateX = w * 0.5 - 32;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(gateX, 42, 64, 86);
        ctx.lineWidth = 1;
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("O(1)", gateX + 14, 34);

        for (let i = 0; i < slots; i++) {
          const u = (i + offset) / slots;
          const x = 36 + u * (w - 108);
          const inGate = x + 32 > gateX && x < gateX + 64;
          ctx.fillStyle = inGate ? c.accent : c.cyan;
          ctx.globalAlpha = inGate ? 0.95 : 0.45;
          ctx.fillRect(Math.round(x), 68, 32, 34);
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillStyle = c.fg;
        ctx.fillText("n rounds × O(1) per round = O(n)", 36, 174);
        return;
      }

      if (visual === "add-bars") {
        const grow = easeOutQuart(Math.min(1, t / 1.35));
        const totalW = w - 80;
        const nW = Math.max(36, totalW * 0.14 * grow);
        const nSqW = (totalW - nW - 8) * grow;

        ctx.fillStyle = c.cyan;
        ctx.fillRect(40, 62, nW, 40);
        ctx.fillStyle = "#ff6e3a";
        ctx.fillRect(40 + nW + 8, 62, nSqW, 40);

        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = c.cyan;
        ctx.fillText("O(n)", 40, 50);
        ctx.fillStyle = "#ff6e3a";
        ctx.fillText("+ O(n²) dominates", 40 + nW + 12, 50);
        ctx.font = '700 19px "JetBrains Mono", monospace';
        ctx.fillStyle = c.fg;
        ctx.fillText("sequential blocks add: n + n² → O(n²)", 40, 146);
        return;
      }

      if (visual === "o-stretch") {
        ctx.strokeStyle = c.accent;
        const intro = easeOutQuart(Math.min(1, t / 1.4));
        for (let i = 0; i < 16; i++) {
          const y = 16 + i * 10;
          const stretch = (0.85 + Math.sin(t * 0.65 + i * 0.08) * 0.14) * intro;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(20, y);
          ctx.lineTo(20 + (w - 40) * stretch, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 54px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("O(n)", w / 2 - 65, 108);
        return;
      }

      if (visual === "doubling-bars") {
        const shapes = [
          { name: "O(1)", h: 0.12, col: c.accent },
          { name: "O(log n)", h: 0.22, col: c.accent },
          { name: "O(n)", h: 0.42, col: c.cyan },
          { name: "O(n log n)", h: 0.56, col: c.warn },
          { name: "O(n²)", h: 0.82, col: "#ff6e3a" },
          { name: "O(2ⁿ)", h: 1.0, col: c.bad },
        ];
        const intro = easeOutQuart(Math.min(1, t / 1.35));
        const barW = (w - 80) / 6 - 14;
        shapes.forEach((s, i) => {
          const active = stepIndex === 0 || stepIndex - 1 === i;
          const targetAlpha = active ? 0.96 : 0.24;
          const targetLift = stepIndex - 1 === i ? 6 : 0;
          animRef.current.barAlphas[i] = damp(animRef.current.barAlphas[i], targetAlpha, 4.2, dt);
          animRef.current.barLifts[i] = damp(animRef.current.barLifts[i], targetLift, 4.2, dt);

          const x = 40 + i * (barW + 14);
          const bh = Math.round(s.h * (h - 74) * intro);
          const lift = animRef.current.barLifts[i];

          ctx.globalAlpha = animRef.current.barAlphas[i];
          ctx.fillStyle = s.col;
          ctx.fillRect(x, h - 42 - bh - lift, barW, bh);
          if (lift > 0.8) {
            ctx.fillRect(x, h - 38, barW, 2);
          }
          ctx.font = '700 15px "JetBrains Mono", monospace';
          ctx.fillText(s.name, x, h - 18);
        });
        ctx.globalAlpha = 1;
        return;
      }

      if (visual === "same-shape") {
        const slopes = [
          { label: "3n", k: 0.3, col: c.dim },
          { label: "100n", k: 0.9, col: c.cyan },
          { label: "n+10", k: 0.15, col: c.accent },
        ];
        const blend = Math.min(1, Math.max(0, (Math.sin(t * 0.55) + 1) * 0.5));
        slopes.forEach((s) => {
          ctx.strokeStyle = s.col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(40, h - 30);
          const endY = h - 30 - (h - 70) * (s.k * (1 - blend) + 0.65 * blend);
          ctx.lineTo(w - 50, endY);
          ctx.stroke();
        });
        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("O(n)", w - 120, 46);
        return;
      }

      if (visual === "sliver") {
        const intro = easeOutQuart(Math.min(1, t / 1.3));
        ctx.fillStyle = "#ff6e3a";
        ctx.fillRect(60, 40 + (1 - intro) * (h - 80), w - 120, (h - 80) * intro);
        ctx.fillStyle = c.cyan;
        ctx.globalAlpha = 0.45 + 0.35 * Math.cos(t * 1.1);
        ctx.fillRect(60, 34, (w - 120) * intro, 5);
        ctx.globalAlpha = 1;
        ctx.font = '700 24px "JetBrains Mono", monospace';
        ctx.fillStyle = c.fg;
        ctx.fillText("n² = 1,000,000", 80, h / 2);
        ctx.fillStyle = c.cyan;
        ctx.fillText("n = 1,000 (0.1%)", 80, 26);
        return;
      }

      if (visual === "name-scan") {
        const cards = 8;
        const cw = (w - 80) / cards - 8;
        const scanFloat = (t * 1.25) % cards;
        const scanIdx = Math.floor(scanFloat);
        const glideX = 40 + scanFloat * (cw + 8);

        for (let i = 0; i < cards; i++) {
          const x = 40 + i * (cw + 8);
          ctx.strokeStyle = i === scanIdx ? c.accent : c.dim;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, 60, cw, 64);
          ctx.font = '700 18px "JetBrains Mono", monospace';
          ctx.fillStyle = i === cards - 1 ? c.bad : c.fg;
          ctx.fillText(i === cards - 1 ? "Z!" : `#${i + 1}`, x + 12, 98);
        }

        // Smoothly gliding scanner frame across cards
        if (scanFloat <= cards - 0.85) {
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(glideX - 2, 58, cw + 4, 68);
          ctx.lineWidth = 1;
        }
        return;
      }

      if (visual === "ladder") {
        const rungs = [
          { name: "O(1)", density: 2, col: c.accent },
          { name: "O(log n)", density: 5, col: c.accent },
          { name: "O(n)", density: 16, col: c.cyan },
          { name: "O(n log n)", density: 28, col: c.warn },
          { name: "O(n²)", density: 56, col: "#ff6e3a" },
          { name: "O(2ⁿ)", density: 95, col: c.bad },
        ];
        rungs.forEach((r, idx) => {
          const y = 20 + idx * 34;
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = r.col;
          ctx.fillText(r.name, 14, y + 18);
          for (let d = 0; d < r.density; d++) {
            const x = 140 + ((d * 17 + t * (9 + idx * 7.5)) % (w - 165));
            ctx.fillRect(Math.round(x), y + 8 + ((d * 7) % 10), 3, 3);
          }
        });
        return;
      }

      if (visual === "hooks") {
        const targetTotal = stepIndex >= 2 ? 40 : 10;
        animRef.current.hookCount = damp(animRef.current.hookCount, targetTotal, 3.0, dt);
        const total = Math.max(10, Math.round(animRef.current.hookCount));
        const gap = (w - 80) / animRef.current.hookCount;
        const targetIdx = Math.floor(total * 0.57);
        let hook57X = 40;

        for (let i = 0; i < total; i++) {
          const x = 40 + i * gap;
          const is57 = i === targetIdx;
          if (is57) hook57X = x;
          ctx.strokeStyle = is57 ? c.accent : c.dim;
          ctx.lineWidth = is57 ? 3 : 1;
          ctx.beginPath();
          ctx.moveTo(x, 48);
          ctx.lineTo(x, 122);
          ctx.stroke();
        }

        // Animated O(1) direct jump arc into hook 57
        const arcProg = (t * 0.65) % 1;
        const arcEase = easeOutQuart(Math.min(1, arcProg * 1.25));
        const dotX = 40 + (hook57X - 40) * arcEase;
        const dotY = 46 - Math.sin(arcEase * Math.PI) * 26;
        ctx.fillStyle = c.accent;
        ctx.fillRect(Math.round(dotX) - 3, Math.round(dotY) - 3, 6, 6);
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillText("hook 57 → O(1)", Math.max(40, hook57X - 56), 156);
        return;
      }

      if (visual === "halving") {
        const step = Math.min(4, stepIndex);
        const targetFrac = 1 / Math.pow(2, step);
        animRef.current.halvingFrac = damp(animRef.current.halvingFrac, targetFrac, 3.4, dt);
        const frac = animRef.current.halvingFrac;

        ctx.fillStyle = c.dim;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(40, 60, w - 80, 36);
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.accent;
        ctx.fillRect(40, 60, Math.max(3, (w - 80) * frac), 36);

        ctx.fillStyle = c.fg;
        const remaining = Math.round(1_000_000 * frac);
        drawPretextCaption(
          ctx,
          `remaining: ${remaining.toLocaleString()} / 1,000,000 (≈20 steps)`,
          40,
          134,
          w - 80,
          '700 22px "JetBrains Mono", monospace',
          28,
          "top"
        );
        return;
      }

      if (visual === "handshake-web") {
        const counts = [10, 24, 42];
        const pairTargets = [45, 4_950, 499_500];
        const nLabels = ["10", "100", "1,000"];
        const idx = Math.min(2, stepIndex);

        animRef.current.handshakePts = damp(animRef.current.handshakePts, counts[idx], 2.8, dt);
        animRef.current.handshakePairs = damp(animRef.current.handshakePairs, pairTargets[idx], 2.8, dt);

        const pts = Math.max(4, Math.round(animRef.current.handshakePts));
        const cx = w * 0.3;
        const cy = h * 0.5;
        const r = 88;
        const rot = t * 0.08;
        ctx.strokeStyle = c.warn;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        for (let i = 0; i < pts; i++) {
          const a1 = (i / pts) * Math.PI * 2 + rot;
          for (let j = i + 1; j < pts; j++) {
            const a2 = (j / pts) * Math.PI * 2 + rot;
            ctx.moveTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
            ctx.lineTo(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r);
          }
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.font = '700 23px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText(
          `n=${nLabels[idx]} → ${Math.round(animRef.current.handshakePairs).toLocaleString()}`,
          cx + 122,
          cy + 8
        );
        return;
      }

      if (visual === "call-tree-explode" || visual === "call-tree") {
        const maxDepth = visual === "call-tree" ? 3 : 4;
        const stepY = visual === "call-tree" ? 38 : 32;
        const growth = Math.min(maxDepth + 1, t * 1.65);

        const drawNode = (x: number, y: number, depth: number, spread: number) => {
          const nodeAlpha = Math.max(0, Math.min(1, growth - depth));
          if (nodeAlpha <= 0) return;

          ctx.globalAlpha = nodeAlpha;
          ctx.fillStyle = depth === maxDepth ? c.bad : c.accent;
          ctx.fillRect(x - 4, y - 4, 8, 8);
          if (depth === maxDepth && visual === "call-tree-explode" && nodeAlpha > 0.85) {
            const sparkOffset = (t * 18 + x * 0.7) % 26;
            ctx.globalAlpha = (1 - sparkOffset / 26) * nodeAlpha;
            ctx.fillRect(x - 1, y + sparkOffset, 2, 4);
            ctx.globalAlpha = nodeAlpha;
          }
          if (depth >= maxDepth) return;

          const branchProg = Math.max(0, Math.min(1, growth - depth - 0.25));
          if (branchProg > 0) {
            ctx.strokeStyle = c.dim;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - spread * branchProg, y + stepY * branchProg);
            ctx.moveTo(x, y);
            ctx.lineTo(x + spread * branchProg, y + stepY * branchProg);
            ctx.stroke();
          }
          drawNode(x - spread, y + stepY, depth + 1, spread * 0.52);
          drawNode(x + spread, y + stepY, depth + 1, spread * 0.52);
        };
        drawNode(w / 2, 22, 0, w * 0.22);
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.fg;
        drawPretextCaption(
          ctx,
          visual === "call-tree" ? "f(3): 15 calls, depth 3" : "fib(40): 331,160,281 calls (stack on fire!)",
          20,
          h - 14,
          w - 40,
          '700 18px "JetBrains Mono", monospace',
          22,
          "bottom"
        );
        return;
      }

      if (visual === "grid-fill") {
        const cols = 10;
        const rows = 10;
        const total = cols * rows;
        const filled = Math.floor((t * 11) % total);
        for (let r = 0; r < rows; r++) {
          for (let col = 0; col < cols; col++) {
            const idx = r * cols + col;
            const isHead = idx === filled;
            ctx.fillStyle = isHead ? c.accent : idx < filled ? c.warn : c.dim;
            ctx.globalAlpha = isHead ? 1 : idx < filled ? 0.88 : 0.22;
            ctx.fillRect(40 + col * 18, 22 + r * 18, 13, 13);
          }
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = c.warn;
        ctx.fillText("n × n = O(n²)", 250, 80);
        ctx.fillStyle = c.accent;
        ctx.fillText("n × 10 = O(n)", 250, 124);
        return;
      }

      if (visual === "shift-wave") {
        const boxes = 9;
        const rawPhase = (t * 0.48) % 1;
        const phase = easeOutQuart(Math.min(1, rawPhase * 1.15));
        // Ejected [0] box smoothly gliding off left
        ctx.strokeStyle = c.bad;
        ctx.globalAlpha = Math.max(0, 1 - rawPhase * 1.35);
        ctx.strokeRect(40 - phase * 58, 60 - phase * 18, 44, 44);
        ctx.globalAlpha = 1;
        for (let i = 1; i < boxes; i++) {
          const itemDelay = (i - 1) * 0.06;
          const itemSlide = easeOutQuart(Math.max(0, Math.min(1, (rawPhase - itemDelay) / 0.55)));
          const bump = Math.sin(itemSlide * Math.PI) * 5;
          const x = 40 + (i - itemSlide) * 58;
          ctx.strokeStyle = c.warn;
          ctx.strokeRect(x, 60 - bump, 44, 44);
          ctx.font = '700 18px "JetBrains Mono", monospace';
          ctx.fillStyle = c.fg;
          ctx.fillText(String(i), x + 16, 88 - bump);
        }
        ctx.fillStyle = c.bad;
        drawPretextCaption(
          ctx,
          "remove(0): *bonk* everybody scoot left! → O(n)",
          40,
          150,
          w - 80,
          '700 18px "JetBrains Mono", monospace',
          23,
          "top"
        );
        return;
      }

      if (visual === "ghost-copies") {
        const rounds = 6;
        const wave = (t * 0.65) % (rounds + 1.5);
        for (let i = 0; i < rounds; i++) {
          const x = 40 + i * 86;
          const active = Math.max(0, Math.min(1, 1 - Math.abs(wave - i)));
          ctx.strokeStyle = active > 0.4 ? c.warn : c.bad;
          ctx.globalAlpha = 0.25 + (i / rounds) * 0.55 + active * 0.2;
          ctx.strokeRect(x, 42 - active * 4, 70, 56);
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = c.fg;
          ctx.fillText(`{${i + 1}}`, x + 16, 76 - active * 4);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.bad;
        drawPretextCaption(
          ctx,
          "n(n+1)/2 copies · Map() mutates in O(1)",
          40,
          146,
          w - 80,
          '700 16px "JetBrains Mono", monospace',
          21,
          "top"
        );
        return;
      }

      if (visual === "live-bars") {
        const rows = benchmarks.jmhListVsHashSet.rows;
        const grow = easeOutQuart(Math.min(1, t / 1.45));
        rows.forEach((r, i) => {
          const y = 26 + i * 62;
          const listW = Math.min(w - 220, (Math.log10(r.listContains) / 5) * (w - 220)) * grow;
          const setW = Math.max(8, (Math.log10(r.setContains) / 5) * (w - 220)) * grow;
          ctx.font = '700 17px "JetBrains Mono", monospace';
          ctx.fillStyle = c.fg;
          ctx.fillText(`n=${r.size.toLocaleString()}`, 16, y + 18);
          ctx.fillStyle = c.bad;
          ctx.fillRect(150, y, listW, 14);
          ctx.fillText(`${r.listContains} ns`, 158 + listW, y + 13);
          ctx.fillStyle = c.accent;
          ctx.fillRect(150, y + 20, setW, 14);
          ctx.fillText(`${r.setContains} ns`, 158 + setW, y + 32);
        });
        return;
      }
    },
    [visual, stepIndex]
  );

  const ref = useRafCanvas(draw, 620, 220);

  if (visual === "n-slider") {
    return <NSliderVisual />;
  }

  return (
    <VisualCard title={visual.toUpperCase()} tag="BIG O">
      <canvas ref={ref} width={620} height={220} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}
