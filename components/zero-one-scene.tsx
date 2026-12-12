"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------------------------------------
   02/ONE node field. 72 nodes ("NODE FIELD / 072") travel through four forms:
   ZERO (a ring around one point of intent) → DECONSTRUCT (clusters, discarded noise)
   → CONNECT (a layered network with data pulses) → ONE (the numeral, drawn flag-to-base).
   Every transition is staggered per node and travels on a curved path, so the field
   unwinds, flows and draws itself rather than lerping as one rigid block.
------------------------------------------------------------------------------------------------- */

const N = 72;
const PULSES = 26;
const DUST = 150;
type V3 = [number, number, number];
type Edge = [number, number];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

function prng(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function samplePolyline(vertices: V3[], count: number): V3[] {
  const lengths = vertices.slice(0, -1).map((p, i) => Math.hypot(vertices[i + 1][0] - p[0], vertices[i + 1][1] - p[1], vertices[i + 1][2] - p[2]));
  const total = lengths.reduce((a, b) => a + b, 0);
  return Array.from({ length: count }, (_, i) => {
    let remaining = (i / (count - 1)) * total;
    for (let s = 0; s < lengths.length; s++) {
      if (remaining <= lengths[s] || s === lengths.length - 1) {
        const t = lengths[s] ? Math.min(1, remaining / lengths[s]) : 0;
        return [0, 1, 2].map((k) => vertices[s][k] + (vertices[s + 1][k] - vertices[s][k]) * t) as V3;
      }
      remaining -= lengths[s];
    }
    return vertices[vertices.length - 1];
  });
}

function buildField() {
  const rnd = prng(2026);

  /* ZERO — node 0 is the point of intent, 1..71 form the ring. */
  const zero: V3[] = [[0, 0, 0]];
  for (let i = 1; i < N; i++) {
    const a = Math.PI / 2 + ((i - 1) / (N - 1)) * Math.PI * 2;
    zero.push([Math.cos(a) * 1.32, Math.sin(a) * 1.9, 0]);
  }

  /* CLOUD — where the hero field assembles from. */
  const cloud: V3[] = zero.map(() => {
    const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), r = 3.6 + rnd() * 2.8;
    return [Math.sin(ph) * Math.cos(th) * r, Math.sin(ph) * Math.sin(th) * r * 0.75, Math.cos(ph) * r * 0.9 - 1] as V3;
  });

  /* DECONSTRUCT — four components; about a third of the signal is discarded. */
  const centers: V3[] = [[-1.25, 0.95, 0.35], [1.15, 1.05, -0.55], [1.25, -0.95, 0.4], [-1.05, -1.05, -0.35]];
  const cluster: number[] = [];
  const discarded: boolean[] = [];
  const scatter: V3[] = zero.map(([x, y], i) => {
    const ang = Math.atan2(y, x);
    const c = i === 0 ? 0 : (Math.floor(((ang + Math.PI * 2 - Math.PI / 4) % (Math.PI * 2)) / (Math.PI / 2)) + 1) % 4;
    cluster.push(c);
    const drop = i !== 0 && rnd() < 0.3;
    discarded.push(drop);
    if (drop) {
      const th = rnd() * Math.PI * 2, r = 2.05 + rnd() * 0.75;
      return [Math.cos(th) * r * 1.12, Math.sin(th) * r * 0.82, (rnd() - 0.5) * 2.2] as V3;
    }
    const r = 0.18 + Math.pow(rnd(), 0.7) * 0.52, th = rnd() * Math.PI * 2, ph = rnd() * Math.PI;
    const cc = centers[c];
    return [cc[0] + Math.cos(th) * Math.sin(ph) * r, cc[1] + Math.sin(th) * Math.sin(ph) * r, cc[2] + Math.cos(ph) * r * 0.8] as V3;
  });
  scatter[0] = [...centers[0]] as V3;

  const clusterEdges: Edge[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < N; i++) {
    if (discarded[i]) continue;
    const near = Array.from({ length: N }, (_, j) => j)
      .filter((j) => j !== i && !discarded[j] && cluster[j] === cluster[i])
      .sort((a, b) => dist(scatter[i], scatter[a]) - dist(scatter[i], scatter[b]))
      .slice(0, 2);
    for (const j of near) { const k = i < j ? `${i}-${j}` : `${j}-${i}`; if (!seen.has(k)) { seen.add(k); clusterEdges.push([i, j]); } }
  }

  /* CONNECT — a layered network. Nodes are assigned to layers by their scatter x so the flow is coherent. */
  const layers = [8, 12, 16, 16, 12, 8];
  const byX = Array.from({ length: N }, (_, i) => i).sort((a, b) => scatter[a][0] - scatter[b][0]);
  const network: V3[] = new Array(N);
  const layerOf: number[] = new Array(N);
  const layerNodes: number[][] = [];
  let k = 0;
  layers.forEach((count, l) => {
    const slice = byX.slice(k, k + count).sort((a, b) => scatter[b][1] - scatter[a][1]);
    layerNodes.push(slice);
    slice.forEach((idx, j) => {
      const y = ((count - 1) / 2 - j) * 0.245;
      network[idx] = [-2.0 + l * 0.8, y, -Math.cos(y * 0.7) * 0.2];
      layerOf[idx] = l;
    });
    k += count;
  });
  const netEdges: Edge[] = [];
  const out: number[][] = Array.from({ length: N }, () => []);
  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layerNodes[l]) {
      const next = layerNodes[l + 1];
      const sorted = [...next].sort((p, q) => Math.abs(network[p][1] - network[a][1]) - Math.abs(network[q][1] - network[a][1]));
      const targets = new Set<number>([sorted[0], sorted[1]]);
      targets.forEach((b) => { out[a].push(netEdges.length); netEdges.push([a, b]); });
    }
  }

  /* ONE — the numeral, sampled flag → stem → base. Nodes map onto the path top-down from the network. */
  const path = samplePolyline([[-0.72, 1.2, 0], [0.1, 1.92, 0], [0.1, -1.9, 0], [-0.72, -1.9, 0], [0.92, -1.9, 0]], N);
  const pathOrder = Array.from({ length: N }, (_, i) => i).sort((a, b) => (network[b][1] - network[a][1]) || (network[a][0] - network[b][0]));
  const one: V3[] = new Array(N);
  const pathPos: number[] = new Array(N);
  pathOrder.forEach((idx, slot) => { one[idx] = path[slot]; pathPos[idx] = slot / (N - 1); });
  const oneEdges: Edge[] = pathOrder.slice(0, -1).map((idx, s) => [idx, pathOrder[s + 1]]);

  const ringEdges: Edge[] = Array.from({ length: N - 1 }, (_, i) => [i + 1, i + 2 > N - 1 ? 1 : i + 2]);

  /* Per-transition stagger orders (0..1). */
  const delayRing = zero.map((_, i) => (i === 0 ? 0 : (i - 1) / (N - 2)));
  const delayLayer = layerOf.map((l) => (l / (layers.length - 1)) * 0.85 + rnd() * 0.15);
  const delayPath = pathPos.map((p) => p);
  const swirl: V3[] = zero.map(() => { const th = rnd() * Math.PI * 2; return [Math.cos(th) * 0.6, Math.sin(th) * 0.6, (rnd() - 0.35) * 1.6] as V3; });

  const sizes = {
    zero: zero.map((_, i) => (i === 0 ? 2.1 : 1)),
    scatter: discarded.map((d, i) => (i === 0 ? 1.7 : d ? 0.62 : 1.05)),
    network: zero.map((_, i) => (i === 0 ? 1.25 : 1)),
    one: zero.map(() => 1.08),
  };
  const alphas = {
    zero: zero.map(() => 1),
    scatter: discarded.map((d) => (d ? 0.26 : 1)),
    network: zero.map(() => 0.95),
    one: zero.map(() => 1),
  };

  return { cloud, forms: [zero, scatter, network, one], ringEdges, clusterEdges, netEdges, oneEdges, out, layerNodes, delays: [delayRing, delayLayer, delayPath], swirl, sizes, alphas, pathPos };
}
function dist(a: V3, b: V3) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }

const FIELD = buildField();
/* Approximate extents (with glow margin) used to fit each form into the canvas. */
const EXTENTS: [number, number][] = [[3.1, 4.3], [5.6, 4.6], [4.5, 4.3], [2.2, 4.3]];

/* --------------------------------------- shaders --------------------------------------------- */
const pointVert = /* glsl */ `
  attribute float aSize; attribute float aAlpha; attribute float aHot;
  uniform float uScale; varying float vAlpha; varying float vHot;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale * (8.0 / -mv.z);
    vAlpha = aAlpha; vHot = aHot;
  }`;
const pointFrag = /* glsl */ `
  /* Drawn on paper: a crisp dot, and for "hot" points (the point of intent, the pulses) an amber dot
     with a soft amber glow around it. */
  uniform vec3 uColor; uniform vec3 uHot; uniform float uGlow; varying float vAlpha; varying float vHot;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float dot = 1.0 - smoothstep(0.2, 0.25, d);
    float glow = 1.0 - smoothstep(0.0, 0.5, d); glow = glow * glow * (uGlow + vHot * 0.45);
    vec3 col = mix(uColor, uHot, vHot);
    float a = max(dot, glow) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uHot, col, dot), a);
  }`;
const lineVert = /* glsl */ `
  attribute float aAlpha; varying float vAlpha;
  void main(){ vAlpha = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const lineFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; varying float vAlpha;
  void main(){ gl_FragColor = vec4(uColor, vAlpha * uOpacity); }`;

/* Drawn on paper, like a technical drawing: ink dots and fine ink lines; amber marks what is alive. */
/* Shader materials write their colour straight to the screen, so keep these in sRGB. */
const INK = new THREE.Color("#1a1713").convertLinearToSRGB();
const AMBER = new THREE.Color("#f5a524").convertLinearToSRGB();

function pointMaterial(color: THREE.Color = INK, glow = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: pointVert, fragmentShader: pointFrag, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uScale: { value: 18 }, uColor: { value: color.clone() }, uHot: { value: AMBER.clone() }, uGlow: { value: glow } },
  });
}
function lineMaterial(opacity: number) {
  return new THREE.ShaderMaterial({
    vertexShader: lineVert, fragmentShader: lineFrag, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uColor: { value: INK.clone() }, uOpacity: { value: opacity } },
  });
}
function lineGeometry(edges: Edge[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(edges.length * 2), 1));
  return g;
}
function pointGeometry(count: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(count), 1));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(count), 1));
  g.setAttribute("aHot", new THREE.BufferAttribute(new Float32Array(count), 1));
  return g;
}

/* Window-level pointer so the field reacts even though the canvas never receives events. */
const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => { pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = -((e.clientY / window.innerHeight) * 2 - 1); }, { passive: true });
}

type Mode = "hero" | "story";
type FieldProps = { mode: Mode; progress?: MutableRefObject<number>; reduced: boolean };

function Field({ mode, progress, reduced }: FieldProps) {
  const group = useRef<THREE.Group>(null);
  const dustGroup = useRef<THREE.Group>(null);

  const res = useMemo(() => {
    const nodes = pointGeometry(N), pulses = pointGeometry(PULSES), dust = pointGeometry(DUST);
    const rnd = prng(7);
    const dp = dust.getAttribute("position").array as Float32Array, ds = dust.getAttribute("aSize").array as Float32Array, da = dust.getAttribute("aAlpha").array as Float32Array;
    for (let i = 0; i < DUST; i++) { dp[i * 3] = (rnd() - 0.5) * 13; dp[i * 3 + 1] = (rnd() - 0.5) * 8; dp[i * 3 + 2] = -1.5 - rnd() * 6; ds[i] = 0.26 + rnd() * 0.3; da[i] = 0.06 + rnd() * 0.12; }
    (nodes.getAttribute("aHot").array as Float32Array)[0] = 1;
    return {
      nodes, pulses, dust,
      ring: lineGeometry(FIELD.ringEdges), cluster: lineGeometry(FIELD.clusterEdges), net: lineGeometry(FIELD.netEdges), one: lineGeometry(FIELD.oneEdges),
      nodeMat: pointMaterial(), pulseMat: pointMaterial(AMBER, 0.3), dustMat: pointMaterial(),
      ringMat: lineMaterial(0.42), clusterMat: lineMaterial(0.3), netMat: lineMaterial(0.2), oneMat: lineMaterial(0.55),
    };
  }, []);
  useEffect(() => () => { Object.values(res).forEach((r) => (r as { dispose?: () => void }).dispose?.()); }, [res]);

  /* Simulation state. */
  const sim = useRef({
    cur: (mode === "hero" && !reduced ? FIELD.cloud : FIELD.forms[0]).map((p) => [...p] as V3),
    pres: [new Float32Array(N).fill(mode === "hero" && !reduced ? 0 : 1), new Float32Array(N), new Float32Array(N), new Float32Array(N)],
    size: new Float32Array(N).fill(1), alpha: new Float32Array(N).fill(1),
    start: -1, scale: 1, rotY: 0, rotX: 0,
    pulses: Array.from({ length: PULSES }, (_, i) => ({ edge: (i * 7) % FIELD.netEdges.length, t: (i * 0.37) % 1, speed: 0.55 + ((i * 13) % 7) / 14 })),
  });

  useFrame((state, rawDt) => {
    const s = sim.current;
    const dt = Math.min(rawDt, 1 / 24);
    const time = state.clock.elapsedTime;
    if (s.start < 0) s.start = time;
    const { forms, delays, swirl, sizes, alphas } = FIELD;
    const formWeights = [0, 0, 0, 0];
    const sizeSets = [sizes.zero, sizes.scatter, sizes.network, sizes.one];
    const alphaSets = [alphas.zero, alphas.scatter, alphas.network, alphas.one];

    const place = (i: number, from: V3, to: V3, e: number, out: V3) => {
      const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2, mz = (from[2] + to[2]) / 2;
      const d = dist(from, to) * 0.42, w = swirl[i];
      const cx = mx + w[0] * d, cy = my + w[1] * d, cz = mz + w[2] * d;
      const u = 1 - e;
      out[0] = u * u * from[0] + 2 * u * e * cx + e * e * to[0];
      out[1] = u * u * from[1] + 2 * u * e * cy + e * e * to[1];
      out[2] = u * u * from[2] + 2 * u * e * cz + e * e * to[2];
    };
    const target: V3 = [0, 0, 0];

    if (mode === "hero") {
      const ip = reduced ? 1 : clamp01((time - s.start - 0.25) / 2.8);
      formWeights[0] = 1;
      for (let i = 0; i < N; i++) {
        const local = reduced ? 1 : clamp01((ip - FIELD.delays[0][i] * 0.42) / 0.58);
        const e = easeOutExpo(local);
        place(i, FIELD.cloud[i], forms[0][i], e, target);
        const breathe = reduced ? 0 : Math.sin(time * 0.9 + i * 0.33) * 0.014 * e;
        s.cur[i][0] = target[0] * (1 + breathe); s.cur[i][1] = target[1] * (1 + breathe); s.cur[i][2] = target[2];
        s.pres[0][i] = e;
        const heart = i === 0 && !reduced ? 1 + Math.sin(time * 2.1) * 0.18 : 1;
        s.size[i] = sizes.zero[i] * heart * (0.55 + 0.45 * e);
        s.alpha[i] = 0.25 + 0.75 * e;
      }
    } else {
      const p = clamp01(progress?.current ?? 0);
      const segF = p * 3;
      const seg = Math.min(2, Math.floor(segF));
      const local = segF - seg;
      const t = reduced ? (local < 0.5 ? 0 : 1) : smooth(0.16, 0.84, local);
      formWeights[seg] = 1 - t; formWeights[seg + 1] = t;
      const from = forms[seg], to = forms[seg + 1], delay = delays[seg];
      const span = 0.5;
      for (let i = 0; i < N; i++) {
        const e = reduced ? t : easeInOut(clamp01((t - delay[i] * (1 - span)) / span));
        place(i, from[i], to[i], e, target);
        const lambda = reduced ? 1000 : 9;
        for (let c = 0; c < 3; c++) s.cur[i][c] = THREE.MathUtils.damp(s.cur[i][c], target[c], lambda, dt);
        for (let f = 0; f < 4; f++) s.pres[f][i] = f === seg ? 1 - e : f === seg + 1 ? e : 0;
        let sz = sizeSets[seg][i] * (1 - e) + sizeSets[seg + 1][i] * e;
        const al = alphaSets[seg][i] * (1 - e) + alphaSets[seg + 1][i] * e;
        if (i === 0) sz *= 1 + Math.sin(time * 2.1) * 0.12 * s.pres[0][i];
        /* "ONE": a current runs through the product, flag to base. */
        if (!reduced && s.pres[3][i] > 0) {
          const wave = (time * 0.22) % 1.35 - 0.15;
          sz *= 1 + 0.75 * s.pres[3][i] * Math.exp(-Math.pow(FIELD.pathPos[i] - wave, 2) / 0.0035);
        }
        s.size[i] = sz; s.alpha[i] = al;
      }
    }

    /* Nodes → GPU. */
    const np = res.nodes.getAttribute("position") as THREE.BufferAttribute, ns = res.nodes.getAttribute("aSize") as THREE.BufferAttribute, na = res.nodes.getAttribute("aAlpha") as THREE.BufferAttribute;
    const npa = np.array as Float32Array, nsa = ns.array as Float32Array, naa = na.array as Float32Array;
    for (let i = 0; i < N; i++) { npa[i * 3] = s.cur[i][0]; npa[i * 3 + 1] = s.cur[i][1]; npa[i * 3 + 2] = s.cur[i][2]; nsa[i] = s.size[i]; naa[i] = s.alpha[i]; }
    np.needsUpdate = ns.needsUpdate = na.needsUpdate = true;

    /* Edges: each edge appears only once both of its nodes have arrived in that form. */
    const writeEdges = (geo: THREE.BufferGeometry, edges: Edge[], pres: Float32Array) => {
      const pos = geo.getAttribute("position") as THREE.BufferAttribute, al = geo.getAttribute("aAlpha") as THREE.BufferAttribute;
      const pa = pos.array as Float32Array, aa = al.array as Float32Array;
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e], o = e * 6, A = s.cur[a], B = s.cur[b];
        pa[o] = A[0]; pa[o + 1] = A[1]; pa[o + 2] = A[2]; pa[o + 3] = B[0]; pa[o + 4] = B[1]; pa[o + 5] = B[2];
        const v = Math.pow(Math.min(pres[a], pres[b]), 3);
        aa[e * 2] = v; aa[e * 2 + 1] = v;
      }
      pos.needsUpdate = al.needsUpdate = true;
    };
    writeEdges(res.ring, FIELD.ringEdges, s.pres[0]);
    if (mode === "story") {
      writeEdges(res.cluster, FIELD.clusterEdges, s.pres[1]);
      writeEdges(res.net, FIELD.netEdges, s.pres[2]);
      writeEdges(res.one, FIELD.oneEdges, s.pres[3]);

      /* Data pulses travel layer to layer through the network. */
      const pp = res.pulses.getAttribute("position") as THREE.BufferAttribute, ps = res.pulses.getAttribute("aSize") as THREE.BufferAttribute, pa = res.pulses.getAttribute("aAlpha") as THREE.BufferAttribute;
      const ppa = pp.array as Float32Array, psa = ps.array as Float32Array, paa = pa.array as Float32Array;
      for (let k = 0; k < PULSES; k++) {
        const pl = s.pulses[k];
        if (!reduced) pl.t += dt * pl.speed;
        if (pl.t >= 1) {
          pl.t -= 1;
          const b = FIELD.netEdges[pl.edge][1];
          const nexts = FIELD.out[b];
          if (nexts.length) pl.edge = nexts[Math.floor(Math.random() * nexts.length)];
          else { const start = FIELD.layerNodes[0][Math.floor(Math.random() * FIELD.layerNodes[0].length)]; pl.edge = FIELD.out[start][Math.floor(Math.random() * FIELD.out[start].length)]; }
        }
        const [a, b] = FIELD.netEdges[pl.edge];
        const A = s.cur[a], B = s.cur[b];
        ppa[k * 3] = A[0] + (B[0] - A[0]) * pl.t; ppa[k * 3 + 1] = A[1] + (B[1] - A[1]) * pl.t; ppa[k * 3 + 2] = A[2] + (B[2] - A[2]) * pl.t;
        psa[k] = 0.8;
        paa[k] = reduced ? 0 : Math.pow(Math.min(s.pres[2][a], s.pres[2][b]), 4) * Math.sin(Math.PI * pl.t) * 0.95;
      }
      pp.needsUpdate = ps.needsUpdate = pa.needsUpdate = true;
    }

    /* Fit the blended form into whatever box the canvas has. */
    const vw = state.viewport.width, vh = state.viewport.height;
    let fit = 0;
    for (let f = 0; f < 4; f++) fit += formWeights[f] * Math.min(1.12, (vw * 0.92) / EXTENTS[f][0], (vh * 0.9) / EXTENTS[f][1]);
    s.scale = reduced ? fit : THREE.MathUtils.damp(s.scale, fit, 6, dt);

    const px = Math.min(state.size.height, state.size.width * 1.25) * 0.028 * Math.min(state.viewport.dpr, 2);
    res.nodeMat.uniforms.uScale.value = px * s.scale;
    res.pulseMat.uniforms.uScale.value = px * s.scale;
    res.dustMat.uniforms.uScale.value = px * 0.9;

    if (group.current) {
      group.current.scale.setScalar(s.scale);
      let ty: number, tx: number;
      if (mode === "hero") {
        ty = reduced ? 0 : Math.sin(time * 0.23) * 0.34 + pointer.x * 0.28;
        tx = reduced ? 0 : Math.sin(time * 0.17) * 0.07 - pointer.y * 0.16;
      } else {
        const sc = formWeights[1], nw = formWeights[2];
        ty = reduced ? 0 : sc * Math.sin(time * 0.21) * 0.5 - nw * 0.08 + pointer.x * 0.14;
        tx = reduced ? 0 : sc * 0.12 + nw * 0.03 - pointer.y * 0.08;
      }
      s.rotY = THREE.MathUtils.damp(s.rotY, ty, 2.4, dt);
      s.rotX = THREE.MathUtils.damp(s.rotX, tx, 2.4, dt);
      group.current.rotation.set(s.rotX, s.rotY, 0);
    }
    if (dustGroup.current && !reduced) {
      dustGroup.current.rotation.y = time * 0.012 + pointer.x * 0.05;
      dustGroup.current.position.x = pointer.x * -0.18;
      dustGroup.current.position.y = pointer.y * -0.12;
    }
  });

  return (
    <>
      <group ref={dustGroup}><points geometry={res.dust} material={res.dustMat} frustumCulled={false} /></group>
      <group ref={group}>
        <lineSegments geometry={res.ring} material={res.ringMat} frustumCulled={false} />
        {mode === "story" && <>
          <lineSegments geometry={res.cluster} material={res.clusterMat} frustumCulled={false} />
          <lineSegments geometry={res.net} material={res.netMat} frustumCulled={false} />
          <lineSegments geometry={res.one} material={res.oneMat} frustumCulled={false} />
          <points geometry={res.pulses} material={res.pulseMat} frustumCulled={false} />
        </>}
        <points geometry={res.nodes} material={res.nodeMat} frustumCulled={false} />
      </group>
    </>
  );
}

export default function ZeroOneScene({ mode = "story", progress, reduced = false }: { mode?: Mode; progress?: MutableRefObject<number>; reduced?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 35 }}
        dpr={[1, 1.75]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        fallback={null}
        style={{ pointerEvents: "none" }}
      >
        <Field mode={mode} progress={progress} reduced={reduced} />
      </Canvas>
    </div>
  );
}
