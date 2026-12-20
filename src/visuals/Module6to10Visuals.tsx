"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDeckStore } from "../engine/store";
import { damp, drawPretextCaption, easeOutQuart, getThemeColors, useRafCanvas, VisualCard } from "./VisualShared";
import type { VisualId } from "../engine/slideFx";

export function FlameBuilderVisual() {
  const [hovered, setHovered] = useState<{ name: string; share: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const frames = [
    { name: "main()", x: 20, y: 150, w: 560, hot: false, share: "100%" },
    { name: "handleRequest()", x: 20, y: 112, w: 420, hot: false, share: "75%" },
    { name: "other()", x: 444, y: 112, w: 136, hot: false, share: "25%" },
    { name: "toDtos()", x: 20, y: 74, w: 360, hot: false, share: "64%" },
    { name: "contains() [HOTSPOT]", x: 20, y: 36, w: 310, hot: true, share: "55%" },
  ];

  return (
    <VisualCard title="INTERACTIVE FLAME GRAPH" tag="HOVER STACKS">
      <div style={{ pointerEvents: "auto" }}>
        <svg viewBox="0 0 600 190" style={{ width: "100%", height: 185 }}>
          {frames.map((f, idx) => {
            const isHovered = hovered?.name === f.name;
            return (
              <g
                key={f.name}
                onMouseEnter={() => setHovered({ name: f.name, share: f.share })}
                onMouseLeave={() => setHovered(null)}
                style={{
                  cursor: "pointer",
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? "translateY(0px)" : "translateY(10px)",
                  transition: `opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 110}ms, transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 110}ms`,
                }}
              >
                <rect
                  x={f.x}
                  y={f.y}
                  width={mounted ? f.w : 12}
                  height={32}
                  fill={
                    f.hot
                      ? isHovered
                        ? "rgba(255, 77, 77, 0.5)"
                        : "rgba(255, 77, 77, 0.32)"
                      : isHovered
                        ? "rgba(212, 247, 62, 0.28)"
                        : "rgba(212, 247, 62, 0.14)"
                  }
                  stroke={f.hot ? "var(--bad)" : "var(--accent)"}
                  strokeWidth={isHovered ? 2 : 1}
                  style={{
                    transition: `width 820ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 110}ms, fill 320ms ease, stroke-width 280ms ease`,
                  }}
                />
                <text x={f.x + 10} y={f.y + 21} fill="var(--fg)" fontSize="14">
                  {f.name}
                </text>
              </g>
            );
          })}
        </svg>
        <div
          style={{
            fontSize: 18,
            color: hovered ? "var(--accent)" : "var(--dim)",
            transition: "color 320ms ease",
          }}
        >
          {hovered ? `${hovered.name} · ${hovered.share} of samples` : "Hover any box to inspect share"}
        </div>
      </div>
    </VisualCard>
  );
}

export function ChallengeTimerVisual() {
  const seconds = useDeckStore((s) => s.challengeTimerSeconds);
  const running = useDeckStore((s) => s.challengeTimerRunning);
  const toggle = useDeckStore((s) => s.toggleChallengeTimer);
  const reset = useDeckStore((s) => s.resetChallengeTimer);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const isAmber = seconds > 0 && seconds <= 60;
  const isDone = seconds === 0;

  return (
    <VisualCard title="CHALLENGE TIMER (key: t)" tag="15:00">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", pointerEvents: "auto" }}>
        <div
          style={{
            fontSize: 54,
            fontWeight: 700,
            color: isDone ? "var(--bad)" : isAmber ? "var(--warn)" : "var(--accent)",
            transition: "color 420ms ease",
          }}
        >
          {isDone ? "time!" : `${mm}:${ss}`}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={toggle} style={timerBtnStyle}>
            {running ? "PAUSE" : "START (t)"}
          </button>
          <button type="button" onClick={reset} style={timerBtnStyle}>
            RESET
          </button>
        </div>
      </div>
    </VisualCard>
  );
}

const timerBtnStyle: React.CSSProperties = {
  background: "transparent",
  border: "1px solid var(--accent)",
  color: "var(--accent)",
  fontFamily: "inherit",
  fontSize: 17,
  padding: "6px 12px",
  cursor: "pointer",
  transition: "background-color 320ms ease, transform 320ms ease",
};

export function Module6to10Visual({
  visual,
  stepIndex,
}: {
  visual: VisualId;
  stepIndex: number;
}) {
  const animRef = useRef({
    funnelAlphas: [0.85, 0.25, 0.25, 0.25],
    funnelWidths: [140, 100, 70, 40],
    loopBoxX: 48,
    loopBoxY: 32,
  });

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);

      if (visual === "dots-97-3") {
        const intro = easeOutQuart(Math.min(1, t / 1.4));
        let idx = 0;
        for (let r = 0; r < 5; r++) {
          for (let col = 0; col < 20; col++) {
            const hot = idx >= 97;
            ctx.fillStyle = hot ? c.accent : c.dim;
            ctx.globalAlpha =
              (hot ? 0.72 + 0.26 * Math.sin(t * 1.35 + idx) : 0.35) * intro;
            ctx.fillRect(36 + col * 26, 26 + r * 28, hot ? 12 : 8, hot ? 12 : 8);
            idx++;
          }
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("97% don't matter · 3% critical hot paths", 36, 192);
        return;
      }

      if (visual === "target-line" || visual === "ci-gate") {
        const targetY = 74;
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = c.warn;
        ctx.beginPath();
        ctx.moveTo(30, targetY);
        ctx.lineTo(w - 30, targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillStyle = c.warn;
        ctx.fillText("budget: p95 / p99 < 300 ms", 34, targetY - 10);

        const bars = [140, 190, 240, 340, 210, 170];
        bars.forEach((ms, i) => {
          const grow = easeOutQuart(Math.min(1, Math.max(0, (t - i * 0.12) / 1.15)));
          const breath = Math.sin(t * 1.2 + i) * 2;
          const bh = Math.max(2, ((ms / 400) * 120 + breath) * grow);
          const x = 60 + i * 82;
          ctx.fillStyle = ms >= 300 ? c.bad : c.accent;
          ctx.fillRect(x, 195 - bh, 42, bh);
        });
        return;
      }

      if (visual === "attack-funnel") {
        const tiers = [
          { label: "1. Algorithm (100×+)", w: 500, col: c.accent },
          { label: "2. I/O (10×)", w: 360, col: c.cyan },
          { label: "3. Allocation (1.1–2×)", w: 220, col: c.warn },
          { label: "4. Micro-tweaks (%)", w: 155, col: c.dim },
        ];
        tiers.forEach((tr, i) => {
          const isUnlocked = stepIndex >= i + 1 || stepIndex === 0;
          const targetAlpha = isUnlocked ? 0.88 : 0.22;
          const targetW = isUnlocked ? tr.w : tr.w * 0.72;
          animRef.current.funnelAlphas[i] = damp(
            animRef.current.funnelAlphas[i],
            targetAlpha,
            3.5,
            dt
          );
          animRef.current.funnelWidths[i] = damp(
            animRef.current.funnelWidths[i],
            targetW,
            3.5,
            dt
          );

          const y = 24 + i * 44;
          ctx.fillStyle = tr.col;
          ctx.globalAlpha = animRef.current.funnelAlphas[i];
          ctx.fillRect(36, y, animRef.current.funnelWidths[i], 28);
          ctx.globalAlpha = Math.max(0.4, animRef.current.funnelAlphas[i]);
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = c.bg;
          ctx.fillText(tr.label, 46, y + 20);
        });
        ctx.globalAlpha = 1;
        return;
      }

      if (visual === "burn-bar") {
        const remain = Math.max(0.12, 1 - ((t * 0.075) % 0.88));
        ctx.strokeStyle = c.dim;
        ctx.strokeRect(36, 70, w - 72, 36);
        ctx.fillStyle = remain < 0.25 ? c.bad : remain < 0.45 ? c.warn : c.accent;
        ctx.fillRect(38, 72, (w - 76) * remain, 32);
        ctx.fillStyle = c.fg;
        drawPretextCaption(
          ctx,
          "99.9% SLO → 43.2 minutes/month error budget",
          36,
          146,
          w - 72,
          '700 18px "JetBrains Mono", monospace',
          23,
          "top"
        );
        return;
      }

      if (visual === "loop-cycle") {
        // Clockwise cycle: 0 (TL) -> 1 (TR) -> 3 (BR) -> 2 (BL)
        const boxes = [
          { label: "1. Measure", x: 48, y: 32 },
          { label: "2. Hotspot", x: 320, y: 32 },
          { label: "3. Change 1", x: 320, y: 120 },
          { label: "4. Re-measure", x: 48, y: 120 },
        ];
        const active = Math.floor(t * 0.45) % 4;
        animRef.current.loopBoxX = damp(animRef.current.loopBoxX, boxes[active].x, 4.2, dt);
        animRef.current.loopBoxY = damp(animRef.current.loopBoxY, boxes[active].y, 4.2, dt);

        // Smoothly gliding active frame
        ctx.fillStyle = c.accent;
        ctx.globalAlpha = 0.08;
        ctx.fillRect(animRef.current.loopBoxX, animRef.current.loopBoxY, 220, 52);
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(animRef.current.loopBoxX, animRef.current.loopBoxY, 220, 52);
        ctx.lineWidth = 1;
        ctx.globalAlpha = 1;

        boxes.forEach((b, i) => {
          ctx.strokeStyle = c.dim;
          ctx.strokeRect(b.x, b.y, 220, 52);
          ctx.font = '700 19px "JetBrains Mono", monospace';
          ctx.fillStyle = i === active ? c.accent : c.fg;
          ctx.fillText(b.label, b.x + 16, b.y + 32);
        });
        return;
      }

      if (visual === "vanishing-loop") {
        ctx.font = '700 52px "JetBrains Mono", monospace';
        ctx.fillStyle = c.bad;
        ctx.fillText("0 ns/op", 44, 96);
        for (let i = 0; i < 18; i++) {
          const age = (t * 0.42 + i * 0.13) % 1;
          const sx = 300 + i * 14 + Math.sin(t * 1.2 + i) * 6;
          const sy = 104 - age * 64;
          ctx.fillStyle = c.dim;
          ctx.globalAlpha = (1 - age) * 0.7;
          ctx.fillRect(sx, sy, 4, 4);
        }
        ctx.globalAlpha = 1;
        ctx.font = '400 17px "JetBrains Mono", monospace';
        ctx.fillStyle = c.dim;
        ctx.fillText("*poof* JIT deleted your unused loop!", 44, 146);
        return;
      }

      if (visual === "input-stream") {
        const rows = 5;
        const scanRow = Math.min(3, Math.floor((t * 0.75) % 6));
        for (let i = 0; i < rows; i++) {
          const y = 26 + i * 34;
          const mismatch = i === 3;
          if (i === scanRow) {
            ctx.fillStyle = mismatch ? c.bad : c.accent;
            ctx.globalAlpha = 0.1;
            ctx.fillRect(28, y, w - 56, 28);
            ctx.globalAlpha = 1;
          }
          ctx.font = '700 18px "JetBrains Mono", monospace';
          ctx.fillStyle = mismatch ? c.bad : c.accent;
          ctx.fillText(
            mismatch ? `xs=[3,3,1] → fast ≠ simple [ORACLE FAIL]` : `xs=[${i + 1},2,${i}] → fast === simple [OK]`,
            36,
            y + 20
          );
        }
        return;
      }
    },
    [visual, stepIndex]
  );

  const ref = useRafCanvas(draw, 620, 210);

  if (visual === "flame-builder") {
    return <FlameBuilderVisual />;
  }
  if (visual === "challenge-intro") {
    return <ChallengeTimerVisual />;
  }

  return (
    <VisualCard title={visual.toUpperCase()} tag="LIVE">
      <canvas ref={ref} width={620} height={210} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}
