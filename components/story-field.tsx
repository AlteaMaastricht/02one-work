"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSceneVisibility } from "./use-scene-visibility";
import styles from "./sections/principle.module.css";

const Sculpture = dynamic(() => import("./zero-one-scene"), { ssr: false });

class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StoryField({
  children,
  forms,
}: {
  children: ReactNode;
  forms: { image: string; label: string }[];
}) {
  const { host, active } = useSceneVisibility();
  const chapters = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [current, setCurrent] = useState(0);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [compact, setCompact] = useState(false);
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => {
    setReady(false);
    setAvailable(false);
  }, []);

  useEffect(() => {
    const panel = host.current;
    if (!panel) return;
    const lost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const restored = () => setContextLost(false);
    panel.addEventListener("webglcontextlost", lost, true);
    panel.addEventListener("webglcontextrestored", restored, true);
    return () => {
      panel.removeEventListener("webglcontextlost", lost, true);
      panel.removeEventListener("webglcontextrestored", restored, true);
    };
  }, [host]);

  useEffect(() => {
    if (!active || !host.current || !chapters.current) return;
    const panel = host.current;
    const list = chapters.current;
    const small = matchMedia("(max-width: 820px), (pointer: coarse)");
    const resize = () => setCompact(small.matches);
    resize();
    // WebGL is an enhancement. A browser that cannot allocate a context keeps the chapter plates.
    if (available === null) {
      const probe =
        typeof WebGL2RenderingContext === "undefined"
          ? null
          : document
              .createElement("canvas")
              .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      setAvailable(Boolean(probe));
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    const measure = () => {
      const first = list.firstElementChild!.getBoundingClientRect();
      const last = list.lastElementChild!.getBoundingClientRect();
      const stage = panel.getBoundingClientRect();
      const readingLine = matchMedia("(max-width: 820px)").matches
        ? (stage.bottom + window.innerHeight) / 2
        : stage.top + stage.height / 2;
      const value = Math.max(
        0,
        Math.min(1, (readingLine - first.top - first.height / 2) / (last.top - first.top || 1))
      );
      progress.current = value;
      setCurrent(Math.round(value * (forms.length - 1)));
      if (bar.current) bar.current.style.transform = `scaleX(${value})`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(panel);
    window.addEventListener("scroll", measure, { passive: true });
    small.addEventListener("change", resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", measure);
      small.removeEventListener("change", resize);
    };
  }, [active, available, forms.length, host]);

  return (
    <div className={styles.story}>
      <div className={styles.panel} ref={host} aria-hidden="true">
        <img
          className={styles.poster}
          data-hidden={ready && !contextLost}
          src={forms[current].image}
          width="800"
          height="800"
          loading="lazy"
          alt=""
        />
        {available && (
          <div className={styles.canvas} style={{ visibility: contextLost ? "hidden" : "visible" }}>
            <SceneBoundary onFailure={onFailure}>
              <Sculpture
                progress={progress}
                active={active && !contextLost}
                compact={compact}
                onReady={onReady}
              />
            </SceneBoundary>
          </div>
        )}
        <span className={`micro ${styles.state}`}>
          {String(current + 1).padStart(2, "0")} / {forms[current].label}
        </span>
        <div className={styles.track}>
          <i ref={bar} />
        </div>
      </div>
      <ol ref={chapters} className={styles.chapters}>
        {children}
      </ol>
    </div>
  );
}
