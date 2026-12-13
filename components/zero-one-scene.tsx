"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------------------------------------
   02/ONE — the principle, drawn as a particle sculpture in ink on paper.
   One cloud of particles is sculpted, entirely on the GPU, into four forms:
     01 ORIGIN       a "0" — a flowing torus around an amber point of intent
     02 DECONSTRUCT  the torus breaks into turning components, linked by currents; noise drifts away
     03 CONNECT      a layered network; data streams along curved edges, amber packets ride them
     04 MAKE IT REAL a solid, extruded "1", with a light sweeping up through it
   Each particle knows where it lives in every form; scroll decides which two forms it is between,
   and every particle leaves on its own beat, so the sculpture unravels and re-forms like a flock.
------------------------------------------------------------------------------------------------- */

type V3 = [number, number, number];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function prng(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);

/* ---------- form data ---------- */

/* 02 components: centre + radius. The small central one carries the amber point of intent on. */
const COMPONENTS: [V3, number][] = [
  [[-1.55, 1.05, 0.35], 0.58], [[1.35, 1.2, -0.45], 0.44], [[1.45, -1.05, 0.5], 0.66], [[-1.25, -1.15, -0.3], 0.4], [[0.02, 0.02, 0.15], 0.22],
];
const LINKS: [number, number][] = [[0, 4], [2, 4], [0, 3], [1, 2], [0, 1], [3, 4], [1, 4]];

/* 03 network: four layers of nodes in depth; each node feeds its two nearest in the next layer. */
function buildNetwork() {
  const rnd = prng(31);
  const counts = [3, 5, 5, 3];
  const nodes: { p: V3; r: number }[] = [];
  const layers: number[][] = [];
  counts.forEach((c, l) => {
    const ids: number[] = [];
    for (let j = 0; j < c; j++) {
      const y = (j - (c - 1) / 2) * (c > 3 ? 0.68 : 0.95) + (rnd() - 0.5) * 0.3;
      const z = (rnd() - 0.5) * 0.7;
      ids.push(nodes.length);
      nodes.push({ p: [-2.1 + l * 1.4 + (rnd() - 0.5) * 0.3, y, z], r: c === 3 ? 0.16 : 0.11 });
    }
    layers.push(ids);
  });
  const edges: [number, number][] = [];
  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layers[l]) {
      const near = [...layers[l + 1]].sort((p, q) => len(sub(nodes[p].p, nodes[a].p)) - len(sub(nodes[q].p, nodes[a].p)));
      edges.push([a, near[0]], [a, near[1]]);
      if (layers[l].length < layers[l + 1].length) edges.push([a, near[2]]);
    }
  }
  return { nodes, edges, hub: layers[1][2] };
}
const NET = buildNetwork();

/* 04 the numeral: a geometric "1" with flag and base, extruded. */
const ONE_POLY: [number, number][] = [
  [-0.86, -1.95], [0.86, -1.95], [0.86, -1.56], [0.25, -1.56], [0.25, 1.95], [-0.1, 1.95],
  [-0.92, 1.28], [-0.92, 0.84], [-0.25, 1.36], [-0.25, -1.56], [-0.86, -1.56],
];
const ONE_DEPTH = 0.56;
function inPoly(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = ONE_POLY.length - 1; i < ONE_POLY.length; j = i++) {
    const [xi, yi] = ONE_POLY[i], [xj, yj] = ONE_POLY[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const PERIM = ONE_POLY.map((p, i) => { const q = ONE_POLY[(i + 1) % ONE_POLY.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
const PERIM_TOTAL = PERIM.reduce((a, b) => a + b, 0);
function onPerimeter(u: number): [number, number] {
  let d = u * PERIM_TOTAL;
  for (let i = 0; i < ONE_POLY.length; i++) {
    if (d <= PERIM[i] || i === ONE_POLY.length - 1) {
      const t = PERIM[i] ? Math.min(1, d / PERIM[i]) : 0, p = ONE_POLY[i], q = ONE_POLY[(i + 1) % ONE_POLY.length];
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    }
    d -= PERIM[i];
  }
  return ONE_POLY[0];
}

/* Approximate extents (width, height) of each form, used to fit it into the canvas. */
const EXTENTS: [number, number][] = [[3.5, 4.7], [5.4, 4.7], [5.0, 4.0], [2.5, 4.4]];

function buildParticles(count: number) {
  const rnd = prng(2026);
  const aRand = new Float32Array(count * 4);
  const aZero = new Float32Array(count * 4);   // u, v, tube radius, kind (0 torus, 1 core)
  const aComp = new Float32Array(count * 4);   // centre.xyz, radius
  const aCompDir = new Float32Array(count * 4); // dir.xyz (or link target), kind (0 shell, 1 noise, 2 link)
  const aNetA = new Float32Array(count * 4);   // A.xyz, kind (0 node shell, 1 edge)
  const aNetB = new Float32Array(count * 3);   // B.xyz (or shell dir)
  const aNetC = new Float32Array(count * 4);   // control.xyz, node radius / speed
  const aOne = new Float32Array(count * 3);
  const aDelay = new Float32Array(count * 3);
  const position = new Float32Array(count * 3);

  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const gauss3 = (k: number): V3 => [gauss() * k, gauss() * k, gauss() * k];
  const sphereDir = (): V3 => { const z = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [Math.cos(th) * r, Math.sin(th) * r, z]; };
  const compWeights = COMPONENTS.map(([, r], i) => (i === 4 ? 0 : r * r));
  const compTotal = compWeights.reduce((a, b) => a + b, 0);
  const pickComp = () => { let x = rnd() * compTotal; for (let i = 0; i < compWeights.length; i++) { x -= compWeights[i]; if (x <= 0) return i; } return 0; };
  const edgeLen = NET.edges.map(([a, b]) => len(sub(NET.nodes[a].p, NET.nodes[b].p)));
  const edgeTotal = edgeLen.reduce((a, b) => a + b, 0);
  const pickEdge = () => { let x = rnd() * edgeTotal; for (let i = 0; i < edgeLen.length; i++) { x -= edgeLen[i]; if (x <= 0) return i; } return 0; };

  const targetX: number[][] = [[], [], []];
  for (let i = 0; i < count; i++) {
    const r4 = [rnd(), rnd(), rnd(), rnd()];
    aRand.set(r4, i * 4);

    /* 01 — torus "0" with an amber core */
    const core = r4[0] < 0.0045;
    const u = rnd() * Math.PI * 2, v = rnd() * Math.PI * 2;
    const tube = core ? Math.pow(rnd(), 0.8) * 0.17 : 0.36 * Math.pow(rnd(), 2.0) * (rnd() < 0.5 ? -1 : 1) + (rnd() - 0.5) * 0.04;
    aZero.set([u, v, tube, core ? 1 : 0], i * 4);

    /* 02 — components */
    const roll = r4[1];
    if (core) {
      const [c, r] = COMPONENTS[4];
      aComp.set([...c, 1], i * 4); aCompDir.set([...gauss3(r * 0.4), 0], i * 4);
    } else if (roll < 0.24) {
      const d = sphereDir(), r = 2.2 + rnd() * 1.4;
      aComp.set([0, 0, 0, r], i * 4); aCompDir.set([d[0] * 1.15, d[1] * 0.8, d[2] * 0.9, 1], i * 4);
    } else if (roll < 0.36) {
      const [a, b] = LINKS[Math.floor(rnd() * LINKS.length)];
      aComp.set([...COMPONENTS[a][0], 0], i * 4); aCompDir.set([...COMPONENTS[b][0], 2], i * 4);
    } else {
      const k = pickComp();
      aComp.set([...COMPONENTS[k][0], 1], i * 4); aCompDir.set([...gauss3(COMPONENTS[k][1] * 0.42), 0], i * 4);
    }

    /* 03 — network */
    if (core || r4[2] < 0.32) {
      const n = core ? NET.nodes[NET.hub] : NET.nodes[Math.floor(rnd() * NET.nodes.length)];
      aNetA.set([...n.p, 0], i * 4); aNetB.set(gauss3(n.r * (core ? 0.5 : 0.8)), i * 3); aNetC.set([0, 0, 0, n.r], i * 4);
    } else {
      const [a, b] = NET.edges[pickEdge()], A = NET.nodes[a].p, B = NET.nodes[b].p;
      const m: V3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + (B[1] - A[1]) * 0.08, (A[2] + B[2]) / 2 + 0.16];
      aNetA.set([...A, 1], i * 4); aNetB.set(B, i * 3); aNetC.set([...m, 0.05 + rnd() * 0.05], i * 4);
    }

    /* 04 — the numeral: faces, walls, and extra weight on the silhouette edges */
    const s = r4[3];
    let o: V3;
    if (s < 0.42) {
      let x = 0, y = 0;
      do { x = -0.92 + rnd() * 1.78; y = -1.95 + rnd() * 3.9; } while (!inPoly(x, y));
      o = [x, y, (rnd() < 0.5 ? -1 : 1) * ONE_DEPTH / 2];
    } else if (s < 0.78) {
      const [x, y] = onPerimeter(rnd());
      o = [x, y, (rnd() - 0.5) * ONE_DEPTH];
    } else {
      const [x, y] = onPerimeter(rnd());
      o = [x, y, (rnd() < 0.5 ? -1 : 1) * ONE_DEPTH / 2];
    }
    aOne.set(o, i * 3);

    /* Where each particle arrives in the next form decides when it leaves: forms build up as a sweep. */
    const torusX = Math.cos(u) * 1.3;
    const compX = aCompDir[i * 4 + 3] === 1 ? aCompDir[i * 4] * aComp[i * 4 + 3] : aComp[i * 4];
    targetX[0].push(compX - torusX * 0.2);
    targetX[1].push(aNetA[i * 4 + 3] === 0 ? aNetA[i * 4] : aNetA[i * 4] + 0.7);
    targetX[2].push(-o[1]);
    position.set([0, 0, 0], i * 3);
  }
  for (let t = 0; t < 3; t++) {
    const xs = targetX[t], lo = Math.min(...xs), hi = Math.max(...xs);
    for (let i = 0; i < count; i++) aDelay[i * 3 + t] = 0.7 * ((xs[i] - lo) / (hi - lo || 1)) + 0.3 * aRand[i * 4 + 2];
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("aRand", new THREE.BufferAttribute(aRand, 4));
  g.setAttribute("aZero", new THREE.BufferAttribute(aZero, 4));
  g.setAttribute("aComp", new THREE.BufferAttribute(aComp, 4));
  g.setAttribute("aCompDir", new THREE.BufferAttribute(aCompDir, 4));
  g.setAttribute("aNetA", new THREE.BufferAttribute(aNetA, 4));
  g.setAttribute("aNetB", new THREE.BufferAttribute(aNetB, 3));
  g.setAttribute("aNetC", new THREE.BufferAttribute(aNetC, 4));
  g.setAttribute("aOne", new THREE.BufferAttribute(aOne, 3));
  g.setAttribute("aDelay", new THREE.BufferAttribute(aDelay, 3));
  return g;
}

/* ---------- shaders ---------- */

const vert = /* glsl */ `
  attribute vec4 aRand; attribute vec4 aZero; attribute vec4 aComp; attribute vec4 aCompDir;
  attribute vec4 aNetA; attribute vec3 aNetB; attribute vec4 aNetC; attribute vec3 aOne; attribute vec3 aDelay;
  uniform float uTime; uniform float uSeg; uniform float uT; uniform float uPx; uniform float uMotion;
  varying float vAlpha; varying float vHot; varying float vStar; varying float vFlare;

  const float PI = 3.14159265;
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  vec3 noise3(vec3 p, float t){
    return vec3(sin(p.y * 1.7 + t + aRand.x * 6.28), sin(p.z * 1.9 + t * 1.13 + aRand.y * 6.28), sin(p.x * 1.5 + t * 0.87 + aRand.z * 6.28));
  }
  /* Every form is a patch of night sky: mostly faint stars, a few bright ones. al is a density weight. */
  vec3 formZero(out float al){
    float u = aZero.x + uTime * (0.05 + aRand.w * 0.03) * uMotion;
    if (aZero.w > 0.5) {
      vec3 d = vec3(cos(aZero.y) * sin(u), sin(aZero.y) * sin(u), cos(u));
      al = 1.0; return d * aZero.z;
    }
    float r = aZero.z * cos(aZero.y);
    al = 1.0 - 0.6 * smoothstep(0.08, 0.36, abs(aZero.z));
    return vec3(cos(u) * (1.3 + r), sin(u) * (1.88 + r), aZero.z * sin(aZero.y) * 0.9);
  }
  vec3 formComp(out float al){
    float kind = aCompDir.w;
    if (kind < 0.5) {
      vec3 d = aCompDir.xyz;
      float spin = uTime * 0.12 * uMotion * (aComp.y > 0.0 ? 1.0 : -1.0);
      d.xz = rot(spin) * d.xz;
      al = 1.0; return aComp.xyz + d;
    }
    if (kind < 1.5) {
      vec3 p = aCompDir.xyz * aComp.w;
      p += noise3(p, uTime * 0.2) * 0.14 * uMotion;
      al = 0.4; return p;
    }
    /* constellation lines between the components: fine star dust drifting slowly along them */
    float t = fract(aRand.z + uTime * 0.025 * uMotion);
    vec3 p = mix(aComp.xyz, aCompDir.xyz, t) + (vec3(aRand.x, aRand.y, aRand.w) - 0.5) * 0.03;
    al = 0.55 * smoothstep(0.0, 0.18, t) * smoothstep(1.0, 0.82, t);
    return p;
  }
  vec3 formNet(out float al){
    if (aNetA.w < 0.5) { vec3 d = aNetB; d.xz = rot(uTime * 0.15 * uMotion) * d.xz; al = 1.0; return aNetA.xyz + d; }
    float t = fract(aRand.z + uTime * aNetC.w * uMotion);
    vec3 a = aNetA.xyz, b = aNetB, m = aNetC.xyz;
    vec3 p = mix(mix(a, m, t), mix(m, b, t), t) + (vec3(aRand.x, aRand.y, aRand.w) - 0.5) * 0.02;
    al = 0.42 * smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.88, t);
    return p;
  }
  vec3 formOne(out float al){
    vec3 p = aOne + noise3(aOne * 2.0, uTime * 0.4) * 0.01 * uMotion;
    bool edge = abs(abs(aOne.z) - ${(ONE_DEPTH / 2).toFixed(3)}) < 0.001;
    al = edge ? 1.0 : 0.7;
    return p;
  }
  vec3 formAt(float f, out float al){
    if (f < 0.5) return formZero(al);
    if (f < 1.5) return formComp(al);
    if (f < 2.5) return formNet(al);
    return formOne(al);
  }

  void main(){
    float aA, aB;
    vec3 from = formAt(uSeg, aA);
    vec3 to = formAt(uSeg + 1.0, aB);
    float delay = uSeg < 0.5 ? aDelay.x : uSeg < 1.5 ? aDelay.y : aDelay.z;
    float span = 0.45;
    float k = clamp((uT - delay * (1.0 - span)) / span, 0.0, 1.0);
    float e = k < 0.5 ? 4.0 * k * k * k : 1.0 - pow(-2.0 * k + 2.0, 3.0) / 2.0;
    float lift = sin(PI * e);
    vec3 p = mix(from, to, e);
    vec3 sw = normalize(vec3(aRand.x - 0.5, aRand.y - 0.5, aRand.z * 0.8 + 0.2));
    p += sw * distance(from, to) * 0.3 * lift;
    p += noise3(p * 1.3, uTime * 0.7) * 0.2 * lift;

    /* star classes: 3% bright stars with halo (a third with a cross flare), the rest faint points */
    bool core = aZero.w > 0.5;
    float bright = (aRand.w > 0.975 || core) ? 1.0 : 0.0;
    float mag = pow(aRand.y, 3.0);
    float twinkle = 0.72 + 0.28 * sin(uTime * (1.2 + aRand.x * 3.0) + aRand.z * 40.0) * uMotion;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = clamp(1.0 + (mv.z + 8.0) * 0.16, 0.45, 1.2);
    float base = bright > 0.5 ? (core ? 6.0 + aRand.x * 4.0 : 8.0 + mag * 7.0) : 0.55 + mag * 0.75;
    gl_PointSize = base * uPx * (8.0 / -mv.z);
    vStar = bright;
    vFlare = (bright > 0.5 && aRand.x > 0.55) ? 1.0 : 0.0;
    vHot = core ? 1.0 : 0.0;
    vAlpha = mix(aA, aB, e) * depth * (bright > 0.5 ? 1.0 : (0.3 + 0.55 * aRand.x) * twinkle);
  }`;

const frag = /* glsl */ `
  uniform vec3 uInk; uniform vec3 uAmber; varying float vAlpha; varying float vHot; varying float vStar; varying float vFlare;
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q);
    float a;
    if (vStar < 0.5) {
      a = 1.0 - smoothstep(0.3, 0.5, d);
    } else {
      float core = 1.0 - smoothstep(0.045, 0.075, d);
      float halo = exp(-d * d / 0.022) * 0.2;
      float flare = (exp(-abs(q.x) * 110.0) * exp(-abs(q.y) * 6.5) + exp(-abs(q.y) * 110.0) * exp(-abs(q.x) * 6.5)) * 0.75 * vFlare;
      a = max(core, halo + flare) * (1.0 - smoothstep(0.42, 0.5, d));
    }
    a *= vAlpha;
    if (a < 0.008) discard;
    gl_FragColor = vec4(mix(uInk, uAmber, vHot), a);
  }`;

/* Shader materials write their colour straight to the screen, so keep these in sRGB. */
const INK = new THREE.Color("#1a1713").convertLinearToSRGB();
const AMBER = new THREE.Color("#e8930c").convertLinearToSRGB();

/* Window-level pointer so the sculpture reacts even though the canvas never receives events. */
const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = -((e.clientY / window.innerHeight) * 2 - 1); }, { passive: true });
}

type Mode = "hero" | "story";
type FieldProps = { progress?: MutableRefObject<number>; reduced: boolean; count: number };

function Sculpture({ progress, reduced, count }: FieldProps) {
  const group = useRef<THREE.Group>(null);
  const res = useMemo(() => {
    const geometry = buildParticles(count);
    const material = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 }, uSeg: { value: 0 }, uT: { value: 0 }, uPx: { value: 3 }, uMotion: { value: reduced ? 0 : 1 },
        uInk: { value: INK.clone() }, uAmber: { value: AMBER.clone() },
      },
    });
    return { geometry, material };
  }, [count, reduced]);
  useEffect(() => () => { res.geometry.dispose(); res.material.dispose(); }, [res]);

  const sim = useRef({ scale: 1, rotY: 0, rotX: 0, p: 0 });

  useFrame((state, rawDt) => {
    const s = sim.current;
    const dt = Math.min(rawDt, 1 / 24);
    const time = reduced ? 0 : state.clock.elapsedTime;
    const target = clamp01(progress?.current ?? 0);
    s.p = reduced ? target : THREE.MathUtils.damp(s.p, target, 7, dt);
    const segF = s.p * 3;
    const seg = Math.min(2, Math.floor(segF));
    const local = segF - seg;
    const t = reduced ? (local < 0.5 ? 0 : 1) : smooth(0.12, 0.88, local);

    const u = res.material.uniforms;
    u.uTime.value = time; u.uSeg.value = seg; u.uT.value = t;

    const w = [0, 0, 0, 0]; w[seg] = 1 - t; w[seg + 1] = t;
    const vw = state.viewport.width, vh = state.viewport.height;
    let fit = 0;
    for (let f = 0; f < 4; f++) fit += w[f] * Math.min(1.15, (vw * 0.92) / EXTENTS[f][0], (vh * 0.9) / EXTENTS[f][1]);
    s.scale = reduced ? fit : THREE.MathUtils.damp(s.scale, fit, 6, dt);
    u.uPx.value = Math.min(state.size.height, state.size.width * 1.3) * 0.0046 * state.viewport.dpr * Math.sqrt(s.scale);

    if (group.current) {
      group.current.scale.setScalar(s.scale);
      /* Each form turns just enough to show it is a volume, never a flat picture. */
      const swing = [0.42, 0.3, 0.26, 0.5];
      let sw = 0; for (let f = 0; f < 4; f++) sw += w[f] * swing[f];
      const ty = reduced ? -0.28 : Math.sin(time * 0.22) * sw - 0.12 + pointer.x * 0.18;
      const tx = reduced ? 0.08 : Math.sin(time * 0.15) * 0.08 + 0.06 - pointer.y * 0.1;
      s.rotY = THREE.MathUtils.damp(s.rotY, ty, 2.2, dt);
      s.rotX = THREE.MathUtils.damp(s.rotX, tx, 2.2, dt);
      group.current.rotation.set(s.rotX, s.rotY, 0);
    }
  });

  return <group ref={group}><points geometry={res.geometry} material={res.material} frustumCulled={false} /></group>;
}

export default function ZeroOneScene({ progress, reduced = false }: { mode?: Mode; progress?: MutableRefObject<number>; reduced?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const small = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    setCount(small ? 5200 : 8500);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      {count > 0 && <Canvas
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 35 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        fallback={null}
        style={{ pointerEvents: "none" }}
      >
        <Sculpture progress={progress} reduced={reduced} count={count} />
      </Canvas>}
    </div>
  );
}
