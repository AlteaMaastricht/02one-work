"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject, RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createDimensions } from "../lib/dimensions-scene";

type Props = {
  mode?: "story";
  progress?: MutableRefObject<number>;
  reduced?: boolean;
};

function Sculpture({ progress, reduced = false, host }: Props & { host: RefObject<HTMLDivElement | null> }) {
  const artwork = useMemo(() => createDimensions(THREE), []);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reduced) return;
    function move(event: PointerEvent) {
      const box = host.current?.getBoundingClientRect();
      if (!box?.width || !box.height) return;
      pointer.current.x = THREE.MathUtils.clamp((event.clientX - box.left) / box.width - 0.5, -0.5, 0.5);
      pointer.current.y = THREE.MathUtils.clamp((event.clientY - box.top) / box.height - 0.5, -0.5, 0.5);
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [host, reduced]);

  useEffect(() => () => artwork.dispose(), [artwork]);

  useFrame(({ viewport, gl }, delta) => {
    artwork.update(progress?.current ?? 0, Math.min(delta, 0.05), viewport.width, viewport.height, pointer.current.x, pointer.current.y, reduced, gl.getPixelRatio());
  });

  return <primitive object={artwork.root} />;
}

export default function ZeroOneScene({ progress, reduced = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={host} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        camera={{ position: [0, 1.35, 9], fov: 37, near: 0.1, far: 40 }}
        frameloop={visible ? "always" : "never"}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
        fallback={null}
        style={{ pointerEvents: "none" }}
      >
        <Sculpture host={host} progress={progress} reduced={reduced} />
      </Canvas>
    </div>
  );
}
