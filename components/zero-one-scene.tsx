"use client";

import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { AMB, EXTENTS, FIELD, T, clamp01, easeInOut, prng, smooth, type V3 } from "@/lib/field-geometry";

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
const LIGHT = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();
const INK = new THREE.Color("#1a1713").convertLinearToSRGB();
const AMBER = new THREE.Color("#ef8a1c").convertLinearToSRGB();

function geo(count: number, attrs: [string, number][]) {
  const g = new THREE.BufferGeometry();
  attrs.forEach(([n, s]) =>
    g.setAttribute(
      n,
      new THREE.BufferAttribute(new Float32Array(count * s), s).setUsage(THREE.DynamicDrawUsage)
    )
  );
  return g;
}
const mat = (vertexShader: string, fragmentShader: string, color: THREE.Color) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: { uScale: { value: 3 }, uColor: { value: color.clone() }, uHot: { value: AMBER.clone() } },
  });

type SceneProps = {
  progress: MutableRefObject<number>;
  active: boolean;
  compact: boolean;
  onReady: () => void;
};

function Sculpture({
  progress,
  active,
  stipple,
  onReady,
}: Omit<SceneProps, "compact"> & { stipple: number }) {
  const pointer = useRef({ x: 0, y: 0, velocity: 0 });
  const ready = useRef(false);
  useEffect(() => {
    if (!active || !matchMedia("(pointer: fine)").matches) return;
    let last = 0;
    const move = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth) * 2 - 1;
      const y = 1 - (event.clientY / window.innerHeight) * 2;
      const dt = Math.max(16, event.timeStamp - last);
      pointer.current.velocity = Math.min(
        1,
        (Math.hypot(x - pointer.current.x, y - pointer.current.y) * 160) / dt
      );
      pointer.current.x = x;
      pointer.current.y = y;
      last = event.timeStamp;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [active]);
  const particleCount = stipple < 32 ? Math.floor(AMB / 3) : AMB;
  const group = useRef<THREE.Group>(null);
  const res = useMemo(() => {
    const rnd = prng(41);
    const bary = new Float32Array(T * stipple * 3),
      shade = new Float32Array(T * stipple);
    for (let i = 0; i < T * stipple; i++) {
      let a = rnd(),
        b = rnd();
      if (a + b > 1) {
        a = 1 - a;
        b = 1 - b;
      }
      bary.set([1 - a - b, a, b], i * 3);
      shade[i] = 0.35 + 0.65 * rnd();
    }
    return {
      lines: geo(T * 6, [
        ["position", 3],
        ["aAlpha", 1],
      ]),
      dots: geo(T * 3, [
        ["position", 3],
        ["aSize", 1],
        ["aAlpha", 1],
        ["aHot", 1],
      ]),
      stip: geo(T * stipple, [
        ["position", 3],
        ["aSize", 1],
        ["aAlpha", 1],
        ["aHot", 1],
      ]),
      amber: geo(particleCount, [
        ["position", 3],
        ["aSize", 1],
        ["aAlpha", 1],
        ["aHot", 1],
      ]),
      lineMat: mat(lineVert, lineFrag, INK),
      dotMat: mat(pointVert, dotFrag, INK),
      stipMat: mat(pointVert, softFrag, INK),
      ambMat: mat(pointVert, softFrag, AMBER),
      bary,
      shade,
    };
  }, [stipple, particleCount]);
  useEffect(
    () => () => {
      Object.values(res).forEach((r) => (r as { dispose?: () => void }).dispose?.());
    },
    [res]
  );

  const sim = useRef({ p: 0, scale: 1, rotY: 0, rotX: 0, cur: new Float32Array(T * 9), init: false });
  const tmp = useMemo(
    () => ({
      from: sample(),
      to: sample(),
      c: new THREE.Vector3(),
      v: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      a: [0, 0, 0] as V3,
      b: [0, 0, 0] as V3,
      n: new THREE.Vector3(),
      e1: new THREE.Vector3(),
      e2: new THREE.Vector3(),
      view: new THREE.Vector3(),
      qi: new THREE.Quaternion(),
    }),
    []
  );

  useFrame((state, rawDt) => {
    const s = sim.current,
      dt = Math.min(rawDt, 1 / 24),
      time = state.clock.elapsedTime;
    const target = clamp01(progress.current);
    s.p = !s.init ? target : THREE.MathUtils.damp(s.p, target, 7, dt);
    const segF = s.p * 3,
      seg = Math.min(2, Math.floor(segF)),
      local = segF - seg;
    const t = smooth(0.12, 0.88, local);
    const F = FIELD,
      A = F.pos[seg],
      B = F.pos[seg + 1],
      delay = F.delays[seg],
      span = 0.5;
    pointer.current.velocity *= Math.exp(-dt * 4);

    const lp = res.lines.getAttribute("position").array as Float32Array,
      la = res.lines.getAttribute("aAlpha").array as Float32Array;
    const dp = res.dots.getAttribute("position").array as Float32Array,
      ds = res.dots.getAttribute("aSize").array as Float32Array,
      da = res.dots.getAttribute("aAlpha").array as Float32Array,
      dh = res.dots.getAttribute("aHot").array as Float32Array;
    const sp = res.stip.getAttribute("position").array as Float32Array,
      ss = res.stip.getAttribute("aSize").array as Float32Array,
      sa = res.stip.getAttribute("aAlpha").array as Float32Array;
    const K = stipple;
    const view = tmp.view.set(0, 0, 1);
    if (group.current) view.applyQuaternion(tmp.qi.copy(group.current.quaternion).invert());

    for (let i = 0; i < T; i++) {
      const e = easeInOut(clamp01((t - delay[i] * (1 - span)) / span));
      const lift = Math.sin(Math.PI * e);
      /* centroids, travelling on an arc */
      const ca = tmp.a,
        cb = tmp.b;
      for (let k = 0; k < 3; k++) {
        ca[k] = (A[i * 9 + k] + A[i * 9 + 3 + k] + A[i * 9 + 6 + k]) / 3;
        cb[k] = (B[i * 9 + k] + B[i * 9 + 3 + k] + B[i * 9 + 6 + k]) / 3;
      }
      const dist = Math.hypot(cb[0] - ca[0], cb[1] - ca[1], cb[2] - ca[2]);
      const w = F.swirl[i];
      tmp.c.set(
        ca[0] + (cb[0] - ca[0]) * e + w.x * dist * 0.35 * lift,
        ca[1] + (cb[1] - ca[1]) * e + w.y * dist * 0.35 * lift,
        ca[2] + (cb[2] - ca[2]) * e + w.z * dist * 0.35 * lift
      );
      tmp.q.setFromAxisAngle(F.axis[i], lift * 2.2);
      for (let c = 0; c < 3; c++) {
        const o = i * 9 + c * 3;
        tmp.v
          .set(
            (A[o] - ca[0]) * (1 - e) + (B[o] - cb[0]) * e,
            (A[o + 1] - ca[1]) * (1 - e) + (B[o + 1] - cb[1]) * e,
            (A[o + 2] - ca[2]) * (1 - e) + (B[o + 2] - cb[2]) * e
          )
          .applyQuaternion(tmp.q);
        const wob = Math.sin(time * 0.8 + i * 0.7 + c) * 0.006;
        s.cur[o] = tmp.c.x + tmp.v.x + wob;
        s.cur[o + 1] = tmp.c.y + tmp.v.y + wob;
        s.cur[o + 2] = tmp.c.z + tmp.v.z;
      }
      const mixA = (arr: Float32Array[], j: number) => arr[seg][j] * (1 - e) + arr[seg + 1][j] * e;
      const P = s.cur,
        o = i * 9;
      /* stippled face, shaded by how it faces the light */
      const face = mixA(F.face, i);
      tmp.e1.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
      tmp.e2.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]);
      tmp.n.crossVectors(tmp.e1, tmp.e2).normalize();
      const lit = 0.3 + 0.7 * Math.abs(tmp.n.dot(LIGHT));
      /* back facets fade, so the solid reads as a shell rather than a cage */
      const facing = tmp.n.dot(view),
        back = smooth(-0.15, 0.25, facing) * 0.72 + 0.28;
      /* edges and corner dots */
      for (let c = 0; c < 3; c++) {
        const n = (c + 1) % 3,
          lo = (i * 3 + c) * 6,
          al = mixA(F.edge, i * 3 + c) * back;
        lp[lo] = P[o + c * 3];
        lp[lo + 1] = P[o + c * 3 + 1];
        lp[lo + 2] = P[o + c * 3 + 2];
        lp[lo + 3] = P[o + n * 3];
        lp[lo + 4] = P[o + n * 3 + 1];
        lp[lo + 5] = P[o + n * 3 + 2];
        la[(i * 3 + c) * 2] = al;
        la[(i * 3 + c) * 2 + 1] = al;
        const di = i * 3 + c,
          hot = mixA(F.hot, di);
        dp[di * 3] = P[o + c * 3];
        dp[di * 3 + 1] = P[o + c * 3 + 1];
        dp[di * 3 + 2] = P[o + c * 3 + 2];
        da[di] = mixA(F.dot, di) * (hot > 0.5 ? 0.75 + 0.25 * Math.sin(time * 1.7 + di) : 1);
        dh[di] = hot;
        ds[di] = 1.0;
      }
      for (let k = 0; k < K; k++) {
        const j = i * K + k,
          b0 = res.bary[j * 3],
          b1 = res.bary[j * 3 + 1],
          b2 = res.bary[j * 3 + 2];
        sp[j * 3] = P[o] * b0 + P[o + 3] * b1 + P[o + 6] * b2;
        sp[j * 3 + 1] = P[o + 1] * b0 + P[o + 4] * b1 + P[o + 7] * b2;
        sp[j * 3 + 2] = P[o + 2] * b0 + P[o + 5] * b1 + P[o + 8] * b2;
        sa[j] = face * (1.2 - lit) * res.shade[j] * back;
        ss[j] = 0.62;
      }
    }

    /* amber dust */
    const ap = res.amber.getAttribute("position").array as Float32Array,
      as = res.amber.getAttribute("aSize").array as Float32Array,
      aa = res.amber.getAttribute("aAlpha").array as Float32Array;
    const { from, to } = tmp;
    for (let k = 0; k < particleCount; k++) {
      const p = F.amb[k];
      const e = easeInOut(clamp01((t - p.d * 0.5) / 0.5));
      amberAt(seg, p, time, from);
      amberAt(seg + 1, p, time, to);
      const lift = Math.sin(Math.PI * e);
      for (let c = 0; c < 3; c++)
        ap[k * 3 + c] =
          from.position[c] + (to.position[c] - from.position[c]) * e + (c === 2 ? lift * 0.6 : 0);
      aa[k] = (from.alpha * (1 - e) + to.alpha * e) * (0.75 + 0.25 * Math.sin(time * 2 + k));
      as[k] = from.size * (1 - e) + to.size * e;
    }

    for (const g of [res.lines, res.dots, res.stip, res.amber])
      for (const n of Object.keys(g.attributes)) g.getAttribute(n).needsUpdate = true;
    s.init = true;
    if (!ready.current) {
      ready.current = true;
      onReady();
    }

    const wts = [0, 0, 0, 0];
    wts[seg] = 1 - t;
    wts[seg + 1] = t;
    const vw = state.viewport.width,
      vh = state.viewport.height;
    let fit = 0;
    for (let f = 0; f < 4; f++)
      fit += wts[f] * Math.min(1.15, (vw * 0.92) / EXTENTS[f][0], (vh * 0.9) / EXTENTS[f][1]);
    s.scale = THREE.MathUtils.damp(s.scale, fit, 6, dt);
    const px =
      Math.min(state.size.height, state.size.width * 1.3) * 0.0062 * state.viewport.dpr * Math.sqrt(s.scale);
    res.dotMat.uniforms.uScale.value = px;
    res.stipMat.uniforms.uScale.value = px;
    res.ambMat.uniforms.uScale.value = px;

    if (group.current) {
      group.current.scale.setScalar(s.scale);
      const swing = [0.34, 0.22, 0.24, 0.42];
      let sw = 0;
      for (let f = 0; f < 4; f++) sw += wts[f] * swing[f];
      const ty =
        Math.sin(time * 0.2) * sw - 0.1 + pointer.current.x * (0.16 + pointer.current.velocity * 0.15);
      const tx = Math.sin(time * 0.14) * 0.07 + 0.08 - pointer.current.y * 0.1;
      s.rotY = THREE.MathUtils.damp(s.rotY, ty, 2.2, dt);
      s.rotX = THREE.MathUtils.damp(s.rotX, tx, 2.2, dt);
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

export default function ZeroOneScene({ progress, active, compact, onReady }: SceneProps) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 8], fov: 35 }}
      dpr={[1, compact ? 1.25 : 2]}
      gl={{ alpha: true, antialias: !compact, powerPreference: "low-power" }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      style={{ pointerEvents: "none" }}
    >
      <Sculpture progress={progress} active={active} onReady={onReady} stipple={compact ? 24 : 56} />
    </Canvas>
  );
}
