"use client";

import { useEffect, useRef, useState } from "react";
import type { HeroView, mountHero } from "./hero-renderer";

export default function HeroScene() {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const interactive = !reduced && matchMedia("(pointer: fine)").matches;
    const cover = document.documentElement.getAnimations?.().find(a => "animationName" in a && a.animationName === "hold-scroll");
    let covered = !!cover;
    let visible = element.getBoundingClientRect().bottom > 0;
    let disposed = false;
    let usingFallback = false;
    let worker: Worker | undefined;
    let local: Awaited<ReturnType<typeof mountHero>> | undefined;
    const view: HeroView = {
      width: element.offsetWidth, height: element.offsetHeight, dpr: pixelRatio(),
      frameloop: frameMode(), x: 0, y: 0,
    };

    function pixelRatio() {
      return Math.min(2, Math.max(1, window.devicePixelRatio));
    }

    // Warm up one frame behind the paper. Stop drawing when the hero is off screen.
    function frameMode() {
      if (!visible || document.hidden) return "never";
      return reduced || covered ? "demand" : "always";
    }

    function update() {
      if (disposed) return;
      view.frameloop = frameMode();
      worker?.postMessage({ view });
      local?.update(view);
    }

    function show() {
      if (!disposed) setReady(true);
    }

    async function fallback() {
      if (disposed || usingFallback || !element) return;
      usingFallback = true;
      worker?.terminate();
      worker = undefined;
      try {
        const { mountHero } = await import("./hero-renderer");
        if (disposed) return;
        // A transferred canvas cannot be reclaimed by the main thread.
        const canvas = document.createElement("canvas");
        element.replaceChildren(canvas);
        local = await mountHero(canvas, view, show);
        if (disposed) local.dispose();
      } catch (error) {
        if (disposed) return;
        element.replaceChildren();
        console.warn("Hero WebGL unavailable", error);
      }
    }

    const canvas = document.createElement("canvas");
    if (typeof Worker !== "undefined" && canvas.transferControlToOffscreen) {
      try {
        worker = new Worker(new URL("./hero.worker.ts", import.meta.url));
        worker.onmessage = ({ data }) => data === "ready" ? show() : fallback();
        worker.onerror = fallback;
        element.replaceChildren(canvas);
        const offscreen = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: offscreen, view }, [offscreen]);
      } catch {
        fallback();
      }
    } else {
      fallback();
    }

    const reveal = () => { covered = false; update(); };
    cover?.finished.then(reveal, reveal);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    const resize = () => {
      view.width = element.offsetWidth;
      view.height = element.offsetHeight;
      view.dpr = pixelRatio();
      update();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(element);
    const move = (event: PointerEvent) => {
      view.x = event.clientX / window.innerWidth - 0.5;
      view.y = event.clientY / window.innerHeight - 0.5;
      if (visible && !document.hidden) update();
    };
    if (interactive) window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", update);
    return () => {
      disposed = true;
      observer.disconnect();
      sizes.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", update);
      worker?.terminate();
      local?.dispose();
      element.replaceChildren();
    };
  }, []);

  return <div ref={host} className="hero-scene" data-ready={ready ? "" : undefined} />;
}
