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

export type V3 = [number, number, number];
type Tri = [V3, V3, V3];
export const T = 240;
export const AMB = 1600;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export function prng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
const jitter = (p: V3, k: number): V3 => [
  p[0] + (hash(p[0], p[1], p[2]) - 0.5) * k,
  p[1] + (hash(p[1], p[2], p[0]) - 0.5) * k,
  p[2] + (hash(p[2], p[0], p[1]) - 0.5) * k,
];
const key = (p: V3) => `${p[0].toFixed(3)},${p[1].toFixed(3)},${p[2].toFixed(3)}`;
const centroid = (t: Tri): V3 => [
  (t[0][0] + t[1][0] + t[2][0]) / 3,
  (t[0][1] + t[1][1] + t[2][1]) / 3,
  (t[0][2] + t[1][2] + t[2][2]) / 3,
];

type Form = { tris: Tri[]; edge: number[]; face: number[]; dot: number[]; hot: number[] };
const emptyForm = (): Form => ({ tris: [], edge: [], face: [], dot: [], hot: [] });

/* Show a dot only the first time a vertex appears, so shared corners are not drawn six times over. */
function dedupeDots(f: Form, alpha: number, hot = 0) {
  const seen = new Set<string>();
  f.tris.forEach((t, i) =>
    t.forEach((p, c) => {
      const k = key(p),
        vis = f.edge[i * 3 + c] > 0 || f.edge[i * 3 + ((c + 2) % 3)] > 0;
      f.dot[i * 3 + c] = vis && !seen.has(k) ? alpha : 0;
      f.hot[i * 3 + c] = hot;
      if (vis) seen.add(k);
    })
  );
}

/* 01 — faceted ring: an elliptical torus, 20 × 6 quads, vertices nudged for a cut-stone look. */
function buildZero(): Form {
  const f = emptyForm(),
    U = 20,
    V = 6,
    a = 1.28,
    b = 1.86,
    r = 0.4;
  const vert = (i: number, j: number): V3 => {
    const u = (i / U) * Math.PI * 2,
      v = ((j + (i % 2) * 0.5) / V) * Math.PI * 2;
    const cx = Math.cos(u) * a,
      cy = Math.sin(u) * b;
    const nx = Math.cos(u) * b,
      ny = Math.sin(u) * a,
      nl = Math.hypot(nx, ny);
    return jitter(
      [cx + (nx / nl) * r * Math.cos(v), cy + (ny / nl) * r * Math.cos(v), r * Math.sin(v) * 0.9],
      0.07
    );
  };
  for (let i = 0; i < U; i++)
    for (let j = 0; j < V; j++) {
      const p00 = vert(i, j),
        p10 = vert((i + 1) % U, j),
        p11 = vert((i + 1) % U, (j + 1) % V),
        p01 = vert(i, (j + 1) % V);
      f.tris.push([p00, p10, p11], [p00, p11, p01]);
    }
  f.tris.forEach(() => {
    f.edge.push(0.8, 0.8, 0.8);
    f.face.push(0.75);
  });
  dedupeDots(f, 0.9);
  return f;
}

/* 04 — the numeral as three subdivided prisms: stem, base and flag. */
function prism(a0: V3[], a1: V3[], S: number, out: Tri[]) {
  const ring = (k: number) =>
    a0.map((p, e) =>
      jitter(
        [
          p[0] + ((a1[e][0] - p[0]) * k) / S,
          p[1] + ((a1[e][1] - p[1]) * k) / S,
          p[2] + ((a1[e][2] - p[2]) * k) / S,
        ],
        0.09
      )
    );
  for (let k = 0; k < S; k++) {
    const A = ring(k),
      B = ring(k + 1);
    for (let e = 0; e < 4; e++) {
      const n = (e + 1) % 4;
      out.push([A[e], A[n], B[n]], [A[e], B[n], B[e]]);
    }
  }
  const s0 = ring(0),
    s1 = ring(S);
  out.push([s0[0], s0[2], s0[1]], [s0[0], s0[3], s0[2]], [s1[0], s1[1], s1[2]], [s1[0], s1[2], s1[3]]);
}
function buildOne(): Form {
  const f = emptyForm(),
    d = 0.3;
  const q = (x0: number, y0: number, x1: number, y1: number): V3[] => [
    [x0, y0, -d],
    [x1, y1, -d],
    [x1, y1, d],
    [x0, y0, d],
  ];
  prism(q(-0.27, -1.56, 0.27, -1.56), q(-0.27, 1.96, 0.27, 1.96), 6, f.tris);
  prism(
    [
      [-0.88, -1.96, -d],
      [-0.88, -1.56, -d],
      [-0.88, -1.56, d],
      [-0.88, -1.96, d],
    ],
    [
      [0.88, -1.96, -d],
      [0.88, -1.56, -d],
      [0.88, -1.56, d],
      [0.88, -1.96, d],
    ],
    3,
    f.tris
  );
  prism(
    [
      [-0.94, 0.84, -d],
      [-0.94, 1.3, -d],
      [-0.94, 1.3, d],
      [-0.94, 0.84, d],
    ],
    [
      [-0.27, 1.38, -d],
      [-0.12, 1.96, -d],
      [-0.12, 1.96, d],
      [-0.27, 1.38, d],
    ],
    2,
    f.tris
  );
  const real = f.tris.length;
  while (f.tris.length < T) f.tris.push(f.tris[f.tris.length % real]);
  f.tris.forEach((_, i) => {
    const v = i < real ? 0.8 : 0;
    f.edge.push(v, v, v);
    f.face.push(i < real ? 0.7 : 0);
  });
  dedupeDots(f, 0.9);
  return f;
}

/* 03 — a triangulated hexagonal network; spare triangles stack onto it unseen or float as shards. */
function buildNet(): { form: Form; nodes: V3[] } {
  const rnd = prng(88),
    f = emptyForm(),
    n = 3,
    s = 0.64;
  const pos = (qq: number, rr: number): V3 => {
    const x = (qq + rr / 2) * s,
      y = rr * s * 0.866;
    return jitter([x, y, Math.sin(x * 1.4) * Math.cos(y * 1.1) * 0.35], 0.06);
  };
  const inside = (qq: number, rr: number) => Math.abs(qq) <= n && Math.abs(rr) <= n && Math.abs(qq + rr) <= n;
  const lattice: Tri[] = [],
    nodes: V3[] = [];
  for (let qq = -n; qq <= n; qq++)
    for (let rr = -n; rr <= n; rr++) {
      if (!inside(qq, rr)) continue;
      nodes.push(pos(qq, rr));
      if (inside(qq + 1, rr) && inside(qq, rr + 1))
        lattice.push([pos(qq, rr), pos(qq + 1, rr), pos(qq, rr + 1)]);
      if (inside(qq + 1, rr) && inside(qq + 1, rr + 1) && inside(qq, rr + 1))
        lattice.push([pos(qq + 1, rr), pos(qq + 1, rr + 1), pos(qq, rr + 1)]);
    }
  const FLOAT = 14;
  for (let i = 0; i < T; i++) {
    if (i < lattice.length) {
      f.tris.push(lattice[i]);
      f.edge.push(0.72, 0.72, 0.72);
      f.face.push(0);
    } else if (i < lattice.length + FLOAT) {
      const ang = rnd() * Math.PI * 2,
        rad = 2.25 + rnd() * 0.5,
        c: V3 = [Math.cos(ang) * rad * 1.05, Math.sin(ang) * rad * 0.82, (rnd() - 0.5) * 0.8];
      const sz = 0.13 + rnd() * 0.1,
        rot = rnd() * Math.PI * 2;
      const t: Tri = [0, 1, 2].map((k) => {
        const a = rot + (k * Math.PI * 2) / 3;
        return [c[0] + Math.cos(a) * sz, c[1] + Math.sin(a) * sz * 1.3, c[2]] as V3;
      }) as Tri;
      f.tris.push(t);
      f.edge.push(0.7, 0.7, 0.7);
      f.face.push(0.55);
    } else {
      f.tris.push(lattice[i % lattice.length]);
      f.edge.push(0, 0, 0);
      f.face.push(0);
    }
  }
  dedupeDots(f, 0.85, 1);
  for (let i = lattice.length; i < lattice.length + FLOAT; i++)
    for (let c = 0; c < 3; c++) {
      f.dot[i * 3 + c] = 0;
      f.hot[i * 3 + c] = 0;
    }
  return { form: f, nodes };
}

/* 02 — every facet of the ring flies outward and turns; some keep their face, some only one edge. */
function buildShards(zero: Form): Form {
  const rnd = prng(5),
    f = emptyForm();
  zero.tris.forEach((t) => {
    const c = centroid(t),
      push = 1.12 + rnd() * 0.55;
    const nc: V3 = [
      c[0] * push + (rnd() - 0.5) * 0.7,
      c[1] * push * 0.92 + (rnd() - 0.5) * 0.7,
      (rnd() - 0.5) * 1.8,
    ];
    const ax = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
      q = new THREE.Quaternion().setFromAxisAngle(ax, rnd() * Math.PI * 2);
    const sc = 0.9 + rnd() * 0.6;
    f.tris.push(
      t.map((p) => {
        const v = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2])
          .multiplyScalar(sc)
          .applyQuaternion(q);
        return [nc[0] + v.x, nc[1] + v.y, nc[2] + v.z] as V3;
      }) as Tri
    );
    const kind = rnd();
    if (kind < 0.32) {
      f.edge.push(0.85, 0.85, 0.85);
      f.face.push(0.75);
      f.dot.push(0, 0, 0);
    } else if (kind < 0.58) {
      f.edge.push(0.9, 0, 0);
      f.face.push(0);
      f.dot.push(0.9, 0.9, 0);
    } else {
      f.edge.push(0, 0, 0);
      f.face.push(0);
      f.dot.push(0, 0, 0);
    }
    f.hot.push(0, 0, 0);
  });
  return f;
}

function buildField() {
  const rnd = prng(2026);
  const zero = buildZero(),
    shards = buildShards(zero),
    { form: net, nodes } = buildNet(),
    one = buildOne();
  const forms = [zero, shards, net, one];
  const toArr = (fn: (f: Form) => number[]) => forms.map((f) => Float32Array.from(fn(f)));
  const pos = forms.map((f) => {
    const a = new Float32Array(T * 9);
    f.tris.forEach((t, i) => t.forEach((p, c) => a.set(p, i * 9 + c * 3)));
    return a;
  });
  /* when each triangle leaves: ring order, then left to right, then top down into the numeral */
  const delays = [0, 1, 2].map((k) => {
    const next = forms[k + 1],
      vals = next.tris.map((t) => {
        const c = centroid(t);
        return k === 0 ? Math.atan2(c[1], c[0]) : k === 1 ? c[0] : -c[1];
      });
    const lo = Math.min(...vals),
      hi = Math.max(...vals);
    return Float32Array.from(vals.map((v) => (0.7 * (v - lo)) / (hi - lo || 1) + 0.3 * rnd()));
  });
  const swirl = Array.from({ length: T }, () =>
    new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() * 0.8 + 0.2).normalize()
  );
  const axis = Array.from({ length: T }, () =>
    new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize()
  );

  /* amber dust: per particle, a ribbon index, phase and a little scatter */
  const amb = Array.from({ length: AMB }, () => ({
    k: Math.floor(rnd() * 3),
    u: rnd(),
    a: rnd(),
    b: rnd(),
    c: rnd(),
    node: Math.floor(rnd() * nodes.length),
    d: rnd(),
  }));
  return {
    pos,
    edge: toArr((f) => f.edge),
    face: toArr((f) => f.face),
    dot: toArr((f) => f.dot),
    hot: toArr((f) => f.hot),
    delays,
    swirl,
    axis,
    amb,
    nodes,
  };
}
export const FIELD = buildField();
export const EXTENTS: [number, number][] = [
  [5.2, 5.0],
  [6.9, 7.6],
  [6.0, 4.8],
  [3.2, 5.2],
];
