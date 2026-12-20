import { createProgram, FULLSCREEN_VS, hexToRgbNorm } from "./webglUtils";

const RD_W = 512;
const RD_H = 288;

const STEP_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_state;
uniform vec2 u_texel;
uniform float u_feed;
uniform float u_kill;
uniform float u_erode;
out vec4 outColor;

void main() {
  vec2 c = texture(u_state, v_uv).rg;
  vec2 n = texture(u_state, v_uv + vec2(0.0, u_texel.y)).rg;
  vec2 s = texture(u_state, v_uv - vec2(0.0, u_texel.y)).rg;
  vec2 e = texture(u_state, v_uv + vec2(u_texel.x, 0.0)).rg;
  vec2 w = texture(u_state, v_uv - vec2(u_texel.x, 0.0)).rg;
  vec2 ne = texture(u_state, v_uv + vec2(u_texel.x, u_texel.y)).rg;
  vec2 nw = texture(u_state, v_uv + vec2(-u_texel.x, u_texel.y)).rg;
  vec2 se = texture(u_state, v_uv + vec2(u_texel.x, -u_texel.y)).rg;
  vec2 sw = texture(u_state, v_uv + vec2(-u_texel.x, -u_texel.y)).rg;

  vec2 lap = (n + s + e + w) * 0.2 + (ne + nw + se + sw) * 0.05 - c;
  float a = c.r;
  float b = c.g;
  float abb = a * b * b;
  float na = a + (1.0 * lap.r - abb + u_feed * (1.0 - a));
  float nb = b + (0.5 * lap.g + abb - (u_kill + u_feed) * b);
  nb *= u_erode;
  outColor = vec4(clamp(na, 0.0, 1.0), clamp(nb, 0.0, 1.0), 0.0, 1.0);
}`;

const RENDER_RD_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_state;
uniform vec2 u_texel;
uniform vec3 u_bg;
uniform vec3 u_accent;
uniform float u_threshold;
uniform float u_coverAmount;
out vec4 outColor;

void main() {
  float b = texture(u_state, v_uv).g;
  float bx = texture(u_state, v_uv + vec2(u_texel.x, 0.0)).g - texture(u_state, v_uv - vec2(u_texel.x, 0.0)).g;
  float by = texture(u_state, v_uv + vec2(0.0, u_texel.y)).g - texture(u_state, v_uv - vec2(0.0, u_texel.y)).g;
  float grad = length(vec2(bx, by)) * 10.0;

  float mask = smoothstep(u_threshold - 0.06, u_threshold + 0.06, b + u_coverAmount * 0.45);
  float edge = clamp(grad, 0.0, 1.0) * smoothstep(0.04, 0.22, b) * (1.0 - smoothstep(0.45, 0.85, b));
  vec3 silverRim = mix(vec3(0.88, 0.9, 0.94), u_accent, 0.28);
  vec3 col = mix(u_bg, silverRim, clamp(edge * 0.65, 0.0, 0.72));
  float alpha = clamp(mask + edge * 0.55, 0.0, 1.0);
  outColor = vec4(col, alpha);
}`;

const NOISE_DISSOLVE_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform float u_progress;
uniform float u_seed;
uniform vec3 u_bg;
uniform vec3 u_accent;
out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  float n = fbm(v_uv * vec2(10.0, 6.0) + vec2(u_seed, u_seed * 0.37));
  float cover = smoothstep(u_progress - 0.08, u_progress + 0.02, n);
  float mask = 1.0 - cover;
  float edge = smoothstep(0.08, 0.0, abs(n - u_progress));
  vec3 col = mix(u_bg, u_accent, edge);
  float alpha = clamp(mask + edge * 0.9, 0.0, 1.0);
  outColor = vec4(col, alpha);
}`;

export class DiffusionWebGL {
  private gl: WebGL2RenderingContext;
  private vao: WebGLVertexArrayObject | null;
  private stepProg: WebGLProgram | null = null;
  private renderProg: WebGLProgram | null = null;
  private fallbackProg: WebGLProgram | null = null;
  private tex: [WebGLTexture | null, WebGLTexture | null] = [null, null];
  private fbo: [WebGLFramebuffer | null, WebGLFramebuffer | null] = [null, null];
  private ping = 0;
  private useGrayScott = false;

  constructor(gl: WebGL2RenderingContext, vao: WebGLVertexArrayObject | null) {
    this.gl = gl;
    this.vao = vao;
    this.init();
  }

  private init(): void {
    const gl = this.gl;
    this.fallbackProg = createProgram(gl, FULLSCREEN_VS, NOISE_DISSOLVE_FS);
    const extFloat = gl.getExtension("EXT_color_buffer_float");
    if (!extFloat) {
      this.useGrayScott = false;
      return;
    }

    const stepProg = createProgram(gl, FULLSCREEN_VS, STEP_FS);
    const renderProg = createProgram(gl, FULLSCREEN_VS, RENDER_RD_FS);
    if (!stepProg || !renderProg) return;

    const tex0 = gl.createTexture();
    const tex1 = gl.createTexture();
    const fbo0 = gl.createFramebuffer();
    const fbo1 = gl.createFramebuffer();
    if (!tex0 || !tex1 || !fbo0 || !fbo1) return;

    for (const [tex, fbo] of [
      [tex0, fbo0],
      [tex1, fbo1],
    ] as const) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, RD_W, RD_H, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this.useGrayScott = false;
        return;
      }
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.stepProg = stepProg;
    this.renderProg = renderProg;
    this.tex = [tex0, tex1];
    this.fbo = [fbo0, fbo1];
    this.useGrayScott = true;
  }

  seed(originNormX: number, originNormY: number, seedKey: number): void {
    if (!this.useGrayScott) return;
    const gl = this.gl;
    // Build Float32Array -> convert or upload via RGBA32F? Wait: HALF_FLOAT needs Uint16Array or upload via shader.
    // Easiest & cleanest: upload via RGBA32F if supported, OR use RGBA32F texture, OR seed with float16 helper!
    // Wait: let's upload RGBA16F? In WebGL2, gl.texSubImage2D with HALF_FLOAT requires Uint16Array!
    // Instead, let's clear and draw a tiny seed pass, OR pack float16 cleanly (10 lines)!
    const data = new Uint16Array(RD_W * RD_H * 4);
    const ONE_F16 = 0x3c00;
    const ZERO_F16 = 0x0000;
    const HALF_F16 = 0x3800;

    for (let i = 0; i < RD_W * RD_H; i++) {
      data[i * 4] = ONE_F16;
      data[i * 4 + 1] = ZERO_F16;
      data[i * 4 + 2] = ZERO_F16;
      data[i * 4 + 3] = ONE_F16;
    }

    const seedDot = (cx: number, cy: number, radius: number) => {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const x = (cx + dx + RD_W) % RD_W;
          const y = (cy + dy + RD_H) % RD_H;
          const idx = (y * RD_W + x) * 4;
          data[idx] = HALF_F16;
          data[idx + 1] = ONE_F16;
        }
      }
    };

    // Seed at key/pointer origin + 30 deterministic spots
    seedDot(Math.floor(originNormX * RD_W), Math.floor((1 - originNormY) * RD_H), 8);
    let s = (seedKey * 2654435761) >>> 0;
    for (let k = 0; k < 30; k++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const sx = s % RD_W;
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const sy = s % RD_H;
      seedDot(sx, sy, 5 + (k % 5));
    }

    gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RD_W, RD_H, gl.RGBA, gl.HALF_FLOAT, data);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[1]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RD_W, RD_H, gl.RGBA, gl.HALF_FLOAT, data);
    this.ping = 0;
  }

  step(stepsCount: number, erode: number): void {
    if (!this.useGrayScott || !this.stepProg || !this.vao) return;
    const gl = this.gl;
    gl.viewport(0, 0, RD_W, RD_H);
    gl.disable(gl.BLEND);
    gl.useProgram(this.stepProg);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(gl.getUniformLocation(this.stepProg, "u_texel"), 1 / RD_W, 1 / RD_H);
    gl.uniform1f(gl.getUniformLocation(this.stepProg, "u_feed"), 0.055);
    gl.uniform1f(gl.getUniformLocation(this.stepProg, "u_kill"), 0.062);
    gl.uniform1f(gl.getUniformLocation(this.stepProg, "u_erode"), erode);

    for (let s = 0; s < stepsCount; s++) {
      const src = this.ping;
      const dst = 1 - this.ping;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[dst]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[src]);
      gl.uniform1i(gl.getUniformLocation(this.stepProg, "u_state"), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      this.ping = dst;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  draw(
    width: number,
    height: number,
    progress: number,
    seedKey: number,
    bgHex: string,
    accentHex: string,
    phase: "cover" | "reveal"
  ): void {
    const gl = this.gl;
    if (!this.vao) return;
    const bg = hexToRgbNorm(bgHex);
    const acc = hexToRgbNorm(accentHex);

    gl.viewport(0, 0, width, height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    if (this.useGrayScott && this.renderProg) {
      if (phase === "cover") {
        this.step(6, 1.0);
      } else {
        this.step(4, 0.965);
      }
      gl.viewport(0, 0, width, height);
      gl.enable(gl.BLEND);
      gl.useProgram(this.renderProg);
      gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[this.ping]);
      gl.uniform1i(gl.getUniformLocation(this.renderProg, "u_state"), 0);
      gl.uniform2f(gl.getUniformLocation(this.renderProg, "u_texel"), 1 / RD_W, 1 / RD_H);
      gl.uniform3f(gl.getUniformLocation(this.renderProg, "u_bg"), bg[0], bg[1], bg[2]);
      gl.uniform3f(gl.getUniformLocation(this.renderProg, "u_accent"), acc[0], acc[1], acc[2]);
      gl.uniform1f(gl.getUniformLocation(this.renderProg, "u_threshold"), 0.24);
      const coverAmount = phase === "cover" ? Math.min(1, progress * 1.45) : Math.max(0, 1 - progress * 1.1);
      gl.uniform1f(gl.getUniformLocation(this.renderProg, "u_coverAmount"), coverAmount);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return;
    }

    // Fallback noiseDissolve
    if (!this.fallbackProg) return;
    gl.useProgram(this.fallbackProg);
    gl.bindVertexArray(this.vao);
    const p = phase === "cover" ? progress * 1.05 : 1.05 - progress * 1.05;
    gl.uniform1f(gl.getUniformLocation(this.fallbackProg, "u_progress"), p);
    gl.uniform1f(gl.getUniformLocation(this.fallbackProg, "u_seed"), (seedKey % 100) * 0.73);
    gl.uniform3f(gl.getUniformLocation(this.fallbackProg, "u_bg"), bg[0], bg[1], bg[2]);
    gl.uniform3f(gl.getUniformLocation(this.fallbackProg, "u_accent"), acc[0], acc[1], acc[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
