import { createRng, curlNoise, ParticlePool } from "./engine";

export type AmbientKind = "dust-field" | "warp-stars";

export class AmbientScene {
  private pool = new ParticlePool(320);
  private rng = createRng(1337);
  private kind: AmbientKind = "dust-field";
  private swell = 0;
  private width = 1920;
  private height = 1080;

  constructor() {
    this.initDust();
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const sx = width / Math.max(1, this.width);
    const sy = height / Math.max(1, this.height);
    this.width = width;
    this.height = height;
    for (let i = 0; i < this.pool.count; i++) {
      this.pool.x[i] *= sx;
      this.pool.y[i] *= sy;
      this.pool.px[i] = this.pool.x[i];
      this.pool.py[i] = this.pool.y[i];
    }
  }

  setKind(kind: AmbientKind): void {
    if (this.kind === kind) return;
    this.kind = kind;
    if (kind === "warp-stars") {
      this.initWarp();
    } else {
      this.initDust();
    }
  }

  triggerSwell(): void {
    this.swell = 1;
  }

  private initDust(): void {
    this.pool.clear();
    this.rng = createRng(4242);
    // Sparse, calm horizontal execution particles (no distracting clutter)
    for (let i = 0; i < 160; i++) {
      this.pool.spawn(
        this.rng() * this.width,
        this.rng() * this.height,
        12 + this.rng() * 14,
        (this.rng() - 0.5) * 4,
        this.rng() > 0.86 ? 2 : 1.5,
        999,
        0,
        this.rng() > 0.92 ? 1 : 0,
        0.1 + this.rng() * 0.22
      );
    }
  }

  private initWarp(): void {
    this.pool.clear();
    this.rng = createRng(9001);
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    for (let i = 0; i < 220; i++) {
      const angle = this.rng() * Math.PI * 2;
      const dist = 24 + this.rng() * (Math.max(this.width, this.height) * 0.5);
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      this.pool.spawn(x, y, Math.cos(angle) * 24, Math.sin(angle) * 24, 1.5, 999, 0, i % 10 === 0 ? 1 : 0, 0.55);
    }
  }

  update(dt: number, t: number, pointerX: number, pointerY: number): void {
    this.swell = Math.max(0, this.swell - dt * 2.2);
    const w = this.width;
    const h = this.height;

    if (this.kind === "warp-stars") {
      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let i = 0; i < this.pool.count; i++) {
        this.pool.px[i] = this.pool.x[i];
        this.pool.py[i] = this.pool.y[i];
        const dx = this.pool.x[i] - cx;
        const dy = this.pool.y[i] - cy;
        const dist = Math.max(10, Math.hypot(dx, dy));
        const speed = 260 + dist * 2.4;
        this.pool.x[i] += (dx / dist) * speed * dt;
        this.pool.y[i] += (dy / dist) * speed * dt;
        if (
          this.pool.x[i] < -40 ||
          this.pool.x[i] > w + 40 ||
          this.pool.y[i] < -40 ||
          this.pool.y[i] > h + 40
        ) {
          const a = this.rng() * Math.PI * 2;
          const r = 12 + this.rng() * 80;
          this.pool.x[i] = cx + Math.cos(a) * r;
          this.pool.y[i] = cy + Math.sin(a) * r;
          this.pool.px[i] = this.pool.x[i];
          this.pool.py[i] = this.pool.y[i];
        }
      }
      return;
    }

    const boost = 1 + this.swell * 2.0;
    for (let i = 0; i < this.pool.count; i++) {
      this.pool.px[i] = this.pool.x[i];
      this.pool.py[i] = this.pool.y[i];
      const [cx, cy] = curlNoise(
        this.pool.x[i] * 0.0012 + t * 0.025,
        this.pool.y[i] * 0.0012
      );
      this.pool.vx[i] = this.pool.vx[i] * 0.96 + (10 + cx * 12) * boost * dt;
      this.pool.vy[i] = this.pool.vy[i] * 0.96 + cy * 10 * boost * dt;

      const dx = this.pool.x[i] - pointerX;
      const dy = this.pool.y[i] - pointerY;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1 && d2 < 14400) {
        const d = Math.sqrt(d2);
        const f = (1 - d / 120) * 180 * dt;
        this.pool.vx[i] += (dx / d) * f;
        this.pool.vy[i] += (dy / d) * f;
      }

      let nx = this.pool.x[i] + this.pool.vx[i] * dt;
      let ny = this.pool.y[i] + this.pool.vy[i] * dt;
      if (nx < 0) nx += w;
      if (nx >= w) nx -= w;
      if (ny < 0) ny += h;
      if (ny >= h) ny -= h;
      this.pool.x[i] = nx;
      this.pool.y[i] = ny;
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    accentColor: string,
    silverColor: string,
    _isTitleSlide: boolean,
    _pointerX: number,
    _pointerY: number
  ): void {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (this.kind === "warp-stars") {
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.save();
      ctx.strokeStyle = silverColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < this.pool.count; i++) {
        const x = this.pool.x[i];
        const y = this.pool.y[i];
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const len = Math.min(48, 4 + dist * 0.06);
        ctx.moveTo(x, y);
        ctx.lineTo(x - (dx / dist) * len, y - (dy / dist) * len);
      }
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const swellBoost = this.swell * 0.16;
    ctx.save();
    for (let i = 0; i < this.pool.count; i++) {
      const isAccent = this.pool.tint[i] > 0.5;
      ctx.fillStyle = isAccent ? accentColor : silverColor;
      ctx.globalAlpha = Math.min(0.55, this.pool.alpha[i] + swellBoost);
      const rx = Math.round(this.pool.x[i]);
      const ry = Math.round(this.pool.y[i]);
      const s = this.pool.size[i];
      ctx.fillRect(rx, ry, s, s);
    }
    ctx.restore();
  }
}
