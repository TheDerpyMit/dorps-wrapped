/**
 * Minimal Cursor-Reactive WebGL Background Shader for the Countdown Gate
 * ---------------------------------------------------------------------
 * Renders a soft, light pearlescent domain-warped silk gradient that drifts
 * gently and ripples smoothly toward the user's cursor while preserving crisp
 * contrast for the thin dark countdown numerals and Discord-blue button.
 */

const VERT_SRC = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  uniform vec2 u_res;
  uniform vec2 u_mouse;
  uniform float u_time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float aspect = u_res.x / max(u_res.y, 1.0);

    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

    // Clear fluid swirl & magnetic ripple chasing the cursor
    float dist = length(p - m);
    float cursorPull = exp(-dist * dist * 3.8);
    float ripple = sin(dist * 18.0 - u_time * 3.2) * exp(-dist * 3.2) * 0.045;
    vec2 warpDir = (p - m) / (dist + 0.22);
    vec2 warpedP = p - warpDir * (cursorPull * 0.24 - ripple);

    float t = u_time * 0.28;

    // Flowing domain-warped fBM silk waves
    vec2 q = vec2(
      fbm(warpedP * 1.55 + vec2(t, -t * 0.65)),
      fbm(warpedP * 1.55 + vec2(-t * 0.72, t * 0.85) + 4.3)
    );
    vec2 r = vec2(
      fbm(warpedP * 1.9 + q * 1.7 + vec2(1.7, 9.2) + t * 0.35),
      fbm(warpedP * 1.9 + q * 1.7 + vec2(8.3, 2.8) - t * 0.28)
    );
    float f = fbm(warpedP * 1.65 + r * 1.6);

    // Crisp airy light palette with rich visible color flow
    vec3 base       = vec3(0.915, 0.920, 0.945); // airy cool pearl
    vec3 periwinkle = vec3(0.680, 0.735, 0.960); // visible Discord-ish blue wave
    vec3 mintWave   = vec3(0.665, 0.855, 0.810); // soft seafoam/cutting-mat hint
    vec3 warmCream  = vec3(0.985, 0.935, 0.880); // warm ivory sunlight crest
    vec3 cursorIris = vec3(0.490, 0.545, 0.965); // vivid indigo-blue cursor aura

    vec3 col = mix(base, periwinkle, smoothstep(0.18, 0.72, f) * 0.72);
    col = mix(col, mintWave, smoothstep(0.28, 0.82, q.x) * 0.52);
    col = mix(col, warmCream, smoothstep(0.48, 0.92, r.y) * 0.62);

    // Soft glowing topographic silk ridge highlights
    float ridge = pow(1.0 - abs(sin((f * 6.5 + q.y * 2.2) * 3.14159)), 8.0);
    col += vec3(0.065, 0.070, 0.095) * ridge;

    // Prominent soft cursor-following iris bloom
    col = mix(col, cursorIris, cursorPull * 0.42);
    col += vec3(0.04, 0.045, 0.08) * exp(-dist * dist * 16.0);

    // Subtle soft vignette so center digits stay razor-sharp
    float vig = 1.0 - smoothstep(0.55, 1.38, length(p));
    col *= 0.92 + 0.08 * vig;

    // Ultra-fine film grain to eliminate gradient banding
    float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.018;
    col += grain;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function initGateShader(canvasEl) {
  if (!canvasEl) return null;
  const gl = canvasEl.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_res");
  const uMouse = gl.getUniformLocation(prog, "u_mouse");
  const uTime = gl.getUniformLocation(prog, "u_time");

  let rafId = null;
  let running = true;
  const mouseTarget = { x: 0.5, y: 0.5 };
  const mouseSmooth = { x: 0.5, y: 0.5 };
  const startTime = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvasEl.width !== w || canvasEl.height !== h) {
      canvasEl.width = w;
      canvasEl.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function onPointerMove(e) {
    mouseTarget.x = e.clientX / Math.max(window.innerWidth, 1);
    mouseTarget.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
  }

  function onPointerLeave() {
    mouseTarget.x = 0.5;
    mouseTarget.y = 0.5;
  }

  function render() {
    if (!running) return;
    resize();
    mouseSmooth.x += (mouseTarget.x - mouseSmooth.x) * 0.06;
    mouseSmooth.y += (mouseTarget.y - mouseSmooth.y) * 0.06;

    const elapsed = (performance.now() - startTime) * 0.001;
    gl.uniform2f(uRes, canvasEl.width, canvasEl.height);
    gl.uniform2f(uMouse, mouseSmooth.x, mouseSmooth.y);
    gl.uniform1f(uTime, elapsed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    rafId = window.requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave, { passive: true });
  resize();
  render();

  return {
    destroy() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
