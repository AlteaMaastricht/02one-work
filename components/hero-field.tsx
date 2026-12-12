"use client";

import { useEffect, useRef } from "react";

/* Front-page background: slow satin folds of warm light on paper, drawn by one fragment shader.
   Rendered at a fraction of the screen size (the image is soft, so this costs nothing visible),
   paused when the hero is off screen or the tab is hidden, and drawn once for reduced motion. */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
vec3 permute(vec3 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm(vec2 p){ return 0.66 * snoise(p) + 0.34 * snoise(p * 2.01 + 7.3); }
/* A folded sheet: broad ribbons bent by a slowly drifting field. */
float sheet(vec2 p, float t){
  vec2 q = vec2(fbm(p * 0.5 + vec2(t * 0.030, 0.0)), fbm(p * 0.5 + vec2(5.2, 1.3) - vec2(0.0, t * 0.024)));
  float w = dot(p, vec2(0.86, 0.5)) + 1.5 * q.x + 0.55 * q.y;
  return sin(w * 2.9 + t * 0.10);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float s = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / s * 1.25;
  float t = uTime;
  float e = 1.5 / s;
  float h  = sheet(p, t);
  float gx = (sheet(p + vec2(e, 0.0), t) - sheet(p - vec2(e, 0.0), t)) / (2.0 * e);
  float gy = (sheet(p + vec2(0.0, e), t) - sheet(p - vec2(0.0, e), t)) / (2.0 * e);
  vec2 L = normalize(vec2(-0.55, 0.83));
  float slope = dot(vec2(gx, gy), L) / 9.0;          /* light from upper left */
  float shade = clamp(0.5 + slope * 0.5, 0.0, 1.0);
  shade = smoothstep(0.0, 1.0, shade);
  float crest = pow(clamp(slope, 0.0, 1.0), 3.0);     /* a satin highlight on the lit flanks */

  vec3 paper  = vec3(0.961, 0.957, 0.941);
  vec3 shadow = vec3(0.770, 0.748, 0.705);
  vec3 lit    = vec3(0.996, 0.994, 0.988);
  vec3 col = mix(shadow, lit, shade);
  col += crest * vec3(0.05, 0.035, 0.015);

  /* Warm light enters from the upper right. */
  vec2 aspect = uRes / s;
  vec2 d = (uv - vec2(0.70, 0.74)) * aspect;
  float glow = exp(-dot(d, d) * 2.6);
  col *= mix(vec3(1.0), vec3(1.0, 0.93, 0.83), glow * 0.8);

  /* Strongest towards the upper right; calm where the words sit. */
  float focus = 1.0 - smoothstep(0.15, 1.1, length(d * vec2(0.75, 1.0)));
  col = mix(paper, col, focus);
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}`;

export default function HeroField({ reduced }: { reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedRef = useRef(reduced);
  const syncRef = useRef<() => void>(() => {});

  /* The preference can arrive after mount: start or stop the loop, never rebuild the context. */
  useEffect(() => { reducedRef.current = reduced; syncRef.current(); }, [reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) { canvas.dataset.fallback = ""; return; }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.dataset.fallback = ""; return; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");

    const SCALE = 0.55;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(2, Math.round(r.width * SCALE));
      const h = Math.max(2, Math.round(r.height * SCALE));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };

    const T0 = 14; /* start mid-motion, so the first frame is already composed */
    const draw = (t: number) => { gl.uniform1f(uTime, T0 + t); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    let raf = 0, visible = true, last = performance.now(), clock = 0;
    const loop = (now: number) => {
      clock += Math.min(0.05, (now - last) / 1000); last = now;
      draw(clock);
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && !reducedRef.current && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    resize(); draw(0); canvas.dataset.ready = "";
    const ro = new ResizeObserver(() => { resize(); if (!raf) draw(clock); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    syncRef.current = () => { if (reducedRef.current) stop(); else start(); };
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop(); ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      syncRef.current = () => {};
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-field" aria-hidden="true" />;
}
