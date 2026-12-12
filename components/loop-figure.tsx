"use client";

import { useEffect, useRef, useState } from "react";

/* 06 / OPEN THE LOOP — a feedback loop with an open switch. A signal runs through the system
   and waits at the gap. Pointing at the call to action closes the switch and the loop runs. */

const TRACK = "M8 110H480V236H96V110";
const TRACK_LEN = 472 + 126 + 384 + 126;   // 1108
const LOOP_START = 88;                       // the summing junction
const CONTACT = 472 + 126 + 180;             // switch contact, x = 300 on the return path
const BLOCK: [number, number] = [190, 360];  // the dot passes behind the system block
const SPEED = 300;

function pointAt(s: number): [number, number] {
  if (s <= 472) return [8 + s, 110];
  if (s <= 598) return [480, 110 + (s - 472)];
  if (s <= 982) return [480 - (s - 598), 236];
  return [96, 236 - (s - 982)];
}

export default function LoopFigure({ triggerId }: { triggerId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const dot = useRef<SVGGElement>(null);
  const [closed, setClosed] = useState(false);
  const closedRef = useRef(false);

  useEffect(() => {
    const el = host.current, d = dot.current, cta = document.getElementById(triggerId);
    if (!el || !d) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover)").matches;
    const set = (v: boolean) => { closedRef.current = v; setClosed(v); };

    const open = () => set(false), close = () => set(true);
    if (cta) {
      cta.addEventListener("pointerenter", close); cta.addEventListener("pointerleave", open);
      cta.addEventListener("focus", close); cta.addEventListener("blur", open);
    }
    const place = (s: number) => {
      const [x, y] = pointAt(s);
      d.setAttribute("transform", `translate(${x} ${y})`);
      d.style.opacity = x > BLOCK[0] + 4 && x < BLOCK[1] - 4 && y === 110 ? "0" : "1";
    };
    if (reduced) { place(CONTACT); return () => cleanup(); }

    let s = 0, raf = 0, last = 0, visible = false, waitedAt = 0;
    place(0); d.style.opacity = "0";
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      let next = s + SPEED * dt;
      if (!closedRef.current && s <= CONTACT && next > CONTACT) {
        next = CONTACT;
        if (!canHover) { if (!waitedAt) waitedAt = now; else if (now - waitedAt > 1100) set(true); }
      }
      if (next >= TRACK_LEN) next = LOOP_START + (next - TRACK_LEN);
      s = next;
      place(s);
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf); last = 0;
      if (visible) raf = requestAnimationFrame(frame);
    }, { threshold: 0.35 });
    io.observe(el);

    function cleanup() {
      if (cta) {
        cta.removeEventListener("pointerenter", close); cta.removeEventListener("pointerleave", open);
        cta.removeEventListener("focus", close); cta.removeEventListener("blur", open);
      }
    }
    return () => { io.disconnect(); cancelAnimationFrame(raf); cleanup(); };
  }, [triggerId]);

  const [cx, cy] = pointAt(CONTACT);
  return (
    <div ref={host} className={closed ? "loop is-closed" : "loop"} aria-hidden="true">
      <svg viewBox="0 0 600 270">
        <g className="loop-lines">
          <path d="M8 110H78" />
          <path d="M114 110H190" />
          <path d="M360 110H572" />
          <path className="loop-return" d="M480 110V236H300M230 236H96V128" />
        </g>
        <g className="loop-heads">
          <path d="M68 103l10 7-10 7" />
          <path d="M180 103l10 7-10 7" />
          <path d="M562 103l10 7-10 7" />
          <path d="M89 140l7-10 7 10" />
        </g>
        <circle className="loop-junction" cx="96" cy="110" r="18" />
        <path className="loop-junction-x" d="M83.3 97.3l25.4 25.4M108.7 97.3l-25.4 25.4" />
        <rect className="loop-block" x="190" y="62" width="170" height="96" />
        <text className="loop-block-label" x="275" y="128" textAnchor="middle">02</text>
        <circle className="loop-tap" cx="480" cy="110" r="4.5" />
        <circle className="loop-pivot" cx="230" cy="236" r="4.5" />
        <circle className="loop-contact" cx="300" cy="236" r="4.5" />
        <path className="loop-blade" d="M230 236H300" />
        <g ref={dot} className="loop-dot" transform={`translate(${cx} ${cy})`}>
          <circle className="loop-dot-halo" r="13" />
          <circle r="5.5" />
        </g>
      </svg>
    </div>
  );
}
