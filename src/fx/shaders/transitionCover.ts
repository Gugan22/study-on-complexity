import { createProgram, createQuadVAO, FULLSCREEN_VS, hexToRgbNorm } from "./webglUtils";
import { DiffusionWebGL } from "./diffusionWebGL";

const COVER_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform int u_mode;
// 0=none, 1=scan-wipe, 2=cell-wipe, 3=ripple, 4=power-off, 5=power-on, 6=warp,
// 7=split-reveal, 8=matrix-cascade, 9=iris-aperture, 10=sine-curtain, 11=venetian-slats
uniform float u_progress;  // 0..1 within current phase
uniform int u_phase;       // 0=cover, 1=reveal
uniform vec2 u_origin;     // normalized 0..1
uniform vec2 u_res;
uniform vec3 u_bg;
uniform vec3 u_accent;
out vec4 outColor;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 px = uv * u_res;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec3 silver = vec3(0.92, 0.93, 0.96);

  if (u_mode == 1) {
    // scan-wipe: deliberate horizontal laser playhead with soft trailing glow
    float lineY = u_phase == 0 ? u_progress : (1.0 - u_progress);
    float covered = smoothstep(lineY + 0.015, lineY - 0.015, uv.y);
    float distLine = abs(uv.y - lineY);
    float hairline = exp(-distLine * 220.0);
    float wake = exp(-distLine * 28.0) * 0.22;
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.55), clamp(hairline * 0.9 + wake, 0.0, 1.0));
    float alpha = clamp(covered * 0.97 + hairline * 0.9, 0.0, 1.0);
    outColor = vec4(col, alpha);
    return;
  }

  if (u_mode == 2) {
    // cell-wipe: ordered architectural tile matrix flip
    vec2 cell = floor(px / 22.0);
    float diag = (uv.x * 0.38 + uv.y * 0.32);
    float threshold = clamp(hash2(cell) * 0.45 + diag * 0.78, 0.0, 1.0);
    float p = u_progress * 1.16 - 0.04;
    float cov = u_phase == 0
      ? smoothstep(threshold - 0.07, threshold + 0.07, p)
      : 1.0 - smoothstep(threshold - 0.07, threshold + 0.07, p);
    float edge = smoothstep(0.07, 0.0, abs(threshold - p));
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.45), edge * 0.65);
    outColor = vec4(col, clamp(cov * 0.97 + edge * 0.45, 0.0, 1.0));
    return;
  }

  if (u_mode == 3) {
    // ripple: expanding concentric shockwave rings
    float r = length((uv - u_origin) * vec2(aspect, 1.0));
    float t = u_phase == 0 ? u_progress : (1.0 - u_progress);
    float front = t * 2.15;
    float mask = smoothstep(front + 0.14, front - 0.10, r);
    float ring1 = exp(-abs(r - front) * 32.0);
    float ring2 = exp(-abs(r - max(0.0, front - 0.14)) * 44.0) * 0.45;
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.5), clamp(ring1 * 0.8 + ring2, 0.0, 1.0));
    outColor = vec4(col, clamp(mask * 0.96 + ring1 * 0.65, 0.0, 1.0));
    return;
  }

  if (u_mode == 4 || u_mode == 5) {
    // dot-matrix iris open/close
    float p = u_mode == 4
      ? (u_phase == 0 ? u_progress : 1.0)
      : (u_phase == 0 ? 1.0 - u_progress : 0.0);
    vec2 cell = floor(px / 10.0);
    float radial = length((uv - vec2(0.5)) * vec2(aspect * 0.65, 1.0));
    float jitter = hash2(cell) * 0.16;
    float alpha = smoothstep(1.05 - p * 1.25, 1.18 - p * 1.25, radial + jitter);
    if (u_mode == 4 && u_phase == 1) alpha = 1.0;
    outColor = vec4(u_bg, clamp(alpha, 0.0, 1.0));
    return;
  }

  if (u_mode == 6) {
    // warp: deep radial tunnel veil
    float t = u_phase == 0 ? u_progress : (1.0 - u_progress);
    float r = length(uv - vec2(0.5));
    float alpha = smoothstep(0.05, 0.88, t) * (0.65 + 0.35 * smoothstep(0.05, 0.65, r));
    outColor = vec4(u_bg, clamp(alpha, 0.0, 0.97));
    return;
  }

  if (u_mode == 7) {
    // split-reveal: symmetric horizontal execution curtain parting from center
    float halfDist = abs(uv.x - 0.5) * 2.0;
    float edgePos = u_phase == 0 ? (1.0 - u_progress) : u_progress;
    float covered = smoothstep(edgePos - 0.015, edgePos + 0.015, halfDist);
    float line = exp(-abs(halfDist - edgePos) * 180.0);
    float glow = exp(-abs(halfDist - edgePos) * 24.0) * 0.2;
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.55), clamp(line * 0.85 + glow, 0.0, 1.0));
    outColor = vec4(col, clamp(covered * 0.97 + line * 0.85, 0.0, 1.0));
    return;
  }

  if (u_mode == 8) {
    // matrix-cascade: 48 staggered vertical data columns sweeping down with glowing droplets
    float cols = 48.0;
    float colIdx = floor(uv.x * cols);
    float colLocalX = fract(uv.x * cols);
    float stagger = hash2(vec2(colIdx, 7.0)) * 0.38 + sin(colIdx * 0.45) * 0.08;
    float head = u_phase == 0
      ? (u_progress * 1.48 - stagger)
      : (1.0 + stagger - u_progress * 1.48);
    float covered = u_phase == 0
      ? smoothstep(head + 0.02, head - 0.02, uv.y)
      : smoothstep(head - 0.02, head + 0.02, uv.y);
    float droplet = exp(-abs(uv.y - head) * 95.0) * smoothstep(0.0, 0.2, colLocalX) * smoothstep(1.0, 0.8, colLocalX);
    float colLine = step(0.94, colLocalX) * covered * 0.08;
    vec3 col = mix(u_bg, u_accent, clamp(droplet * 0.9 + colLine, 0.0, 1.0));
    outColor = vec4(col, clamp(covered * 0.97 + droplet * 0.9, 0.0, 1.0));
    return;
  }

  if (u_mode == 9) {
    // iris-aperture: crisp octagonal/concentric radar iris expanding & contracting
    vec2 d = (uv - vec2(0.5)) * vec2(aspect, 1.0);
    // Octagonal norm blend for architectural feel
    float octDist = max(max(abs(d.x), abs(d.y)), (abs(d.x) + abs(d.y)) * 0.7071);
    float r = mix(length(d), octDist, 0.55);
    float maxR = 1.25;
    float radius = u_phase == 0 ? (u_progress * maxR) : ((1.0 - u_progress) * maxR);
    float covered = smoothstep(radius + 0.02, radius - 0.02, r);
    float rim = exp(-abs(r - radius) * 110.0);
    float innerRing = exp(-abs(r - max(0.0, radius - 0.09)) * 140.0) * 0.45;
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.6), clamp(rim * 0.9 + innerRing, 0.0, 1.0));
    outColor = vec4(col, clamp(covered * 0.97 + rim * 0.85, 0.0, 1.0));
    return;
  }

  if (u_mode == 10) {
    // sine-curtain: smooth harmonic oscilloscope wave rising & ebbing
    float wave = sin(uv.x * 7.5 + u_progress * 4.2) * 0.045
               + cos(uv.x * 13.0 - u_progress * 3.1) * 0.022;
    float level = u_phase == 0
      ? (1.08 - u_progress * 1.18 + wave)
      : (-0.08 + u_progress * 1.18 + wave);
    float covered = smoothstep(level - 0.02, level + 0.02, uv.y);
    float crest = exp(-abs(uv.y - level) * 150.0);
    float glow = exp(-abs(uv.y - level) * 26.0) * 0.22;
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.65), clamp(crest * 0.92 + glow, 0.0, 1.0));
    outColor = vec4(col, clamp(covered * 0.97 + crest * 0.85, 0.0, 1.0));
    return;
  }

  if (u_mode == 11) {
    // venetian-slats: 14 horizontal architectural louver blinds rotating in wave order
    float slats = 14.0;
    float slatIdx = floor(uv.y * slats);
    float slatLocal = fract(uv.y * slats); // 0..1 inside each slat
    float delay = (slatIdx / slats) * 0.35;
    float localP = clamp((u_progress * 1.38 - delay), 0.0, 1.0);
    float openAmt = u_phase == 0 ? localP : (1.0 - localP);
    float distCenter = abs(slatLocal - 0.5) * 2.0; // 0 at center, 1 at slat edges
    float covered = smoothstep(openAmt + 0.06, openAmt - 0.06, distCenter);
    float slatEdge = exp(-abs(distCenter - openAmt) * 45.0) * step(0.02, openAmt) * step(openAmt, 0.98);
    vec3 col = mix(u_bg, mix(silver, u_accent, 0.45), clamp(slatEdge * 0.75, 0.0, 1.0));
    outColor = vec4(col, clamp(covered * 0.97 + slatEdge * 0.55, 0.0, 1.0));
    return;
  }

  outColor = vec4(0.0);
}`;

export type CoverModeId =
  | "none"
  | "scan-wipe"
  | "cell-wipe"
  | "split-reveal"
  | "matrix-cascade"
  | "iris-aperture"
  | "sine-curtain"
  | "venetian-slats"
  | "diffusion"
  | "ripple"
  | "power-off"
  | "power-on"
  | "warp";

export class TransitionCoverWebGL {
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private diffusion: DiffusionWebGL | null = null;

  init(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
    if (!gl) return false;
    const prog = createProgram(gl, FULLSCREEN_VS, COVER_FS);
    const vao = createQuadVAO(gl);
    if (!prog || !vao) return false;
    this.gl = gl;
    this.prog = prog;
    this.vao = vao;
    this.diffusion = new DiffusionWebGL(gl, vao);
    return true;
  }

  clear(): void {
    const gl = this.gl;
    if (!gl) return;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  seedDiffusion(originNormX: number, originNormY: number, seedKey: number): void {
    this.diffusion?.seed(originNormX, originNormY, seedKey);
  }

  render(
    mode: CoverModeId,
    phase: "cover" | "reveal",
    progress: number,
    originNormX: number,
    originNormY: number,
    seedKey: number,
    bgHex: string,
    accentHex: string
  ): void {
    const gl = this.gl;
    if (!gl || !this.prog || !this.vao) return;

    const w = gl.canvas.width;
    const h = gl.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (mode === "none") return;

    if (mode === "diffusion" && this.diffusion) {
      this.diffusion.draw(w, h, progress, seedKey, bgHex, accentHex, phase);
      return;
    }

    const modeMap: Record<CoverModeId, number> = {
      none: 0,
      "scan-wipe": 1,
      "cell-wipe": 2,
      ripple: 3,
      "power-off": 4,
      "power-on": 5,
      warp: 6,
      "split-reveal": 7,
      "matrix-cascade": 8,
      "iris-aperture": 9,
      "sine-curtain": 10,
      "venetian-slats": 11,
      diffusion: 0,
    };

    const bg = hexToRgbNorm(bgHex);
    const acc = hexToRgbNorm(accentHex);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    gl.uniform1i(gl.getUniformLocation(this.prog, "u_mode"), modeMap[mode]);
    gl.uniform1f(gl.getUniformLocation(this.prog, "u_progress"), progress);
    gl.uniform1i(gl.getUniformLocation(this.prog, "u_phase"), phase === "cover" ? 0 : 1);
    gl.uniform2f(gl.getUniformLocation(this.prog, "u_origin"), originNormX, originNormY);
    gl.uniform2f(gl.getUniformLocation(this.prog, "u_res"), w, h);
    gl.uniform3f(gl.getUniformLocation(this.prog, "u_bg"), bg[0], bg[1], bg[2]);
    gl.uniform3f(gl.getUniformLocation(this.prog, "u_accent"), acc[0], acc[1], acc[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
