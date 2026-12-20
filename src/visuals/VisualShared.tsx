"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useDeckStore, type ColorTheme } from "../engine/store";
import { layoutCanvasCaption } from "../fx/text/pretextLayout";

const THEME_PALETTES: Record<
  ColorTheme,
  {
    bg: string;
    fg: string;
    accent: string;
    dim: string;
    warn: string;
    bad: string;
    cyan: string;
  }
> = {
  obsidian: {
    bg: "#030304",
    fg: "#ffffff",
    accent: "#d4f73e",
    dim: "#868b96",
    warn: "#f59e0b",
    bad: "#fb7185",
    cyan: "#93c5fd",
  },
  ember: {
    bg: "#040303",
    fg: "#ffffff",
    accent: "#f97316",
    dim: "#8e847c",
    warn: "#fbbf24",
    bad: "#f43f5e",
    cyan: "#93c5fd",
  },
  mono: {
    bg: "#020203",
    fg: "#ffffff",
    accent: "#ffffff",
    dim: "#7c818c",
    warn: "#e2e8f0",
    bad: "#fb7185",
    cyan: "#93c5fd",
  },
};

export function getThemeColors() {
  const theme = useDeckStore.getState().theme;
  return THEME_PALETTES[theme] ?? THEME_PALETTES.obsidian;
}

export function drawPretextCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baselineY: number,
  maxWidth: number,
  font = '700 18px "JetBrains Mono", monospace',
  lineHeight = 23,
  anchor: "top" | "bottom" = "bottom"
): number {
  const lines = layoutCanvasCaption(text, font, maxWidth, lineHeight);
  ctx.font = font;
  const startY =
    anchor === "bottom"
      ? baselineY - Math.max(0, lines.length - 1) * lineHeight
      : baselineY;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i].text, x, startY + i * lineHeight);
  }
  return lines.length * lineHeight;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function easeOutQuart(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - clamped, 4);
}

export function useRafCanvas(
  draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => void,
  width = 620,
  height = 240
) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const quality = useDeckStore((s) => s.quality);
  const theme = useDeckStore((s) => s.theme);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    let last = start;

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      drawRef.current(ctx, t, width, height, dt);
      if (quality === "full") {
        raf = requestAnimationFrame(frame);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [width, height, quality, theme]);

  useEffect(() => {
    if (quality === "full") return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
      drawRef.current(ctx, 1.5, width, height, 0.016);
    }
  }, [draw, quality, width, height]);

  return ref;
}

export function VisualCard({
  title,
  tag,
  children,
}: {
  title: string;
  tag?: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        border: "1px solid var(--border)",
        background: "var(--panel-bg)",
        backdropFilter: "blur(14px)",
        overflow: "hidden",
        transition: "border-color 180ms ease",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 16px",
          borderBottom: "1px solid var(--border)",
          fontSize: 11,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--dim)",
          background: "rgba(255, 255, 255, 0.022)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 5, height: 5, background: "var(--accent)" }} />
          <span>{title}</span>
        </span>
        <span>{tag ?? "TELEMETRY"}</span>
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  );
}
