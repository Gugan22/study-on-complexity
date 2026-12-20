import { createProgram, createQuadVAO, FULLSCREEN_VS, hexToRgbNorm } from "./webglUtils";

const BG_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_pointer;
uniform vec3 u_bg;
uniform vec3 u_accent;
uniform float u_swell;
uniform float u_curveIndex; // 0=O(1), 1=O(log n), 2=O(n), 3=O(n log n), 4=O(n^2)
out vec4 outColor;

float curveY(float x, float idx) {
  float pad = 0.12;
  if (idx < 0.5) {
    // O(1) constant flat line
    return pad + 0.08;
  } else if (idx < 1.5) {
    // O(log n)
    return pad + 0.18 * log(1.0 + x * 9.0) / log(10.0);
  } else if (idx < 2.5) {
    // O(n)
    return pad + 0.42 * x;
  } else if (idx < 3.5) {
    // O(n log n)
    return pad + 0.58 * x * log(1.0 + x * 5.0) / log(6.0);
  }
  // O(n^2)
  return pad + 0.78 * x * x;
}

float curveDist(vec2 uv, float idx, float aspect) {
  float y = curveY(uv.x, idx);
  float eps = 0.004;
  float dy = (curveY(uv.x + eps, idx) - curveY(uv.x - eps, idx)) / (2.0 * eps);
  // Perpendicular distance approximation for uniform hairline thickness
  return abs(uv.y - y) / sqrt(1.0 + (dy / aspect) * (dy / aspect));
}

void main() {
  vec2 px = v_uv * u_res;
  float aspect = u_res.x / max(1.0, u_res.y);

  // Subtle architectural coordinate micro-dots (72px pitch)
  vec2 gridMod = mod(px, 72.0);
  float microDot = step(length(gridMod - 1.0), 1.05) * 0.032;

  // Faint asymptotic complexity curves across the pure black canvas
  float baseCurves = 0.0;
  float activeCurve = 0.0;
  float activePulse = 0.0;

  float pulseX = fract(u_time * (0.09 + u_curveIndex * 0.025));

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float d = curveDist(v_uv, fi, aspect);
    float line = exp(-d * 420.0);
    float isSelected = 1.0 - smoothstep(0.0, 0.7, abs(fi - u_curveIndex));

    baseCurves += line * 0.038;
    activeCurve += line * isSelected * (0.08 + u_swell * 0.07);

    // Single crisp execution pulse traveling along the active complexity curve
    float dx = abs(v_uv.x - pulseX);
    float trail = exp(-dx * 14.0) * smoothstep(pulseX + 0.02, pulseX - 0.16, v_uv.x);
    activePulse += line * isSelected * (exp(-dx * 48.0) * 0.45 + trail * 0.18);
  }

  // Subtle pointer radial aura
  vec2 ptrUv = vec2(u_pointer.x, 1.0 - u_pointer.y);
  float ptrDist = length((v_uv - ptrUv) * vec2(aspect, 1.0));
  float ptrAura = exp(-ptrDist * 5.2) * 0.035;

  vec3 silver = vec3(0.88, 0.90, 0.94);
  vec3 col = u_bg
    + silver * (microDot + baseCurves + activeCurve + ptrAura)
    + u_accent * activePulse;

  outColor = vec4(col, 1.0);
}`;

export class BackgroundWebGL {
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private curveSmooth = 2.0;

  init(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) return false;
    const prog = createProgram(gl, FULLSCREEN_VS, BG_FS);
    const vao = createQuadVAO(gl);
    if (!prog || !vao) return false;
    this.gl = gl;
    this.prog = prog;
    this.vao = vao;
    return true;
  }

  render(
    timeSec: number,
    bgHex: string,
    accentHex: string,
    swell: number,
    targetCurveIndex: number,
    pointerNormX: number,
    pointerNormY: number
  ): void {
    const gl = this.gl;
    if (!gl || !this.prog || !this.vao) return;

    this.curveSmooth += (targetCurveIndex - this.curveSmooth) * 0.06;

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);

    const bg = hexToRgbNorm(bgHex);
    const acc = hexToRgbNorm(accentHex);

    gl.uniform1f(gl.getUniformLocation(this.prog, "u_time"), timeSec);
    gl.uniform2f(gl.getUniformLocation(this.prog, "u_res"), gl.canvas.width, gl.canvas.height);
    gl.uniform2f(gl.getUniformLocation(this.prog, "u_pointer"), pointerNormX, pointerNormY);
    gl.uniform3f(gl.getUniformLocation(this.prog, "u_bg"), bg[0], bg[1], bg[2]);
    gl.uniform3f(gl.getUniformLocation(this.prog, "u_accent"), acc[0], acc[1], acc[2]);
    gl.uniform1f(gl.getUniformLocation(this.prog, "u_swell"), swell);
    gl.uniform1f(gl.getUniformLocation(this.prog, "u_curveIndex"), this.curveSmooth);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
