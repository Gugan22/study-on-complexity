// Deterministic PRNG (mulberry32)
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fast 2D value/gradient noise for curl flow (zero allocations)
function hash2(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function noise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function curlNoise(x: number, y: number, eps = 0.01): [number, number] {
  const n1 = noise2D(x, y + eps);
  const n2 = noise2D(x, y - eps);
  const n3 = noise2D(x + eps, y);
  const n4 = noise2D(x - eps, y);
  const dndy = (n1 - n2) / (2 * eps);
  const dndx = (n3 - n4) / (2 * eps);
  return [dndy, -dndx];
}

export const PARTICLE_MAX = 20000;

export class ParticlePool {
  readonly capacity: number;
  count = 0;

  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly tx: Float32Array;
  readonly ty: Float32Array;
  readonly life: Float32Array;
  readonly maxLife: Float32Array;
  readonly size: Float32Array;
  readonly kind: Float32Array;
  readonly tint: Float32Array;
  readonly alpha: Float32Array;

  // Spatial hash arrays (zero GC in loop)
  private cellHead: Int32Array;
  private cellNext: Int32Array;
  private gridCols = 0;
  private gridRows = 0;

  // Optional WebGL2 renderer for > 8000 particles
  private gl: WebGL2RenderingContext | null = null;
  private glProgram: WebGLProgram | null = null;
  private glPosBuf: WebGLBuffer | null = null;
  private glSizeBuf: WebGLBuffer | null = null;
  private glAlphaBuf: WebGLBuffer | null = null;
  private glPosInterleaved: Float32Array;

  constructor(capacity = PARTICLE_MAX) {
    this.capacity = capacity;
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.px = new Float32Array(capacity);
    this.py = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.tx = new Float32Array(capacity);
    this.ty = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.size = new Float32Array(capacity);
    this.kind = new Float32Array(capacity);
    this.tint = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);

    this.cellHead = new Int32Array(128 * 128);
    this.cellNext = new Int32Array(capacity);
    this.glPosInterleaved = new Float32Array(capacity * 2);
  }

  clear(): void {
    this.count = 0;
  }

  spawn(
    x: number,
    y: number,
    vx = 0,
    vy = 0,
    size = 2,
    life = 999,
    kind = 0,
    tint = 0,
    alpha = 1
  ): number {
    if (this.count >= this.capacity) return -1;
    const i = this.count++;
    this.x[i] = x;
    this.y[i] = y;
    this.px[i] = x;
    this.py[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.tx[i] = x;
    this.ty[i] = y;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.size[i] = size;
    this.kind[i] = kind;
    this.tint[i] = tint;
    this.alpha[i] = alpha;
    return i;
  }

  buildSpatialHash(width: number, height: number, cellSize: number): void {
    this.gridCols = Math.max(1, Math.ceil(width / cellSize));
    this.gridRows = Math.max(1, Math.ceil(height / cellSize));
    const total = this.gridCols * this.gridRows;
    if (total > this.cellHead.length) {
      this.cellHead = new Int32Array(total);
    }
    this.cellHead.fill(-1, 0, total);

    for (let i = 0; i < this.count; i++) {
      const cx = Math.min(this.gridCols - 1, Math.max(0, Math.floor(this.x[i] / cellSize)));
      const cy = Math.min(this.gridRows - 1, Math.max(0, Math.floor(this.y[i] / cellSize)));
      const cell = cy * this.gridCols + cx;
      this.cellNext[i] = this.cellHead[cell];
      this.cellHead[cell] = i;
    }
  }

  forEachNeighbor(
    i: number,
    cellSize: number,
    cb: (j: number) => void
  ): void {
    const cx = Math.min(this.gridCols - 1, Math.max(0, Math.floor(this.x[i] / cellSize)));
    const cy = Math.min(this.gridRows - 1, Math.max(0, Math.floor(this.y[i] / cellSize)));
    for (let dy = -1; dy <= 1; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= this.gridRows) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= this.gridCols) continue;
        let j = this.cellHead[ny * this.gridCols + nx];
        while (j !== -1) {
          if (j !== i) cb(j);
          j = this.cellNext[j];
        }
      }
    }
  }

  stepSprings(dt: number, stiffness = 48, damping = 12): void {
    for (let i = 0; i < this.count; i++) {
      this.px[i] = this.x[i];
      this.py[i] = this.y[i];
      const ax = (this.tx[i] - this.x[i]) * stiffness - this.vx[i] * damping;
      const ay = (this.ty[i] - this.y[i]) * stiffness - this.vy[i] * damping;
      this.vx[i] += ax * dt;
      this.vy[i] += ay * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
  }

  applyPointerRepel(px: number, py: number, radius = 120, strength = 680, dt = 1 / 60): void {
    const r2 = radius * radius;
    for (let i = 0; i < this.count; i++) {
      const dx = this.x[i] - px;
      const dy = this.y[i] - py;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < r2) {
        const d = Math.sqrt(d2);
        const f = (1 - d / radius) * strength * dt;
        this.vx[i] += (dx / d) * f;
        this.vy[i] += (dy / d) * f;
      }
    }
  }

  draw2D(
    ctx: CanvasRenderingContext2D,
    palette: [string, string, string, string],
    interp = 1,
    trailAlpha = 0.14
  ): void {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    if (trailAlpha >= 1) {
      ctx.clearRect(0, 0, w, h);
    } else {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${trailAlpha})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let t = 0; t < palette.length; t++) {
      ctx.fillStyle = palette[t];
      for (let i = 0; i < this.count; i++) {
        if ((this.tint[i] | 0) !== t) continue;
        const a = this.alpha[i];
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        const rx = Math.round(this.px[i] + (this.x[i] - this.px[i]) * interp);
        const ry = Math.round(this.py[i] + (this.y[i] - this.py[i]) * interp);
        const s = Math.max(1, Math.min(4, Math.round(this.size[i])));
        ctx.fillRect(rx, ry, s, s);
      }
    }
    ctx.restore();
  }

  drawWebGLPoints(
    gl: WebGL2RenderingContext,
    width: number,
    height: number,
    colorRgb: [number, number, number]
  ): void {
    if (this.gl !== gl) {
      this.initGL(gl);
    }
    if (!this.glProgram) return;

    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    gl.useProgram(this.glProgram);
    const uRes = gl.getUniformLocation(this.glProgram, "u_res");
    const uColor = gl.getUniformLocation(this.glProgram, "u_color");
    gl.uniform2f(uRes, width, height);
    gl.uniform3f(uColor, colorRgb[0], colorRgb[1], colorRgb[2]);

    for (let i = 0; i < this.count; i++) {
      this.glPosInterleaved[i * 2] = this.x[i];
      this.glPosInterleaved[i * 2 + 1] = this.y[i];
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.glPosBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      this.glPosInterleaved.subarray(0, this.count * 2),
      gl.DYNAMIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.glSizeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.size.subarray(0, this.count), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.glAlphaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.alpha.subarray(0, this.count), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  private initGL(gl: WebGL2RenderingContext): void {
    this.gl = gl;
    const vs = `#version 300 es
    layout(location=0) in vec2 a_pos;
    layout(location=1) in float a_size;
    layout(location=2) in float a_alpha;
    uniform vec2 u_res;
    out float v_alpha;
    void main() {
      vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      gl_PointSize = clamp(a_size, 1.0, 4.0);
      v_alpha = a_alpha;
    }`;
    const fs = `#version 300 es
    precision mediump float;
    uniform vec3 u_color;
    in float v_alpha;
    out vec4 outColor;
    void main() {
      outColor = vec4(u_color, v_alpha);
    }`;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    this.glProgram = prog;
    this.glPosBuf = gl.createBuffer();
    this.glSizeBuf = gl.createBuffer();
    this.glAlphaBuf = gl.createBuffer();
  }
}
