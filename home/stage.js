// Full-viewport interactive WebGL2 backdrop stage (with Canvas 2D fallback).
// Obsidian base + subtle grain + receding perspective grid + champagne-gold dust motes
// reactive to scroll velocity, pointer position, and the active project's accent tint.

const VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;      // -1..1
uniform float uScroll;    // normalized scroll pixels
uniform float uVel;       // smoothed scroll velocity
uniform vec3 uAccent;     // active project RGB (0..1)
uniform float uReduced;   // 1 if prefers-reduced-motion
uniform float uWarp;      // 0..1 surge pulse when clicking Explore / jumping
uniform float uBurst;     // 0..1 expanding radial shockwave ring

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
  vec2 uv = (vUv - 0.5) * aspect;
  float t = uTime * (1.0 - uReduced);

  // Obsidian base (#0C0C0E)
  vec3 col = vec3(0.047, 0.047, 0.055);
  vec3 gold = vec3(0.886, 0.745, 0.455);

  // Soft studio accent wash shifting with active chapter
  vec2 washPos = vec2(sin(t * 0.17) * 0.18, cos(t * 0.13) * 0.12) + uMouse * 0.08;
  float wash = exp(-dot(uv - washPos, uv - washPos) * 1.85);
  col += uAccent * wash * 0.13;

  // Warm cursor-following rim spotlight
  vec2 mUv = uMouse * 0.5 * aspect;
  float spot = exp(-dot(uv - mUv, uv - mUv) * 4.2);
  col += mix(gold, uAccent, 0.35) * spot * 0.095;

  // Subtle Bruno-inspired receding perspective horizon grid in lower half
  float horizon = -0.14 - uMouse.y * 0.035;
  if (uv.y < horizon) {
    float depth = 1.0 / max(horizon - uv.y, 0.015);
    vec2 g = vec2((uv.x - uMouse.x * 0.09) * depth * 0.62, depth * 0.42 + uScroll * 0.0028 + t * 0.18);
    vec2 f = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(0.002));
    float line = 1.0 - min(min(f.x, f.y), 1.0);
    float fade = smoothstep(14.0, 1.2, depth) * smoothstep(horizon, horizon - 0.12, uv.y);
    float boost = 0.09 + clamp(abs(uVel) * 0.022, 0.0, 0.09) + uWarp * 0.24;
    col += mix(gold, uAccent, 0.4) * line * fade * boost;
  }

  // Radial speed-warp streaks + expanding champagne-gold shockwave ring on Explore click
  if (uWarp > 0.01 && uReduced < 0.5) {
    float r = length(uv);
    float ang = atan(uv.y, uv.x);
    float rayId = floor(ang * 22.0);
    float rayRnd = hash(vec2(rayId, 7.13));
    float ray = smoothstep(0.92, 1.0, abs(fract(ang * 22.0 / 6.28318 * 6.28318) - 0.5) * 2.0);
    float radial = smoothstep(0.12, 0.95, r) * (0.4 + 0.6 * rayRnd);
    col += mix(gold, uAccent, 0.3) * ray * radial * uWarp * 0.16;
  }
  if (uBurst > 0.005 && uBurst < 0.995 && uReduced < 0.5) {
    float r = length(uv);
    float ringR = uBurst * 1.45;
    float ring = exp(-pow((r - ringR) * 18.0, 2.0)) * (1.0 - uBurst);
    col += mix(vec3(0.97, 0.91, 0.75), uAccent, 0.35) * ring * 0.38;
  }

  // Soft drifting champagne-gold bokeh motes (2 parallax layers)
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer + 1);
    vec2 p = uv * (4.2 * fl) + vec2(t * (0.04 * fl), -uScroll * 0.0005 * fl - t * (0.025 * fl));
    p -= uMouse * (0.14 * fl);
    vec2 id = floor(p);
    vec2 gv = fract(p) - 0.5;
    float rnd = hash(id + fl * 31.7);
    if (rnd > 0.68) {
      vec2 jitter = (vec2(hash(id + 9.2), hash(id + 17.4)) - 0.5) * 0.58;
      float d = length(gv - jitter);
      float size = mix(0.018, 0.052, fract(rnd * 13.7));
      float glow = smoothstep(size, 0.0, d);
      float twinkle = 0.55 + 0.45 * sin(t * (1.8 + rnd * 3.0) + rnd * 25.0);
      vec3 moteCol = mix(gold, uAccent, fract(rnd * 5.3) * 0.45);
      col += moteCol * glow * glow * twinkle * (0.42 / fl);
    }
  }

  // Edge vignette + micro film grain
  float vig = smoothstep(1.35, 0.3, length(uv));
  col *= mix(0.58, 1.0, vig);
  col += (hash(gl_FragCoord.xy + fract(t) * 100.0) - 0.5) * 0.016;

  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function createStage(canvas, reducedMotion = false) {
  let targetAccent = [0.886, 0.745, 0.455];
  let accent = [...targetAccent];
  let targetMx = 0;
  let targetMy = 0;
  let mx = 0;
  let my = 0;
  let scrollY = window.scrollY || 0;
  let vel = 0;
  let warp = 0;
  let burst = 1;
  let rafId = 0;
  let start = performance.now();

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'default' });
  let prog = null;
  let uniforms = null;

  if (gl) {
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (vs && fs) {
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        prog = null;
      }
    }
  }

  // Fallback Canvas 2D renderer
  const ctx2d = !prog ? canvas.getContext('2d') : null;
  const motes = ctx2d
    ? Array.from({ length: 48 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        s: 0.008 + Math.random() * 0.018,
        p: Math.random() * Math.PI * 2,
      }))
    : [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (gl && prog) gl.viewport(0, 0, w, h);
  }

  if (gl && prog) {
    gl.useProgram(prog);
    uniforms = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      mouse: gl.getUniformLocation(prog, 'uMouse'),
      scroll: gl.getUniformLocation(prog, 'uScroll'),
      vel: gl.getUniformLocation(prog, 'uVel'),
      accent: gl.getUniformLocation(prog, 'uAccent'),
      reduced: gl.getUniformLocation(prog, 'uReduced'),
      warp: gl.getUniformLocation(prog, 'uWarp'),
      burst: gl.getUniformLocation(prog, 'uBurst'),
    };
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = (now - start) / 1000;

    mx += (targetMx - mx) * 0.06;
    my += (targetMy - my) * 0.06;
    const sy = window.scrollY || 0;
    vel += (sy - scrollY - vel) * 0.14;
    scrollY = sy;

    for (let i = 0; i < 3; i++) accent[i] += (targetAccent[i] - accent[i]) * 0.045;
    warp *= 0.92;
    if (burst < 1) burst = Math.min(1, burst + 0.026);

    if (gl && prog && uniforms) {
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, t);
      gl.uniform2f(uniforms.mouse, mx, -my);
      gl.uniform1f(uniforms.scroll, scrollY + warp * 900);
      gl.uniform1f(uniforms.vel, vel);
      gl.uniform3f(uniforms.accent, accent[0], accent[1], accent[2]);
      gl.uniform1f(uniforms.reduced, reducedMotion ? 1 : 0);
      gl.uniform1f(uniforms.warp, warp);
      gl.uniform1f(uniforms.burst, burst);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx2d) {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.fillStyle = '#0C0C0E';
      ctx2d.fillRect(0, 0, w, h);
      const grad = ctx2d.createRadialGradient(w * (0.5 + mx * 0.1), h * (0.45 + my * 0.1), 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      grad.addColorStop(0, `rgba(${Math.round(accent[0] * 255)}, ${Math.round(accent[1] * 255)}, ${Math.round(accent[2] * 255)}, 0.18)`);
      grad.addColorStop(1, 'rgba(12,12,14,0)');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);
      if (!reducedMotion) {
        for (const m of motes) {
          const y = ((m.y - t * m.s - scrollY * 0.0001) % 1 + 1) % 1;
          const a = 0.25 + 0.35 * Math.sin(t * 2 + m.p);
          ctx2d.fillStyle = `rgba(226,190,116,${a.toFixed(2)})`;
          ctx2d.beginPath();
          ctx2d.arc(m.x * w, y * h, m.r, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }
    }
  }

  window.addEventListener('resize', resize);
  resize();
  rafId = requestAnimationFrame(frame);

  return {
    setPointer(nx, ny) {
      targetMx = nx;
      targetMy = ny;
    },
    setAccent(rgb) {
      if (Array.isArray(rgb) && rgb.length === 3) targetAccent = rgb;
    },
    triggerWarp(strength = 1) {
      if (reducedMotion) return;
      warp = Math.max(warp, Math.min(1.2, strength));
      burst = 0;
    },
    destroy() {
      cancelAnimationFrame(rafId);
    },
  };
}
