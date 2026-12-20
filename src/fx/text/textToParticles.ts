import { layoutWithLines } from "@chenglou/pretext";
import { createRng, curlNoise, ParticlePool } from "../particles/engine";
import { balanceTextWidth, getPreparedWithSegments } from "./pretextLayout";

export interface TextParticleTargets {
  points: { x: number; y: number }[];
  lineCount: number;
  height: number;
}

export async function sampleTextPoints(
  text: string,
  font: string,
  maxWidth: number,
  lineHeight: number,
  anchorX: number,
  anchorY: number,
  maxParticles: number,
  align: "center" | "left" = "center",
  letterSpacing = 0
): Promise<TextParticleTargets> {
  await document.fonts.ready;
  const effectiveMaxW = balanceTextWidth(text, font, maxWidth, letterSpacing) ?? maxWidth;
  const prepared = getPreparedWithSegments(text, font, letterSpacing);
  const { lines, lineCount, height } = layoutWithLines(prepared, effectiveMaxW, lineHeight);

  const canvas = document.createElement("canvas");
  const w = Math.max(240, Math.min(2400, Math.ceil(maxWidth + 64)));
  const h = Math.max(120, Math.ceil(lines.length * lineHeight + 48));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { points: [], lineCount, height };

  ctx.clearRect(0, 0, w, h);
  ctx.font = font;
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = align;

  const totalH = lines.length * lineHeight;
  const startY = h / 2 - totalH / 2 + lineHeight / 2;
  const drawX = align === "center" ? w / 2 : 24;
  lines.forEach((line, idx) => {
    ctx.fillText(line.text, drawX, startY + idx * lineHeight);
  });

  const img = ctx.getImageData(0, 0, w, h).data;
  const rawPoints: { x: number; y: number }[] = [];
  const step = 3;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = img[(y * w + x) * 4 + 3];
      if (a > 90) {
        const px = align === "center" ? anchorX - w / 2 + x : anchorX - 24 + x;
        const py = anchorY - h / 2 + y;
        rawPoints.push({ x: px, y: py });
      }
    }
  }

  if (rawPoints.length <= maxParticles) {
    return { points: rawPoints, lineCount, height };
  }

  const stride = rawPoints.length / maxParticles;
  const sampled: { x: number; y: number }[] = [];
  for (let i = 0; i < maxParticles; i++) {
    sampled.push(rawPoints[Math.floor(i * stride)]);
  }
  return { points: sampled, lineCount, height };
}

export function morphParticlePoolToTargets(
  pool: ParticlePool,
  targets: { x: number; y: number }[],
  seed = 101
): void {
  const rng = createRng(seed);
  if (targets.length === 0) {
    pool.clear();
    return;
  }

  const prevCount = pool.count;
  const prevX = prevCount > 0 ? pool.x.slice(0, prevCount) : null;
  const prevY = prevCount > 0 ? pool.y.slice(0, prevCount) : null;

  pool.clear();
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    let sx: number;
    let sy: number;
    let vx = 0;
    let vy = 0;

    if (prevX && prevY && prevCount > 0) {
      // Smoothly retarget from previous headline's particle positions + slight curl swirl!
      const srcIdx = i % prevCount;
      sx = prevX[srcIdx] + (rng() - 0.5) * 18;
      sy = prevY[srcIdx] + (rng() - 0.5) * 18;
      const [cx, cy] = curlNoise(sx * 0.006, sy * 0.006);
      vx = cx * 140;
      vy = cy * 140;
    } else {
      const angle = rng() * Math.PI * 2;
      const dist = 90 + rng() * 340;
      sx = t.x + Math.cos(angle) * dist;
      sy = t.y + Math.sin(angle) * dist;
    }

    const idx = pool.spawn(
      sx,
      sy,
      vx,
      vy,
      2,
      1.0,
      0,
      i % 14 === 0 ? 1 : 0,
      0.88
    );
    if (idx >= 0) {
      pool.tx[idx] = t.x;
      pool.ty[idx] = t.y;
    }
  }
}

export function burstParticlePoolToTargets(
  pool: ParticlePool,
  targets: { x: number; y: number }[],
  viewportW: number,
  viewportH: number,
  seed = 202
): void {
  const rng = createRng(seed);
  pool.clear();
  if (targets.length === 0) return;

  const cx = viewportW * 0.5;
  const cy = viewportH * 0.5;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const angle = rng() * Math.PI * 2;
    const radius = 140 + rng() * Math.max(viewportW, viewportH) * 0.45;
    const sx = cx + Math.cos(angle) * radius;
    const sy = cy + Math.sin(angle) * radius;
    // Tangential swirl + outward burst initial velocity before spring pulls them home
    const speed = 180 + rng() * 260;
    const vx = -Math.sin(angle) * speed + Math.cos(angle) * 90;
    const vy = Math.cos(angle) * speed + Math.sin(angle) * 90;

    const idx = pool.spawn(
      sx,
      sy,
      vx,
      vy,
      rng() > 0.75 ? 3 : 2,
      1.0,
      0,
      i % 4 === 0 ? 1 : 0,
      0.95
    );
    if (idx >= 0) {
      pool.tx[idx] = t.x;
      pool.ty[idx] = t.y;
    }
  }
}
