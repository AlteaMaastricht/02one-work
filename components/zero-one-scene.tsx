"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------------------------------------
   02/ONE — the principle as a faceted mesh drawn on paper.
   Three forms tell one transformation:
     0                 a faceted ring with an amber inner light
     DECONSTRUCT / STRUCTURE   the ring breaks into panels, then gathers as a perforated polyhedron
     1                 the polyhedron folds into a cut-stone numeral
   The interstitial shards are motion, not a fourth resting state. The geometric lantern uses
   repeating apertures and warm light as an original response to HYBYCOZO's DIMENSIONS.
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

type Form = { tris: Tri[]; edge: number[]; face: number[]; dot: number[] };
const emptyForm = (): Form => ({ tris: [], edge: [], face: [], dot: [] });

/* Show a dot only the first time a vertex appears, so shared corners are not drawn six times over. */
function dedupeDots(f: Form, alpha: number) {
  const seen = new Set<string>();
  f.tris.forEach((t, i) => t.forEach((p, c) => {
    const k = key(p), vis = f.edge[i * 3 + c] > 0 || f.edge[i * 3 + ((c + 2) % 3)] > 0;
    f.dot[i * 3 + c] = vis && !seen.has(k) ? alpha : 0;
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

/* Keep nearby facets together. Swap destinations when it shortens the two paths,
   then turn each triangle to meet its closest corners without reversing its winding. */
function assemble(from: Form, tris: Tri[], edge: number, shade: number): Form {
  const dist = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const start = from.tris.map(centroid), end = tris.map(centroid);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < T; i++) for (let j = i + 1; j < T; j++) {
      if (dist(start[i], end[j]) + dist(start[j], end[i]) >= dist(start[i], end[i]) + dist(start[j], end[j])) continue;
      [end[i], end[j]] = [end[j], end[i]];
      [tris[i], tris[j]] = [tris[j], tris[i]];
    }
  }
  const f = emptyForm();
  tris.forEach((t, i) => {
    const [a, b, c] = from.tris[i];
    const cost = (k: number) => dist(a, t[k]) + dist(b, t[(k + 1) % 3]) + dist(c, t[(k + 2) % 3]);
    const costs = [cost(0), cost(1), cost(2)];
    const k = costs.indexOf(Math.min(...costs));
    f.tris.push([t[k], t[(k + 1) % 3], t[(k + 2) % 3]]);
    f.edge.push(edge, edge, edge);
    f.face.push(shade);
  });
  dedupeDots(f, 0.9);
  return f;
}

/* 02 — build a perforated polyhedral lantern from staggered, angular rings. */
function buildStructure(shards: Form) {
  const tris: Tri[] = [];
  const tilt = new THREE.Euler(0.34, 0, 0.39);
  const rings = [1, 6, 11, 15, 18, 20, 18, 15, 11, 6, 1].map((count, row) => {
    const lat = Math.PI * row / 10;
    return Array.from({ length: count }, (_, i): V3 => {
      const angle = (i + (row % 2 ? 0.25 : -0.25)) * Math.PI * 2 / count;
      const radius = 1.9 + (row % 2 ? 0.08 : -0.04);
      const v = new THREE.Vector3().setFromSphericalCoords(radius, lat, -angle + Math.PI / 2);
      v.applyEuler(tilt);
      return jitter([v.x, v.y, v.z * 0.84], 0.12);
    });
  });
  for (let r = 0; r < rings.length - 1; r++) {
    const top = rings[r], bottom = rings[r + 1], m = top.length, n = bottom.length;
    const offset = r % 2 ? 0.25 : -0.25;
    let i = 0, j = 0;
    while ((m > 1 && i < m) || (n > 1 && j < n)) {
      const a = top[i % m], b = bottom[j % n];
      if (m > 1 && (n === 1 || (i + 0.5 + offset) / m < (j + 0.5 - offset) / n)) {
        tris.push([a, top[++i % m], b]);
      } else {
        tris.push([a, bottom[++j % n], b]);
      }
    }
  }

  const form = assemble(shards, tris, 0.76, 0.52);
  form.tris.forEach((tri, i) => {
    const c = centroid(tri), radius = Math.hypot(c[0], c[1], c[2]);
    const band = Math.floor((Math.acos(Math.max(-1, Math.min(1, c[1] / radius))) / Math.PI) * 10);
    const around = Math.floor(((Math.atan2(c[2], c[0]) + Math.PI) / (Math.PI * 2)) * 20 + (band % 2) * 0.5);
    const aperture = (around + band * 2) % 7 === 0 || (band % 4 === 1 && around % 5 === 2);
    form.face[i] = aperture ? 0 : 0.56;
    if (aperture) {
      form.edge.fill(0, i * 3, i * 3 + 3);
      form.dot.fill(0, i * 3, i * 3 + 3);
    }
  });
  return { form, tracks: [rings[3], rings[5], rings[7]] };
}

/* 04 — a single cut-stone numeral. The foot, stem and angled flag share a grid.
   26 quads on each face and two strips around 34 boundary edges give 240 facets. */
function buildOne(net: Form): Form {
  const tris: Tri[] = [];
  const filled = (x: number, y: number) =>
    (y === 0 && x >= -3 && x < 3) || (y >= 1 && y <= 8 && x >= (y >= 7 ? -3 : -1) && x < 1);
  const vertex = (x: number, y: number, z: number): V3 => {
    const flag = y >= 7 ? Math.min(0, x + 1) : 0;
    const py = y === 0 ? -2.1 : -1.52 + (y - 1) * 0.45 + flag * 0.34;
    const width = z === 0 ? 0.46 : 0.38;
    return jitter([x * width, py * (z === 0 ? 1.05 : 1), z * (x === 0 ? 0.39 : 0.3)], 0.115);
  };
  const quad = (a: V3, b: V3, c: V3, d: V3) => {
    if (hash(...a) > 0.5) tris.push([a, b, c], [a, c, d]);
    else tris.push([a, b, d], [b, c, d]);
  };
  for (let y = 0; y < 9; y++) for (let x = -3; x < 3; x++) {
    if (!filled(x, y)) continue;
    const row = (z: number) => [vertex(x, y, z), vertex(x + 1, y, z), vertex(x + 1, y + 1, z), vertex(x, y + 1, z)];
    const front = row(1), mid = row(0), back = row(-1);
    quad(front[0], front[1], front[2], front[3]);
    quad(back[3], back[2], back[1], back[0]);
    const neighbors = [filled(x, y - 1), filled(x + 1, y), filled(x, y + 1), filled(x - 1, y)];
    neighbors.forEach((inside, i) => {
      if (inside) return;
      const j = (i + 1) % 4;
      quad(front[j], front[i], mid[i], mid[j]);
      quad(mid[j], mid[i], back[i], back[j]);
    });
  }
  return assemble(net, tris, 0.78, 0.72);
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
  });
  return f;
}

function buildField() {
  const rnd = prng(2026);
  const zero = buildZero(), fragments = buildShards(zero);
  const { form: structure, tracks } = buildStructure(fragments);
  const one = buildOne(structure);
  const forms = [zero, structure, one];
  const toArr = (fn: (f: Form) => number[]) => forms.map((f) => Float32Array.from(fn(f)));
  const toPos = (f: Form) => {
    const a = new Float32Array(T * 9);
    f.tris.forEach((t, i) => t.forEach((v, c) => a.set(v, i * 9 + c * 3)));
    return a;
  };
  const pos = forms.map(toPos);
  const fragmentPos = toPos(fragments);
  const delays = [0, 1].map((k) => {
    const next = forms[k + 1];
    const vals = next.tris.map((t) => {
      const c = centroid(t);
      return k === 0 ? Math.atan2(c[1], c[0]) : c[0] - 0.4 * c[1];
    });
    const lo = Math.min(...vals), hi = Math.max(...vals);
    return Float32Array.from(vals.map((v) => 0.7 * (v - lo) / (hi - lo || 1) + 0.3 * rnd()));
  });
  const swirl = Array.from({ length: T }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() * 0.8 + 0.2).normalize());
  const axis = Array.from({ length: T }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
  const amb = Array.from({ length: AMB }, () => ({ k: Math.floor(rnd() * 3), u: rnd(), a: rnd(), b: rnd(), c: rnd(), pauseAtNode: rnd() < 0.46, d: rnd() }));
  return {
    pos,
    fragments: {
      pos: fragmentPos,
      edge: Float32Array.from(fragments.edge),
      face: Float32Array.from(fragments.face),
      dot: Float32Array.from(fragments.dot),
    },
    edge: toArr((f) => f.edge),
    face: toArr((f) => f.face),
    dot: toArr((f) => f.dot),
    delays, swirl, axis, amb, tracks,
  };
}
const FIELD = buildField();
const EXTENTS: [number, number][] = [[4.4, 4.7], [4.55, 4.55], [4.6, 4.8]];

/* Amber light inside the forms, breaking free, then travelling along the lantern ribs. */
function amberAt(f: number, p: (typeof FIELD.amb)[number], time: number, out: V3): [number, number] {
  const g = (x: number) => (x - 0.5) * 2;
  const angle = p.u * Math.PI * 2 + time * (0.18 + p.k * 0.05);

  if (f === 0 || f === 2) {
    const one = f === 2;
    if (p.d < 0.38) {
      const r = Math.pow(p.a, 1.6) * (one ? 0.32 : 0.42), th = p.b * Math.PI * 2, ph = Math.acos(g(p.c));
      out[0] = Math.sin(ph) * Math.cos(th) * r + (one ? 1.79 : 0);
      out[1] = Math.sin(ph) * Math.sin(th) * r - (one ? 1.85 : 0);
      out[2] = Math.cos(ph) * r * 0.6;
      return [0.6, 1.25];
    }
    const tilt = one ? 0.24 + p.k * 0.16 : -0.42 + p.k * 0.16;
    const rx = (one ? 1.89 : 2.05) + p.k * 0.15, ry = 0.55 + p.k * 0.12;
    const x = Math.cos(angle) * rx + g(p.a) * 0.08, y = Math.sin(angle) * ry + g(p.b) * 0.06;
    out[0] = x * Math.cos(tilt) - y * Math.sin(tilt);
    out[1] = x * Math.sin(tilt) + y * Math.cos(tilt);
    out[2] = Math.sin(angle) * 0.9 + g(p.c) * 0.08;
    return [0.45 + 0.45 * Math.max(0, Math.sin(angle)), 0.95];
  }

  if (f === -1) {
    const radius = 1.05 + p.a * 1.6, phase = angle + p.b * 1.8;
    out[0] = Math.cos(phase) * radius;
    out[1] = Math.sin(phase) * radius * 0.86;
    out[2] = g(p.c) * 1.5 + Math.sin(time + p.a * 6) * 0.12;
    return [0.3 + p.d * 0.25, 0.9 + p.a * 0.6];
  }

  if (p.d < 0.24) {
    const radius = Math.pow(p.a, 1.6) * 0.48, theta = p.b * Math.PI * 2, phi = Math.acos(g(p.c));
    out[0] = Math.sin(phi) * Math.cos(theta) * radius;
    out[1] = Math.sin(phi) * Math.sin(theta) * radius;
    out[2] = Math.cos(phi) * radius;
    return [0.78, 1.3];
  }
  const path = FIELD.tracks[p.k];
  const u = (angle / (2 * Math.PI)) % 1 * path.length;
  const i = Math.floor(u), a = path[i], b = path[(i + 1) % path.length];
  const t = p.pauseAtNode ? smooth(0.2, 0.8, u - i) : u - i;
  const scatter = 0.025 + 0.045 * Math.abs(2 * t - 1);
  out[0] = a[0] + (b[0] - a[0]) * t + g(p.a) * scatter;
  out[1] = a[1] + (b[1] - a[1]) * t + g(p.b) * scatter;
  out[2] = a[2] + (b[2] - a[2]) * t + g(p.c) * scatter;
  return [0.56 + out[2] * 0.21, 1.05];
}

/* ---------------------------------- shaders ---------------------------------- */
const pointVert = /* glsl */ `
  attribute float aSize; attribute float aAlpha;
  uniform float uScale; varying float vAlpha;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale * (8.0 / -mv.z);
    vAlpha = aAlpha;
  }`;
const dotFrag = /* glsl */ `
  uniform vec3 uColor; varying float vAlpha;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.42, 0.5, d)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }`;
const softFrag = /* glsl */ `
  uniform vec3 uColor; varying float vAlpha;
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
  attrs.forEach(([n, s]) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(count * s), s)));
  return g;
}
const mat = (vertexShader: string, fragmentShader: string, color: THREE.Color) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, transparent: true, depthWrite: false,
  uniforms: { uScale: { value: 3 }, uColor: { value: color.clone() } },
});

const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = -((e.clientY / window.innerHeight) * 2 - 1); }, { passive: true });
}

type Mode = "hero" | "story";

function Sculpture({ progress, reduced, stipple }: { progress?: MutableRefObject<number>; reduced: boolean; stipple: number }) {
  const group = useRef<THREE.Group>(null);
  const res = useMemo(() => {
    const rnd = prng(41);
    const bary = new Float32Array(T * stipple * 3), shade = new Float32Array(T * stipple);
    for (let i = 0; i < T * stipple; i++) {
      let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
      bary.set([1 - a - b, a, b], i * 3); shade[i] = 0.35 + 0.65 * rnd();
    }
    return {
      lines: geo(T * 6, [["position", 3], ["aAlpha", 1]]),
      dots: geo(T * 3, [["position", 3], ["aSize", 1], ["aAlpha", 1]]),
      stip: geo(T * stipple, [["position", 3], ["aSize", 1], ["aAlpha", 1]]),
      amber: geo(AMB, [["position", 3], ["aSize", 1], ["aAlpha", 1]]),
      lineMat: mat(lineVert, lineFrag, INK), dotMat: mat(pointVert, dotFrag, INK), stipMat: mat(pointVert, softFrag, INK), ambMat: mat(pointVert, softFrag, AMBER),
      bary, shade,
    };
  }, [stipple]);
  useEffect(() => () => { Object.values(res).forEach((r) => (r as { dispose?: () => void }).dispose?.()); }, [res]);

  const sim = useRef({ p: 0, scale: 1, rotY: 0, rotX: 0, cur: new Float32Array(T * 9), init: false });
  const tmp = useMemo(() => ({ c: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), a: [0, 0, 0] as V3, b: [0, 0, 0] as V3, n: new THREE.Vector3(), e1: new THREE.Vector3(), e2: new THREE.Vector3(), view: new THREE.Vector3(), qi: new THREE.Quaternion() }), []);

  useFrame((state, rawDt) => {
    const s = sim.current, dt = Math.min(rawDt, 1 / 24), time = reduced ? 0 : state.clock.elapsedTime;
    const target = clamp01(progress?.current ?? 0);
    s.p = reduced || !s.init ? target : THREE.MathUtils.damp(s.p, target, 7, dt);
    const segF = s.p * 2, seg = Math.min(1, Math.floor(segF)), local = segF - seg;
    const opening = seg === 0;
    const t = reduced ? (local < 0.5 ? 0 : 1) : opening ? smooth(0.12, 0.88, local) : smooth(0.06, 0.94, local);
    const travel = (delay: number) => reduced ? t : opening ? easeInOut(clamp01(2 * t - delay)) : smooth(0, 0.72, t - 0.28 * delay);
    const F = FIELD, A = F.pos[seg], B = F.pos[seg + 1], delay = F.delays[seg];
    const breathe = reduced ? 0 : 1;

    const lp = res.lines.getAttribute("position").array as Float32Array, la = res.lines.getAttribute("aAlpha").array as Float32Array;
    const dp = res.dots.getAttribute("position").array as Float32Array, ds = res.dots.getAttribute("aSize").array as Float32Array, da = res.dots.getAttribute("aAlpha").array as Float32Array;
    const sp = res.stip.getAttribute("position").array as Float32Array, ss = res.stip.getAttribute("aSize").array as Float32Array, sa = res.stip.getAttribute("aAlpha").array as Float32Array;
    const K = stipple, L = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
    const view = tmp.view.set(0, 0, 1);
    if (group.current) view.applyQuaternion(tmp.qi.copy(group.current.quaternion).invert());

    for (let i = 0; i < T; i++) {
      const e = travel(delay[i]);
      const breaking = opening && e < 0.5;
      const phase = opening ? (breaking ? e * 2 : (e - 0.5) * 2) : e;
      const morph = opening ? smooth(0.04, 0.96, phase) : e;
      const src = opening && !breaking ? F.fragments.pos : A;
      const dst = opening && breaking ? F.fragments.pos : B;
      const lift = Math.sin(Math.PI * e);
      const ca = tmp.a, cb = tmp.b;
      for (let k = 0; k < 3; k++) {
        ca[k] = (src[i * 9 + k] + src[i * 9 + 3 + k] + src[i * 9 + 6 + k]) / 3;
        cb[k] = (dst[i * 9 + k] + dst[i * 9 + 3 + k] + dst[i * 9 + 6 + k]) / 3;
      }
      const dist = Math.hypot(cb[0] - ca[0], cb[1] - ca[1], cb[2] - ca[2]);
      const w = F.swirl[i], arc = dist * (opening ? 0.34 : 0.24) * lift;
      tmp.c.set(ca[0] + (cb[0] - ca[0]) * morph + w.x * arc, ca[1] + (cb[1] - ca[1]) * morph + w.y * arc, ca[2] + (cb[2] - ca[2]) * morph + w.z * arc);
      tmp.q.setFromAxisAngle(F.axis[i], lift * (opening ? 2.3 : 1.15));
      for (let c = 0; c < 3; c++) {
        const o = i * 9 + c * 3;
        tmp.v.set((src[o] - ca[0]) * (1 - morph) + (dst[o] - cb[0]) * morph, (src[o + 1] - ca[1]) * (1 - morph) + (dst[o + 1] - cb[1]) * morph, (src[o + 2] - ca[2]) * (1 - morph) + (dst[o + 2] - cb[2]) * morph).applyQuaternion(tmp.q);
        const wob = breathe * Math.sin(time * 0.8 + i * 0.7 + c) * 0.006 * (opening ? 1 : 1 - e);
        s.cur[o] = tmp.c.x + tmp.v.x + wob; s.cur[o + 1] = tmp.c.y + tmp.v.y + wob; s.cur[o + 2] = tmp.c.z + tmp.v.z;
      }
      const mixA = (arr: Float32Array[], middle: Float32Array, j: number) => {
        let alpha: number;
        if (opening) {
          const from = breaking ? arr[0][j] : middle[j];
          const to = breaking ? middle[j] : arr[1][j];
          alpha = from * (1 - morph) + to * morph;
        } else {
          alpha = arr[seg][j] * (1 - e) + arr[seg + 1][j] * e;
          // Let the perforated pattern linger while the numeral closes around its inner light.
          alpha += (arr[1][j] - alpha) * (0.34 * lift * lift);
        }
        return alpha;
      };
      const P = s.cur, o = i * 9;
      /* stippled face, shaded by how it faces the light */
      const face = mixA(F.face, F.fragments.face, i);
      tmp.e1.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
      tmp.e2.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]);
      tmp.n.crossVectors(tmp.e1, tmp.e2).normalize();
      const lit = 0.3 + 0.7 * Math.abs(tmp.n.dot(L));
      /* back facets fade, so the solid reads as a shell rather than a cage */
      const facing = tmp.n.dot(view), back = smooth(-0.15, 0.25, facing) * 0.72 + 0.28;
      /* edges and corner dots */
      for (let c = 0; c < 3; c++) {
        const n = (c + 1) % 3, lo = (i * 3 + c) * 6, al = mixA(F.edge, F.fragments.edge, i * 3 + c) * back;
        lp[lo] = P[o + c * 3]; lp[lo + 1] = P[o + c * 3 + 1]; lp[lo + 2] = P[o + c * 3 + 2];
        lp[lo + 3] = P[o + n * 3]; lp[lo + 4] = P[o + n * 3 + 1]; lp[lo + 5] = P[o + n * 3 + 2];
        la[(i * 3 + c) * 2] = al; la[(i * 3 + c) * 2 + 1] = al;
        const di = i * 3 + c;
        dp[di * 3] = P[o + c * 3]; dp[di * 3 + 1] = P[o + c * 3 + 1]; dp[di * 3 + 2] = P[o + c * 3 + 2];
        da[di] = mixA(F.dot, F.fragments.dot, di); ds[di] = 1.0;
      }
      for (let k = 0; k < K; k++) {
        const j = i * K + k, b0 = res.bary[j * 3], b1 = res.bary[j * 3 + 1], b2 = res.bary[j * 3 + 2];
        sp[j * 3] = P[o] * b0 + P[o + 3] * b1 + P[o + 6] * b2;
        sp[j * 3 + 1] = P[o + 1] * b0 + P[o + 4] * b1 + P[o + 7] * b2;
        sp[j * 3 + 2] = P[o + 2] * b0 + P[o + 5] * b1 + P[o + 8] * b2;
        sa[j] = face * (1.2 - lit) * res.shade[j] * back; ss[j] = 0.62;
      }
    }

    /* amber dust */
    const ap = res.amber.getAttribute("position").array as Float32Array, as = res.amber.getAttribute("aSize").array as Float32Array, aa = res.amber.getAttribute("aAlpha").array as Float32Array;
    const pa: V3 = [0, 0, 0], pb: V3 = [0, 0, 0];
    for (let k = 0; k < AMB; k++) {
      const p = F.amb[k];
      const e = travel(p.d);
      const breaking = opening && e < 0.5;
      const particleMorph = opening ? smooth(0.04, 0.96, breaking ? e * 2 : (e - 0.5) * 2) : e;
      const fromState = opening ? (breaking ? 0 : -1) : 1;
      const toState = opening ? (breaking ? -1 : 1) : 2;
      const [a1, s1] = amberAt(fromState, p, time, pa), [a2, s2] = amberAt(toState, p, time, pb);
      const lift = Math.sin(Math.PI * e);
      for (let c = 0; c < 3; c++) ap[k * 3 + c] = pa[c] + (pb[c] - pa[c]) * particleMorph + (c === 2 ? lift * 0.55 : 0);
      aa[k] = (a1 * (1 - particleMorph) + a2 * particleMorph) * (0.75 + 0.25 * Math.sin(time * 2 + k));
      as[k] = s1 * (1 - particleMorph) + s2 * particleMorph;
    }

    for (const g of [res.lines, res.dots, res.stip, res.amber]) for (const n of Object.keys(g.attributes)) g.getAttribute(n).needsUpdate = true;
    s.init = true;

    const wts = [0, 0, 0]; wts[seg] = 1 - t; wts[seg + 1] = t;
    const vw = state.viewport.width, vh = state.viewport.height;
    let fit = 0; for (let f = 0; f < 3; f++) fit += wts[f] * Math.min(1.15, (vw * 0.92) / EXTENTS[f][0], (vh * 0.9) / EXTENTS[f][1]);
    s.scale = reduced ? fit : THREE.MathUtils.damp(s.scale, fit, 6, dt);
    const px = Math.min(state.size.height, state.size.width * 1.3) * 0.0062 * state.viewport.dpr * Math.sqrt(s.scale);
    res.dotMat.uniforms.uScale.value = px; res.stipMat.uniforms.uScale.value = px; res.ambMat.uniforms.uScale.value = px;

    if (group.current) {
      group.current.scale.setScalar(s.scale);
      const swing = [0.34, 0.24, 0.3];
      let sw = 0; for (let f = 0; f < 3; f++) sw += wts[f] * swing[f];
      const ty = reduced ? -0.22 : Math.sin(time * 0.2) * sw - 0.1 + pointer.x * 0.16;
      const tx = reduced ? 0.1 : Math.sin(time * 0.14) * 0.07 + 0.08 - pointer.y * 0.1;
      s.rotY = THREE.MathUtils.damp(s.rotY, ty, 2.2, dt); s.rotX = THREE.MathUtils.damp(s.rotX, tx, 2.2, dt);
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

export default function ZeroOneScene({ progress, reduced = false }: { mode?: Mode; progress?: MutableRefObject<number>; reduced?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [stipple, setStipple] = useState(0);
  useEffect(() => {
    const el = host.current; if (!el) return;
    setStipple(window.matchMedia("(max-width: 767px), (pointer: coarse)").matches ? 46 : 70);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      {stipple > 0 && <Canvas
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 35 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        fallback={null}
        style={{ pointerEvents: "none" }}
      >
        <Sculpture progress={progress} reduced={reduced} stipple={stipple} />
      </Canvas>}
    </div>
  );
}
