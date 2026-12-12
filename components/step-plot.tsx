"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

/* FIG. 001 — the unit step response. A signal wanders around zero (potential, undefined),
   then a decision is made and the system rises to one, overshoots once and settles. */

const W = 640, H = 560;
const X0 = 72, X1 = 600, T0 = 236;          // plot left, right, moment of intent
const Y0 = 420, Y1 = 170;                    // value 0 and value 1
const ZETA = 0.5, WD = Math.sqrt(1 - ZETA * ZETA), T_SPAN = 12;

function prng(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type P = [number, number];
const POINTS: P[] = (() => {
  const rnd = prng(11);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const pts: P[] = [];
  for (let x = X0; x < T0; x += 3) {
    const k = (x - X0) / (T0 - X0);
    const settle = Math.min(1, (T0 - x) / 34);
    const n = (Math.sin(x * 0.071 + ph[0]) * 0.045 + Math.sin(x * 0.19 + ph[1]) * 0.03 + Math.sin(x * 0.43 + ph[2]) * 0.018 + (rnd() - 0.5) * 0.05) * (0.7 + 0.3 * Math.sin(k * 3.1)) * settle;
    pts.push([x, Y0 - n * (Y0 - Y1)]);
  }
  for (let x = T0; x <= X1 + 0.01; x += 2.5) {
    const t = ((x - T0) / (X1 - T0)) * T_SPAN;
    const y = 1 - Math.exp(-ZETA * t) * (Math.cos(WD * t) + (ZETA / WD) * Math.sin(WD * t));
    pts.push([x, Y0 - y * (Y0 - Y1)]);
  }
  return pts;
})();
const SPLIT = POINTS.findIndex((p) => p[0] >= T0);

const toD = (pts: P[]) => pts.length ? "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") : "";
const NOISE_D = toD(POINTS.slice(0, SPLIT + 1));
const RESP_D = toD(POINTS.slice(SPLIT));
const END = POINTS[POINTS.length - 1];

const easeInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

export default function StepPlot() {
  const noise = useRef<SVGPathElement>(null);
  const resp = useRef<SVGPathElement>(null);
  const pen = useRef<SVGGElement>(null);
  const [done, setDone] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = noise.current, r = resp.current, p = pen.current;
    if (!n || !r || !p) return;
    setDone(false);
    n.setAttribute("d", ""); r.setAttribute("d", "");
    p.style.opacity = "0";

    const delay = 750, dur = 2900;
    let raf = 0, start = 0;
    const frame = (now: number) => {
      if (!start) start = now;
      const k = Math.min(1, Math.max(0, (now - start - delay) / dur));
      const x = X0 + easeInOut(k) * (X1 - X0);
      let i = 0;
      while (i < POINTS.length - 1 && POINTS[i + 1][0] <= x) i++;
      const a = POINTS[i], b = POINTS[Math.min(i + 1, POINTS.length - 1)];
      const f = b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0;
      const head: P = [x, a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, f))];
      const drawn = [...POINTS.slice(0, i + 1), head];
      n.setAttribute("d", toD(drawn.slice(0, Math.min(drawn.length, SPLIT + 1))));
      r.setAttribute("d", drawn.length > SPLIT ? toD(drawn.slice(SPLIT)) : "");
      p.setAttribute("transform", `translate(${head[0].toFixed(1)} ${head[1].toFixed(1)})`);
      if (k > 0) p.style.opacity = "1";
      if (k < 1) raf = requestAnimationFrame(frame);
      else setDone(true);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const grid: ReactElement[] = [];
  for (let k = 0; k <= 12; k++) grid.push(<path key={`v${k}`} d={`M${X0 + k * 44} ${Y0}V${Y1 - 2 * ((Y0 - Y1) / 6)}`} />);
  for (let k = 0; k <= 8; k++) { const y = Y0 - k * ((Y0 - Y1) / 6); grid.push(<path key={`h${k}`} d={`M${X0} ${y.toFixed(1)}H${X1}`} />); }

  return (
    <div className={done ? "plot is-done" : "plot"}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <g className="plot-grid">{grid}</g>
        <g className="plot-axes">
          <path d={`M${X0} ${Y0 + 22}V${Y1 - 104}`} />
          <path d={`M${X0 - 6} ${Y1 - 96}L${X0} ${Y1 - 108}L${X0 + 6} ${Y1 - 96}`} />
          <path d={`M${X0 - 14} ${Y0}H${X1 + 22}`} />
          <path d={`M${X1 + 14} ${Y0 - 6}L${X1 + 26} ${Y0}L${X1 + 14} ${Y0 + 6}`} />
          {Array.from({ length: 13 }, (_, k) => <path key={k} d={`M${X0 + k * 44} ${Y0}v${k % 3 === 0 ? 10 : 5}`} />)}
          <path d={`M${X0 - 10} ${Y1}H${X0}`} />
        </g>
        <g className="plot-ref" data-intro>
          <path d={`M${X0} ${Y0}H${T0}V${Y1}H${X1}`} />
        </g>
        <path className="plot-mark" d={`M${T0} ${Y0 + 4}v14`} />
        <path ref={noise} className="plot-noise" d={NOISE_D} />
        <path ref={resp} className="plot-curve" d={RESP_D} />
        <g ref={pen} className="plot-pen" transform={`translate(${END[0]} ${END[1]})`}>
          <circle className="plot-pen-halo" r="15" />
          <circle className="plot-pen-dot" r="6" />
        </g>
      </svg>
      <div className="hero-art-label label-top" data-intro>FIG. 001 <span>—</span> INITIAL CONDITION</div>
      <div className="hero-art-label label-noise" data-intro>POTENTIAL / UNDEFINED</div>
      <div className="hero-core-inner" data-intro>02<span>/</span>1</div>
      <div className="hero-coordinates" data-intro>51° 11′ N<br />05° 46′ E</div>
    </div>
  );
}
