"use client";

import { useEffect } from "react";
import { useSceneVisibility } from "./use-scene-visibility";
import styles from "./sections/hero.module.css";

export default function HeroScene() {
  const { host, active } = useSceneVisibility();
  useEffect(() => {
    const el = host.current;
    if (!el || !active) return;
    const fine = matchMedia("(pointer: fine)").matches;
    let x = 0,
      y = 0,
      velocity = 0,
      previous = 0,
      frame = 0,
      settle = 0;
    const draw = () => {
      frame = 0;
      const departure = Math.min(1, Math.max(0, window.scrollY / el.offsetHeight));
      el.style.setProperty("--tilt", x * 5 - departure * 10 + "deg");
      el.style.setProperty("--rise", y * 5 - departure * 12 + "px");
      el.style.setProperty("--mesh", String(Math.min(1, departure * 1.25 + velocity * 0.58)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      const elapsed = Math.max(16, event.timeStamp - previous);
      velocity = Math.min(1, (Math.hypot(nx - x, ny - y) * 180) / elapsed);
      x = nx;
      y = ny;
      previous = event.timeStamp;
      schedule();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        velocity = 0;
        schedule();
      }, 140);
    };
    draw();
    if (fine) window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", schedule);
      for (const prop of ["--tilt", "--rise", "--mesh"]) el.style.removeProperty(prop);
    };
  }, [active, host]);

  return (
    <div
      ref={host}
      className={styles.plot}
      role="img"
      aria-label="An engraved zero with an amber point suspended at its centre"
    >
      <div className={styles.axisX} />
      <div className={styles.axisY} />
      <div className={styles.sculpture}>
        <img
          className={styles.solid}
          src="/forms/origin.webp"
          width="800"
          height="800"
          fetchPriority="high"
          alt=""
        />
        <img className={styles.mesh} src="/forms/wire.webp" width="800" height="800" alt="" />
      </div>
    </div>
  );
}
