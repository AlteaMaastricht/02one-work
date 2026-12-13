"use client";

import { useEffect, useRef, useState } from "react";

let supported: boolean | undefined;

function supportsWebGL() {
  if (supported !== undefined) return supported;
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const context = probe.getContext("webgl2");
  supported = Boolean(context);
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return supported;
}

// Load the scene once, then pause its renderer without discarding the GPU resources.
export function useSceneVisibility(preload = 0) {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"idle" | "webgl" | "still">("idle");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let inView = false;
    let nearby = false;
    const update = () => {
      if (!document.hidden && (nearby || inView)) setMode(supportsWebGL() ? "webgl" : "still");
      setVisible(!document.hidden && inView);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    const warmup = preload ? new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      update();
      if (nearby && !document.hidden) warmup?.disconnect();
    }, { rootMargin: `${preload}px 0px` }) : null;
    warmup?.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      warmup?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [preload]);

  return { host, mode, visible };
}
