"use client";

import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------------------------------------
   02/ONE — the principle as a faceted mesh drawn on paper.
   One set of 240 triangles is every form:
     01 ZERO         a faceted ring shell, stippled facets, an amber core and orbiting amber dust
     02 DECONSTRUCT  the shell breaks into tumbling shards and loose segments
     03 CONNECT      the shards lock into a triangulated network with glowing amber nodes
     04 ONE          they rebuild as a faceted "1", wrapped in amber ribbons
   Every triangle travels on its own beat and tumbles in flight, so the transitions read as
   one object coming apart and reassembling.
------------------------------------------------------------------------------------------------- */

type V3 = [number, number, number];
type Tri = [V3, V3, V3];
const T = 240;
const AMB = 1600;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function prng(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x: number, y: number, z: number) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const jitter = (p: V3, k: number): V3 => [p[0] + (hash(p[0], p[1], p[2]) - 0.5) * k, p[1] + (hash(p[1], p[2], p[0]) - 0.5) * k, p[2] + (hash(p[2], p[0], p[1]) - 0.5) * k];
const key = (p: V3) => `${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2].toFixed(3)}`;
const centroid = (t: Tri): V3 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3];

type Form = { tris: Tri[]; edge: number[]; face: number[]; dot: number[]; hot: number[] };
const emptyForm = (): Form => ({ tris: [], edge: [], face: [], dot: [], hot: [] });

/* Show a dot only the first time a vertex appears, so shared corners are not drawn six times over. */
function dedupeDots(f: Form, alpha: number, hot = 0) {
  const seen = new Set<string>();
  f.tris.forEach((t, i) => t.forEach((p, c) => {
    const k = key(p), vis = f.edge[i * 3 + c] > 0 || f.edge[i * 3 + ((c + 2) % 3)] > 0;
    f.dot[i * 3 + c] = vis && !seen.has(k) ? alpha : 0; f.hot[i * 3 + c] = hot;
    if (vis) seen.add(k);
  }));
}

/* 01 — faceted ring: an elliptical torus, 20 × 6 quads, vertices nudged for a cut-stone look. */
function buildZero(): Form {
  const f = emptyForm(), U = 20, V = 6, a = 1.28, b = 1.86, r = 0.4;
  const vert = (i: number, j: number): V3 => {
    const u = (i / U) * Math.PI * 2, v = ((j + (i % 2) * 0.5) / V) * Math.PI * 2;
    const cx = Math.cos(u) * a, cy = Math.sin(u) * b;
    const nx = Math.cos(u) * b, ny = Math.sin(u) * a, nl = Math.hypot(nx, ny);
    return jitter([cx + (nx / nl) * r * Math.cos(v), cy + (ny / nl) * r * Math.cos(v), r * Math.sin(v) * 0.9], 0.07);
  };
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const p00 = vert(i, j), p10 = vert((i + 1) % U, j), p11 = vert((i + 1) % U, (j + 1) % V), p01 = vert(i, (j + 1) % V);
    f.tris.push([p00, p10, p11], [p00, p11, p01]);
  }
  f.tris.forEach(() => { f.edge.push(0.8, 0.8, 0.8); f.face.push(0.75); });
  dedupeDots(f, 0.9);
  return f;
}

/* 04 — the numeral as three subdivided prisms: stem, base and flag. */
function prism(a0: V3[], a1: V3[], S: number, out: Tri[]) {
  const ring = (k: number) => a0.map((p, e) => jitter([p[0] + (a1[e][0] - p[0]) * k / S, p[1] + (a1[e][1] - p[1]) * k / S, p[2] + (a1[e][2] - p[2]) * k / S], 0.09));
  for (let k = 0; k < S; k++) {
    const A = ring(k), B = ring(k + 1);
    for (let e = 0; e < 4; e++) { const n = (e + 1) % 4; out.push([A[e], A[n], B[n]], [A[e], B[n], B[e]]); }
  }
  const s0 = ring(0), s1 = ring(S);
  out.push([s0[0], s0[2], s0[1]], [s0[0], s0[3], s0[2]], [s1[0], s1[1], s1[2]], [s1[0], s1[2], s1[3]]);
}
function buildOne(): Form {
  const f = emptyForm(), d = 0.3;
  const q = (x0: number, y0: number, x1: number, y1: number): V3[] => [[x0, y0, -d], [x1, y1, -d], [x1, y1, d], [x0, y0, d]];
  prism(q(-0.27, -1.56, 0.27, -1.56), q(-0.27, 1.96, 0.27, 1.96), 6, f.tris);
  prism([[-0.88, -1.96, -d], [-0.88, -1.56, -d], [-0.88, -1.56, d], [-0.88, -1.96, d]], [[0.88, -1.96, -d], [0.88, -1.56, -d], [0.88, -1.56, d], [0.88, -1.96, d]], 3, f.tris);
  prism([[-0.94, 0.84, -d], [-0.94, 1.3, -d], [-0.94, 1.3, d], [-0.94, 0.84, d]], [[-0.27, 1.38, -d], [-0.12, 1.96, -d], [-0.12, 1.96, d], [-0.27, 1.38, d]], 2, f.tris);
  const real = f.tris.length;
  while (f.tris.length < T) f.tris.push(f.tris[f.tris.length % real]);
  f.tris.forEach((_, i) => { const v = i < real ? 0.8 : 0; f.edge.push(v, v, v); f.face.push(i < real ? 0.7 : 0); });
  dedupeDots(f, 0.9);
  return f;
}

/* 03 — a triangulated hexagonal network; spare triangles stack onto it unseen or float as shards. */
function buildNet(): { form: Form; nodes: V3[] } {
  const rnd = prng(88), f = emptyForm(), n = 3, s = 0.64;
  const pos = (qq: number, rr: number): V3 => { const x = (qq + rr / 2) * s, y = rr * s * 0.866; return jitter([x, y, Math.sin(x * 1.4) * Math.cos(y * 1.1) * 0.35], 0.06); };
  const inside = (qq: number, rr: number) => Math.abs(qq) <= n && Math.abs(rr) <= n && Math.abs(qq + rr) <= n;
  const lattice: Tri[] = [], nodes: V3[] = [];
  for (let qq = -n; qq <= n; qq++) for (let rr = -n; rr <= n; rr++) {
    if (!inside(qq, rr)) continue;
    nodes.push(pos(qq, rr));
    if (inside(qq + 1, rr) && inside(qq, rr + 1)) lattice.push([pos(qq, rr), pos(qq + 1, rr), pos(qq, rr + 1)]);
    if (inside(qq + 1, rr) && inside(qq + 1, rr + 1) && inside(qq, rr + 1)) lattice.push([pos(qq + 1, rr), pos(qq + 1, rr + 1), pos(qq, rr + 1)]);
  }
  const FLOAT = 14;
  for (let i = 0; i < T; i++) {
    if (i < lattice.length) { f.tris.push(lattice[i]); f.edge.push(0.72, 0.72, 0.72); f.face.push(0); }
    else if (i < lattice.length + FLOAT) {
      const ang = rnd() * Math.PI * 2, rad = 2.25 + rnd() * 0.5, c: V3 = [Math.cos(ang) * rad * 1.05, Math.sin(ang) * rad * 0.82, (rnd() - 0.5) * 0.8];
      const sz = 0.13 + rnd() * 0.1, rot = rnd() * Math.PI * 2;
      const t: Tri = [0, 1, 2].map((k) => { const a = rot + (k * Math.PI * 2) / 3; return [c[0] + Math.cos(a) * sz, c[1] + Math.sin(a) * sz * 1.3, c[2]] as V3; }) as Tri;
      f.tris.push(t); f.edge.push(0.7, 0.7, 0.7); f.face.push(0.55);
    } else { f.tris.push(lattice[i % lattice.length]); f.edge.push(0, 0, 0); f.face.push(0); }
  }
  dedupeDots(f, 0.85, 1);
  for (let i = lattice.length; i < lattice.length + FLOAT; i++) for (let c = 0; c < 3; c++) { f.dot[i * 3 + c] = 0; f.hot[i * 3 + c] = 0; }
  return { form: f, nodes };
}

/* 02 — every facet of the ring flies outward and turns; some keep their face, some only one edge. */
function buildShards(zero: Form): Form {
  const rnd = prng(5), f = emptyForm();
  zero.tris.forEach((t) => {
    const c = centroid(t), push = 1.12 + rnd() * 0.55;
    const nc: V3 = [c[0] * push + (rnd() - 0.5) * 0.7, c[1] * push * 0.92 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 1.8];
    const ax = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), q = new THREE.Quaternion().setFromAxisAngle(ax, rnd() * Math.PI * 2);
    const sc = 0.9 + rnd() * 0.6;
    f.tris.push(t.map((p) => { const v = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2]).multiplyScalar(sc).applyQuaternion(q); return [nc[0] + v.x, nc[1] + v.y, nc[2] + v.z] as V3; }) as Tri);
    const kind = rnd();
    if (kind < 0.32) { f.edge.push(0.85, 0.85, 0.85); f.face.push(0.75); f.dot.push(0, 0, 0); }
    else if (kind < 0.58) { f.edge.push(0.9, 0, 0); f.face.push(0); f.dot.push(0.9, 0.9, 0); }
    else { f.edge.push(0, 0, 0); f.face.push(0); f.dot.push(0, 0, 0); }
    f.hot.push(0, 0, 0);
  });
  return f;
}

function buildField() {
  const rnd = prng(2026);
  const zero = buildZero(), shards = buildShards(zero), { form: net, nodes } = buildNet(), one = buildOne();
  const forms = [zero, shards, net, one];
  const toArr = (fn: (f: Form) => number[]) => forms.map((f) => Float32Array.from(fn(f)));
  const pos = forms.map((f) => { const a = new Float32Array(T * 9); f.tris.forEach((t, i) => t.forEach((p, c) => a.set(p, i * 9 + c * 3))); return a; });
  /* when each triangle leaves: ring order, then left to right, then top down into the numeral */
  const delays = [0, 1, 2].map((k) => {
    const next = forms[k + 1], vals = next.tris.map((t) => { const c = centroid(t); return k === 0 ? Math.atan2(c[1], c[0]) : k === 1 ? c[0] : -c[1]; });
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return Float32Array.from(vals.map((v) => 0.7 * (v - lo) / (hi - lo || 1) + 0.3 * rnd()));
  });
  const swirl = Array.from({ length: T }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() * 0.8 + 0.2).normalize());
  const axis = Array.from({ length: T }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());

  /* amber dust: per particle, a ribbon index, phase and a little scatter */
  const amb = Array.from({ length: AMB }, () => ({ k: Math.floor(rnd() * 3), u: rnd(), a: rnd(), b: rnd(), c: rnd(), node: Math.floor(rnd() * nodes.length), d: rnd() }));
  return { pos, edge: toArr((f) => f.edge), face: toArr((f) => f.face), dot: toArr((f) => f.dot), hot: toArr((f) => f.hot), delays, swirl, axis, amb, nodes };
}
const FIELD = buildField();
const EXTENTS: [number, number][] = [[4.4, 4.7], [5.2, 5.2], [4.9, 4.4], [2.9, 4.9]];

type ParticleSample = { position: V3; alpha: number; size: number };
const sample = (): ParticleSample => ({ position: [0, 0, 0], alpha: 0, size: 0 });
const signed = (x: number) => (x - 0.5) * 2;

/* Reuse the two endpoints for every particle in a frame. */
function amberAt(f: number, p: (typeof FIELD.amb)[number], time: number, result: ParticleSample) {
  const out = result.position;
  if (f === 0) {
    if (p.d < 0.38) {
      const r = Math.pow(p.a, 1.6) * 0.42,
        th = p.b * Math.PI * 2,
        ph = Math.acos(signed(p.c));
      out[0] = Math.sin(ph) * Math.cos(th) * r;
      out[1] = Math.sin(ph) * Math.sin(th) * r;
      out[2] = Math.cos(ph) * r * 0.6;
      result.alpha = 0.6;
      result.size = 1.25;
      return;
    }
    const u = p.u * Math.PI * 2 + time * (0.18 + p.k * 0.05),
      tilt = -0.42 + p.k * 0.16,
      rx = 2.05 + p.k * 0.15,
      ry = 0.55 + p.k * 0.12;
    const x = Math.cos(u) * rx + signed(p.a) * 0.08,
      y = Math.sin(u) * ry + signed(p.b) * 0.06;
    out[0] = x * Math.cos(tilt) - y * Math.sin(tilt);
    out[1] = x * Math.sin(tilt) + y * Math.cos(tilt);
    out[2] = Math.sin(u) * 0.9 + signed(p.c) * 0.08;
    result.alpha = 0.45 + 0.45 * Math.max(0, Math.sin(u));
    result.size = 0.95;
    return;
  }
  if (f === 1) {
    const th = p.u * Math.PI * 2 + time * 0.05,
      r = 1.2 + p.a * 1.5;
    out[0] = Math.cos(th) * r * 1.05;
    out[1] = Math.sin(th) * r * 0.95;
    out[2] = signed(p.c) * 1.2;
    result.alpha = p.d < 0.12 ? 0.8 : 0;
    result.size = p.d < 0.04 ? 1.6 : 0.9;
    return;
  }
  if (f === 2) {
    if (p.d < 0.6) {
      const n = FIELD.nodes[p.node],
        r = Math.pow(p.a, 2) * 0.13,
        th = p.b * Math.PI * 2;
      out[0] = n[0] + Math.cos(th) * r;
      out[1] = n[1] + Math.sin(th) * r;
      out[2] = n[2] + signed(p.c) * 0.05;
      result.alpha = 0.32;
      result.size = 0.8;
      return;
    }
    const y = signed(p.u) * 2.0,
      ph = y * 1.6 + time * 0.9 + p.k * 2.1;
    out[0] = 1.15 + Math.sin(ph) * 0.45 + signed(p.a) * 0.06;
    out[1] = y;
    out[2] = Math.cos(ph) * 0.5;
    result.alpha = 0.45;
    result.size = 0.8;
    return;
  }
  const y = signed(p.u) * 2.25,
    ph = y * 1.9 - time * 0.8 + p.k * 2.09;
  out[0] = Math.sin(ph) * (0.62 + p.k * 0.08) + signed(p.a) * 0.05;
  out[1] = y;
  out[2] = Math.cos(ph) * 0.55 + signed(p.b) * 0.05;
  result.alpha = 0.5 + 0.4 * Math.max(0, Math.cos(ph));
  result.size = 1;
}

/* ---------------------------------- shaders ---------------------------------- */
const pointVert = /* glsl */ `
  attribute float aSize; attribute float aAlpha; attribute float aHot;
  uniform float uScale; varying float vAlpha; varying float vHot;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale * (8.0 / -mv.z) * (1.0 + aHot * 10.0);
    vAlpha = aAlpha; vHot = aHot;
  }`;
const dotFrag = /* glsl */ `
  uniform vec3 uColor; uniform vec3 uHot; varying float vAlpha; varying float vHot;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float core = 1.0 - smoothstep(mix(0.42, 0.05, vHot), mix(0.5, 0.068, vHot), d);
    float ring = vHot * (1.0 - smoothstep(0.0, 0.012, abs(d - 0.12))) * 0.5;
    float glow = vHot * (exp(-d * d / 0.008) * 0.6 + exp(-d * d / 0.05) * 0.2);
    float a = max(core, max(ring, glow)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uColor, uHot, vHot), a);
  }`;
const softFrag = /* glsl */ `
  uniform vec3 uColor; varying float vAlpha; varying float vHot;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.15, 0.5, d)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }`;
const lineVert = /* glsl */ `
  attribute float aAlpha; varying float vAlpha;
  void main(){ vAlpha = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const lineFrag = /* glsl */ `
  uniform vec3 uColor; varying float vAlpha;
  void main(){ if (vAlpha < 0.01) discard; gl_FragColor = vec4(uColor, vAlpha); }`;

/* Shader materials write their colour straight to the screen, so keep these in sRGB. */
const INK = new THREE.Color("#1a1713").convertLinearToSRGB();
const AMBER = new THREE.Color("#ef8a1c").convertLinearToSRGB();

function geo(count: number, attrs: [string, number][]) {
  const g = new THREE.BufferGeometry();
  attrs.forEach(([n, s]) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(count * s), s).setUsage(THREE.DynamicDrawUsage)));
  return g;
}
const mat = (vertexShader: string, fragmentShader: string, color: THREE.Color) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, transparent: true, depthWrite: false,
  uniforms: { uScale: { value: 3 }, uColor: { value: color.clone() }, uHot: { value: AMBER.clone() } },
});

const LIGHT = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
const SWING = [0.34, 0.22, 0.24, 0.42];

type SceneProps = {
  progress: MutableRefObject<number>;
  reduced: boolean;
  visible: boolean;
  chapter: number;
};

function Sculpture({ progress, reduced, visible, chapter, stipple }: SceneProps & { stipple: number }) {
  const pointer = useRef({ x: 0, y: 0 });
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (visible && reduced) invalidate();
  }, [visible, reduced, chapter, invalidate]);

  useEffect(() => {
    if (!visible || reduced || !matchMedia("(pointer: fine)").matches) return;
    const move = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = 1 - (event.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [visible, reduced]);
  const group = useRef<THREE.Group>(null);
  const res = useMemo(() => {
    const rnd = prng(41);
    const bary = new Float32Array(T * stipple * 3), shade = new Float32Array(T * stipple);
    for (let i = 0; i < T * stipple; i++) {
      let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
      bary.set([1 - a - b, a, b], i * 3); shade[i] = 0.35 + 0.65 * rnd();
    }
    const buffers = {
      lines: geo(T * 6, [["position", 3], ["aAlpha", 1]]),
      dots: geo(T * 3, [["position", 3], ["aSize", 1], ["aAlpha", 1], ["aHot", 1]]),
      stip: geo(T * stipple, [["position", 3], ["aSize", 1], ["aAlpha", 1], ["aHot", 1]]),
      amber: geo(AMB, [["position", 3], ["aSize", 1], ["aAlpha", 1], ["aHot", 1]]),
      lineMat: mat(lineVert, lineFrag, INK), dotMat: mat(pointVert, dotFrag, INK), stipMat: mat(pointVert, softFrag, INK), ambMat: mat(pointVert, softFrag, AMBER),
      bary, shade,
    };
    // Point sizes are constant for the mesh. Upload them with the initial buffers.
    buffers.dots.attributes.aSize.array.fill(1);
    buffers.stip.attributes.aSize.array.fill(0.62);
    return buffers;
  }, [stipple]);
  useEffect(() => () => { Object.values(res).forEach((r) => (r as { dispose?: () => void }).dispose?.()); }, [res]);

  const sim = useRef({ elapsed: 0, p: 0, scale: 1, rotY: 0, rotX: 0, cur: new Float32Array(T * 9), init: false });
  const tmp = useMemo(() => ({ from: sample(), to: sample(), c: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), a: [0, 0, 0] as V3, b: [0, 0, 0] as V3, n: new THREE.Vector3(), e1: new THREE.Vector3(), e2: new THREE.Vector3(), view: new THREE.Vector3(), qi: new THREE.Quaternion() }), []);

  useFrame((state, rawDt) => {
    const s = sim.current;
    const dt = Math.min(rawDt, 1 / 24);
    if (!reduced) s.elapsed += Math.min(rawDt, 0.1);
    const time = reduced ? 0 : s.elapsed;
    const target = reduced ? chapter / 3 : clamp01(progress.current);
    s.p = reduced || !s.init ? target : THREE.MathUtils.damp(s.p, target, 7, dt);
    const segF = s.p * 3, seg = Math.min(2, Math.floor(segF)), local = segF - seg;
    const t = reduced ? (local < 0.5 ? 0 : 1) : smooth(0.12, 0.88, local);
    const F = FIELD, A = F.pos[seg], B = F.pos[seg + 1], delay = F.delays[seg], span = 0.5;
    const breathe = reduced ? 0 : 1;

    const lp = res.lines.getAttribute("position").array as Float32Array, la = res.lines.getAttribute("aAlpha").array as Float32Array;
    const dp = res.dots.getAttribute("position").array as Float32Array, da = res.dots.getAttribute("aAlpha").array as Float32Array, dh = res.dots.getAttribute("aHot").array as Float32Array;
    const sp = res.stip.getAttribute("position").array as Float32Array, sa = res.stip.getAttribute("aAlpha").array as Float32Array;
    const K = stipple;
    const view = tmp.view.set(0, 0, 1);
    if (group.current) view.applyQuaternion(tmp.qi.copy(group.current.quaternion).invert());

    for (let i = 0; i < T; i++) {
      const e = reduced ? t : easeInOut(clamp01((t - delay[i] * (1 - span)) / span));
      const lift = Math.sin(Math.PI * e);
      /* centroids, travelling on an arc */
      const ca = tmp.a, cb = tmp.b;
      for (let k = 0; k < 3; k++) { ca[k] = (A[i * 9 + k] + A[i * 9 + 3 + k] + A[i * 9 + 6 + k]) / 3; cb[k] = (B[i * 9 + k] + B[i * 9 + 3 + k] + B[i * 9 + 6 + k]) / 3; }
      const dist = Math.hypot(cb[0] - ca[0], cb[1] - ca[1], cb[2] - ca[2]);
      const w = F.swirl[i];
      tmp.c.set(ca[0] + (cb[0] - ca[0]) * e + w.x * dist * 0.35 * lift, ca[1] + (cb[1] - ca[1]) * e + w.y * dist * 0.35 * lift, ca[2] + (cb[2] - ca[2]) * e + w.z * dist * 0.35 * lift);
      tmp.q.setFromAxisAngle(F.axis[i], lift * 2.2);
      for (let c = 0; c < 3; c++) {
        const o = i * 9 + c * 3;
        tmp.v.set((A[o] - ca[0]) * (1 - e) + (B[o] - cb[0]) * e, (A[o + 1] - ca[1]) * (1 - e) + (B[o + 1] - cb[1]) * e, (A[o + 2] - ca[2]) * (1 - e) + (B[o + 2] - cb[2]) * e).applyQuaternion(tmp.q);
        const wob = breathe * Math.sin(time * 0.8 + i * 0.7 + c) * 0.006;
        s.cur[o] = tmp.c.x + tmp.v.x + wob; s.cur[o + 1] = tmp.c.y + tmp.v.y + wob; s.cur[o + 2] = tmp.c.z + tmp.v.z;
      }
      const mixA = (arr: Float32Array[], j: number) => arr[seg][j] * (1 - e) + arr[seg + 1][j] * e;
      const P = s.cur, o = i * 9;
      /* stippled face, shaded by how it faces the light */
      const face = mixA(F.face, i);
      tmp.e1.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
      tmp.e2.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]);
      tmp.n.crossVectors(tmp.e1, tmp.e2).normalize();
      const lit = 0.3 + 0.7 * Math.abs(tmp.n.dot(LIGHT));
      /* back facets fade, so the solid reads as a shell rather than a cage */
      const facing = tmp.n.dot(view), back = smooth(-0.15, 0.25, facing) * 0.72 + 0.28;
      /* edges and corner dots */
      for (let c = 0; c < 3; c++) {
        const n = (c + 1) % 3, lo = (i * 3 + c) * 6, al = mixA(F.edge, i * 3 + c) * back;
        lp[lo] = P[o + c * 3]; lp[lo + 1] = P[o + c * 3 + 1]; lp[lo + 2] = P[o + c * 3 + 2];
        lp[lo + 3] = P[o + n * 3]; lp[lo + 4] = P[o + n * 3 + 1]; lp[lo + 5] = P[o + n * 3 + 2];
        la[(i * 3 + c) * 2] = al; la[(i * 3 + c) * 2 + 1] = al;
        const di = i * 3 + c, hot = mixA(F.hot, di);
        dp[di * 3] = P[o + c * 3]; dp[di * 3 + 1] = P[o + c * 3 + 1]; dp[di * 3 + 2] = P[o + c * 3 + 2];
        da[di] = mixA(F.dot, di) * (hot > 0.5 ? 0.75 + 0.25 * Math.sin(time * 1.7 + di) : 1);
        dh[di] = hot;
      }
      for (let k = 0; k < K; k++) {
        const j = i * K + k, b0 = res.bary[j * 3], b1 = res.bary[j * 3 + 1], b2 = res.bary[j * 3 + 2];
        sp[j * 3] = P[o] * b0 + P[o + 3] * b1 + P[o + 6] * b2;
        sp[j * 3 + 1] = P[o + 1] * b0 + P[o + 4] * b1 + P[o + 7] * b2;
        sp[j * 3 + 2] = P[o + 2] * b0 + P[o + 5] * b1 + P[o + 8] * b2;
        sa[j] = face * (1.2 - lit) * res.shade[j] * back;
      }
    }

    /* amber dust */
    const ap = res.amber.getAttribute("position").array as Float32Array, as = res.amber.getAttribute("aSize").array as Float32Array, aa = res.amber.getAttribute("aAlpha").array as Float32Array;
    const { from, to } = tmp;
    for (let k = 0; k < AMB; k++) {
      const p = F.amb[k];
      const e = reduced ? t : easeInOut(clamp01((t - p.d * 0.5) / 0.5));
      // At a settled chapter each particle needs just one endpoint.
      if (e === 0 || e === 1) {
        amberAt(seg + e, p, time, from);
        ap.set(from.position, k * 3);
        aa[k] = from.alpha * (0.75 + 0.25 * Math.sin(time * 2 + k));
        as[k] = from.size;
      } else {
        amberAt(seg, p, time, from);
        amberAt(seg + 1, p, time, to);
        for (let c = 0; c < 3; c++) {
          ap[k * 3 + c] = from.position[c] + (to.position[c] - from.position[c]) * e;
        }
        ap[k * 3 + 2] += Math.sin(Math.PI * e) * 0.6;
        aa[k] = (from.alpha * (1 - e) + to.alpha * e) * (0.75 + 0.25 * Math.sin(time * 2 + k));
        as[k] = from.size * (1 - e) + to.size * e;
      }
    }

    for (const geometry of [res.lines, res.dots, res.stip, res.amber]) {
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.aAlpha.needsUpdate = true;
    }
    res.amber.attributes.aSize.needsUpdate = true;
    res.dots.attributes.aHot.needsUpdate = true;
    s.init = true;

    const vw = state.viewport.width, vh = state.viewport.height;
    const fitAt = (form: number) => Math.min(1.15, (vw * 0.92) / EXTENTS[form][0], (vh * 0.9) / EXTENTS[form][1]);
    const fit = THREE.MathUtils.lerp(fitAt(seg), fitAt(seg + 1), t);
    s.scale = reduced ? fit : THREE.MathUtils.damp(s.scale, fit, 6, dt);
    const px = Math.min(state.size.height, state.size.width * 1.3) * 0.0062 * state.viewport.dpr * Math.sqrt(s.scale);
    res.dotMat.uniforms.uScale.value = px; res.stipMat.uniforms.uScale.value = px; res.ambMat.uniforms.uScale.value = px;

    if (group.current) {
      group.current.scale.setScalar(s.scale);
      const sw = THREE.MathUtils.lerp(SWING[seg], SWING[seg + 1], t);
      const ty = reduced ? -0.22 : Math.sin(time * 0.2) * sw - 0.1 + pointer.current.x * 0.16;
      const tx = reduced ? 0.1 : Math.sin(time * 0.14) * 0.07 + 0.08 - pointer.current.y * 0.1;
      s.rotY = reduced ? ty : THREE.MathUtils.damp(s.rotY, ty, 2.2, dt);
      s.rotX = reduced ? tx : THREE.MathUtils.damp(s.rotX, tx, 2.2, dt);
      group.current.rotation.set(s.rotX, s.rotY, 0);
    }
  });

  return (
    <group ref={group}>
      <points geometry={res.stip} material={res.stipMat} frustumCulled={false} />
      <points geometry={res.amber} material={res.ambMat} frustumCulled={false} />
      <lineSegments geometry={res.lines} material={res.lineMat} frustumCulled={false} />
      <points geometry={res.dots} material={res.dotMat} frustumCulled={false} />
    </group>
  );
}

export default function ZeroOneScene(props: SceneProps) {
  const stipple = matchMedia("(max-width: 767px), (pointer: coarse)").matches ? 46 : 70;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Canvas
        frameloop={!props.visible ? "never" : props.reduced ? "demand" : "always"}
        camera={{ position: [0, 0, 8], fov: 35 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        fallback={null}
        style={{ pointerEvents: "none" }}
      >
        <Sculpture {...props} stipple={stipple} />
      </Canvas>
    </div>
  );
}
