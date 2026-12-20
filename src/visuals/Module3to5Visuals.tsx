"use client";

import { useCallback, useRef } from "react";
import { damp, drawPretextCaption, getThemeColors, useRafCanvas, VisualCard } from "./VisualShared";
import benchmarks from "../data/benchmarks.json";
import type { VisualId } from "../engine/slideFx";

export function Module3to5Visual({
  visual,
  stepIndex,
}: {
  visual: VisualId;
  stepIndex: number;
}) {
  const animRef = useRef({
    cacheBlockX: 28,
    slotRow2Alpha: 0,
    batchBlend: 0,
    hitRate: 0.95,
    hitAvgMs: 3.45,
    amdahlParallel: 0.95,
    amdahlSpeedup: 1.0,
  });

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dt: number) => {
      const c = getThemeColors();
      ctx.clearRect(0, 0, w, h);

      if (visual === "memory-rings") {
        const cx = w * 0.28;
        const cy = h * 0.52;
        const rings = [
          { r: 24, label: "L1 ~1ns", col: c.accent, speed: 2.3 },
          { r: 48, label: "L2 ~4ns", col: c.cyan, speed: 1.1 },
          { r: 74, label: "L3 ~15ns", col: c.warn, speed: 0.52 },
          { r: 102, label: "RAM ~80ns", col: c.bad, speed: 0.2 },
        ];
        ctx.fillStyle = c.accent;
        ctx.fillRect(cx - 5, cy - 5, 10, 10);
        rings.forEach((rg, i) => {
          ctx.strokeStyle = rg.col;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
          ctx.stroke();

          const angle = t * rg.speed + i;
          ctx.globalAlpha = 1;
          ctx.fillStyle = rg.col;
          ctx.fillRect(
            Math.round(cx + Math.cos(angle) * rg.r) - 3,
            Math.round(cy + Math.sin(angle) * rg.r) - 3,
            6,
            6
          );
          ctx.font = '700 17px "JetBrains Mono", monospace';
          ctx.fillText(rg.label, cx + 135, 42 + i * 44);
        });
        return;
      }

      if (visual === "cache-line") {
        const touched = Math.floor(t * 0.72) % 32;
        const blockStart = Math.floor(touched / 16) * 16;
        const cellW = 16;
        const targetBlockX = 28 + blockStart * (cellW + 2);
        animRef.current.cacheBlockX = damp(animRef.current.cacheBlockX, targetBlockX, 4.2, dt);

        for (let i = 0; i < 32; i++) {
          const x = 28 + i * (cellW + 2);
          const inBlock = i >= blockStart && i < blockStart + 16;
          ctx.fillStyle = i === touched ? c.accent : inBlock ? c.cyan : c.dim;
          ctx.globalAlpha = i === touched ? 1 : inBlock ? 0.55 : 0.2;
          ctx.fillRect(x, 70, cellW, 42);
        }
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(animRef.current.cacheBlockX - 3, 66, 16 * (cellW + 2) + 4, 50);
        ctx.lineWidth = 1;
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.accent;
        drawPretextCaption(
          ctx,
          "64-byte cache line = 16 ints fetched together",
          28,
          150,
          w - 56,
          '700 18px "JetBrains Mono", monospace',
          23,
          "top"
        );
        return;
      }

      if (visual === "traversal-grids") {
        const size = 6;
        const step = Math.floor(t * 4.5) % (size * size);
        // Left: row major
        for (let r = 0; r < size; r++) {
          for (let col = 0; col < size; col++) {
            const idx = r * size + col;
            const x = 36 + col * 24;
            const y = 24 + r * 24;
            ctx.fillStyle = idx <= step ? c.accent : c.dim;
            ctx.globalAlpha = idx === step ? 1 : idx < step ? 0.82 : 0.22;
            ctx.fillRect(x, y, 18, 18);
            if (idx === step) {
              ctx.strokeStyle = c.fg;
              ctx.lineWidth = 2;
              ctx.strokeRect(x - 2, y - 2, 22, 22);
              ctx.lineWidth = 1;
            }
          }
        }
        // Right: col major
        for (let col = 0; col < size; col++) {
          for (let r = 0; r < size; r++) {
            const idx = col * size + r;
            const x = 340 + col * 24;
            const y = 24 + r * 24;
            ctx.fillStyle = idx <= step ? c.bad : c.dim;
            ctx.globalAlpha = idx === step ? 1 : idx < step ? 0.82 : 0.22;
            ctx.fillRect(x, y, 18, 18);
            if (idx === step) {
              ctx.strokeStyle = c.fg;
              ctx.lineWidth = 2;
              ctx.strokeRect(x - 2, y - 2, 22, 22);
              ctx.lineWidth = 1;
            }
          }
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText(`row-by-row: ${benchmarks.rowVsCol.rowMajorMs} ms`, 36, 198);
        ctx.fillStyle = c.bad;
        ctx.fillText(`col-by-col: ${benchmarks.rowVsCol.colMajorMs} ms`, 340, 198);
        return;
      }

      if (visual === "slot-table") {
        const expanded = stepIndex >= 2;
        animRef.current.slotRow2Alpha = damp(
          animRef.current.slotRow2Alpha,
          expanded ? 1 : 0,
          3.2,
          dt
        );
        const slots = expanded ? 32 : 16;
        const filled = Math.min(slots, Math.floor((t * 2.2) % (slots + 4)));
        const cols = 16;
        for (let i = 0; i < 32; i++) {
          const row = Math.floor(i / cols);
          if (row === 1 && animRef.current.slotRow2Alpha < 0.02) continue;
          const rowAlpha = row === 1 ? animRef.current.slotRow2Alpha : 1;
          const col = i % cols;
          const x = 36 + col * 34;
          const y = 44 + row * 48 + (row === 1 ? (1 - rowAlpha) * 14 : 0);
          ctx.globalAlpha = rowAlpha;
          ctx.strokeStyle = i >= Math.floor(slots * 0.75) ? c.warn : c.dim;
          ctx.strokeRect(x, y, 28, 32);
          if (i < filled && (row === 0 || expanded)) {
            ctx.fillStyle = i >= Math.floor(slots * 0.75) ? c.bad : c.accent;
            ctx.fillRect(x + 4, y + 4, 20, 24);
          }
        }
        ctx.globalAlpha = 1;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillStyle = c.warn;
        ctx.fillText(`capacity=${slots} · resize at 75% (${Math.floor(slots * 0.75)})`, 36, 178);
        return;
      }

      if (visual === "n-plus-one") {
        ctx.strokeStyle = c.accent;
        ctx.strokeRect(36, 68, 96, 64);
        ctx.fillStyle = c.fg;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillText("APP", 66, 105);

        ctx.strokeStyle = c.cyan;
        ctx.strokeRect(w - 132, 68, 96, 64);
        ctx.fillText("DB", w - 98, 105);

        const isBatched = stepIndex >= 2;
        animRef.current.batchBlend = damp(animRef.current.batchBlend, isBatched ? 1 : 0, 3.0, dt);
        const blend = animRef.current.batchBlend;

        // N+1 swarm fades out smoothly as 2 batched packets fade in
        if (blend < 0.98) {
          ctx.globalAlpha = 1 - blend;
          for (let i = 0; i < 16; i++) {
            const prog = (t * 0.52 + i * 0.12) % 1;
            const x = 140 + prog * (w - 284);
            const y = 76 + (i % 5) * 11;
            ctx.fillStyle = c.bad;
            ctx.fillRect(Math.round(x), y, 8, 5);
          }
        }
        if (blend > 0.02) {
          ctx.globalAlpha = blend;
          for (let i = 0; i < 2; i++) {
            const prog = (t * 0.45 + i * 0.48) % 1;
            const x = 140 + prog * (w - 300);
            const y = 88 + i * 18;
            ctx.fillStyle = c.accent;
            ctx.fillRect(Math.round(x), y, 24, 9);
          }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = isBatched ? c.accent : c.bad;
        ctx.fillText(
          isBatched ? "batched: 2 queries · ~4 ms" : "N+1: 101 queries · 202 ms",
          165,
          176
        );
        return;
      }

      if (visual === "hit-rate-dial") {
        const hit95 = stepIndex < 2;
        const targetRate = hit95 ? 0.95 : 0.5;
        const targetAvg = hit95 ? 3.45 : 25.5;
        animRef.current.hitRate = damp(animRef.current.hitRate, targetRate, 3.0, dt);
        animRef.current.hitAvgMs = damp(animRef.current.hitAvgMs, targetAvg, 3.0, dt);

        const rate = animRef.current.hitRate;
        const cx = 140;
        const cy = 115;
        ctx.lineWidth = 14;
        ctx.strokeStyle = c.dim;
        ctx.beginPath();
        ctx.arc(cx, cy, 72, Math.PI, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = rate > 0.72 ? c.accent : c.bad;
        ctx.beginPath();
        ctx.arc(cx, cy, 72, Math.PI, Math.PI + Math.PI * rate);
        ctx.stroke();
        ctx.lineWidth = 1;

        ctx.font = '700 28px "JetBrains Mono", monospace';
        ctx.fillStyle = rate > 0.72 ? c.accent : c.bad;
        ctx.fillText(`${Math.round(rate * 100)}% hits`, 260, 88);
        ctx.fillStyle = c.fg;
        ctx.fillText(`avg cost: ${animRef.current.hitAvgMs.toFixed(2)} ms`, 260, 132);
        return;
      }

      if (visual === "amdahl-bar") {
        const serial = 0.05;
        const cores = [1, 2, 4, 8, 64][Math.min(4, Math.floor(t / 2.4) % 5)];
        const targetParallel = (1 - serial) / cores;
        const targetSpeedup = 1 / (serial + targetParallel);
        animRef.current.amdahlParallel = damp(
          animRef.current.amdahlParallel,
          targetParallel,
          3.6,
          dt
        );
        animRef.current.amdahlSpeedup = damp(
          animRef.current.amdahlSpeedup,
          targetSpeedup,
          3.6,
          dt
        );

        const totalW = w - 80;
        ctx.fillStyle = c.bad;
        ctx.fillRect(40, 56, totalW * serial, 36);
        ctx.fillStyle = c.accent;
        ctx.fillRect(40 + totalW * serial, 56, totalW * animRef.current.amdahlParallel, 36);
        ctx.strokeStyle = c.dim;
        ctx.strokeRect(40, 56, totalW, 36);
        ctx.fillStyle = c.fg;
        drawPretextCaption(
          ctx,
          `p=95%, cores=${cores} → ${animRef.current.amdahlSpeedup.toFixed(1)}× (asymptote: 20×)`,
          40,
          138,
          w - 80,
          '700 20px "JetBrains Mono", monospace',
          25,
          "top"
        );
        return;
      }

      if (visual === "gate-contention") {
        const gateX = w * 0.68;
        ctx.strokeStyle = c.warn;
        ctx.strokeRect(gateX, 32, 24, 150);
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = c.accent;
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 1.4 + i * 0.6);
          ctx.fillRect(gateX + 6, 38 + i * 14, 12, 8);
        }
        ctx.globalAlpha = 1;
        // 190 waiting dots breathing calmly in queue
        for (let i = 0; i < 95; i++) {
          const col = i % 10;
          const row = Math.floor(i / 10);
          const drift = Math.sin(t * 1.5 + i * 0.35) * 2.2;
          ctx.fillStyle = c.bad;
          ctx.fillRect(44 + row * 34 + drift, 38 + col * 14, 6, 6);
        }
        ctx.fillStyle = c.bad;
        drawPretextCaption(
          ctx,
          "200 threads → 10 DB pool slots (190 waiting)",
          44,
          206,
          w - 88,
          '700 18px "JetBrains Mono", monospace',
          22,
          "bottom"
        );
        return;
      }

      if (visual === "virtual-swarm") {
        // Hundreds of tiny glowing dots (virtual threads)
        for (let i = 0; i < 180; i++) {
          const x = 34 + (i % 30) * 18;
          const y = 30 + Math.floor(i / 30) * 22;
          const wave = (Math.sin(t * 1.15 + i * 0.55) + 1) * 0.5;
          ctx.fillStyle = wave > 0.58 ? c.accent : c.dim;
          ctx.globalAlpha = 0.3 + wave * 0.7;
          ctx.fillRect(x, y, 4, 4);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.accent;
        drawPretextCaption(
          ctx,
          "100,000 virtual threads park cheaply on I/O",
          34,
          196,
          w - 68,
          '700 18px "JetBrains Mono", monospace',
          22,
          "bottom"
        );
        return;
      }

      if (visual === "tidy-vs-scattered") {
        const count = 8;
        const active = Math.floor(t * 1.4) % count;
        // Top: contiguous ArrayList block
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("ArrayList (contiguous cache-friendly block)", 36, 28);
        for (let i = 0; i < count; i++) {
          const x = 36 + i * 52;
          ctx.fillStyle = i <= active ? c.accent : c.dim;
          ctx.globalAlpha = i === active ? 1 : i < active ? 0.72 : 0.22;
          ctx.fillRect(x, 38, 48, 28);
        }

        // Bottom: scattered LinkedList nodes chasing pointers
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.bad;
        ctx.fillText("LinkedList (pointer-chasing across heap)", 36, 102);
        const nodes = [
          { x: 44, y: 120 },
          { x: 390, y: 156 },
          { x: 170, y: 162 },
          { x: 510, y: 118 },
          { x: 275, y: 122 },
          { x: 96, y: 164 },
          { x: 448, y: 164 },
          { x: 325, y: 164 },
        ];
        ctx.strokeStyle = c.bad;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        for (let i = 0; i < active; i++) {
          ctx.moveTo(nodes[i].x + 14, nodes[i].y + 12);
          ctx.lineTo(nodes[i + 1].x + 14, nodes[i + 1].y + 12);
        }
        ctx.stroke();
        nodes.forEach((nd, i) => {
          ctx.globalAlpha = i === active ? 1 : i < active ? 0.75 : 0.28;
          ctx.fillStyle = i <= active ? c.bad : c.dim;
          ctx.fillRect(nd.x, nd.y, 28, 24);
        });
        ctx.globalAlpha = 1;
        return;
      }

      if (visual === "loop-vs-trip") {
        const maxW = w - 80;
        const pulse = 0.92 + 0.08 * Math.sin(t * 1.6);
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = c.accent;
        ctx.fillText("1,000,000 in-memory loop steps (~1 ms)", 40, 44);
        ctx.fillRect(40, 54, Math.max(4, maxW * 0.015), 24);

        ctx.fillStyle = c.bad;
        ctx.fillText("1,000 database round-trips @ 2 ms (2,000 ms)", 40, 118);
        ctx.globalAlpha = pulse;
        ctx.fillRect(40, 128, maxW, 28);
        ctx.globalAlpha = 1;

        drawPretextCaption(
          ctx,
          "1 DB trip ≈ 1,000,000 simple CPU steps",
          40,
          196,
          maxW,
          '700 17px "JetBrains Mono", monospace',
          22,
          "bottom"
        );
        return;
      }
    },
    [visual, stepIndex]
  );

  const ref = useRafCanvas(draw, 620, 220);

  return (
    <VisualCard title={visual.toUpperCase()} tag="RUNTIME">
      <canvas ref={ref} width={620} height={220} style={{ width: "100%", height: "auto" }} />
    </VisualCard>
  );
}
