"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSceneVisibility } from "./use-scene-visibility";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });
const ZeroOneScene = dynamic(() => import("./zero-one-scene"), { ssr: false });

export const ReducedMotion = createContext(false);

// Keep navigation and content usable even if WebGL allocation fails after the initial probe.
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function HeroStill() {
  return (
    <picture className="hero-scene" data-ready="">
      <source media="(max-aspect-ratio: 9/10)" srcSet="/scene-fallback/hero-portrait.webp" />
      <img src="/scene-fallback/hero-landscape.webp" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </picture>
  );
}

export function HeroView() {
  const reduced = useContext(ReducedMotion);
  const { host, mode, visible } = useSceneVisibility();
  return (
    <div className="hero-scene-wrap" ref={host}>
      {mode === "still" && <HeroStill />}
      {mode === "webgl" && (
        <SceneBoundary fallback={<HeroStill />}>
          <HeroScene reduced={reduced} visible={visible} />
        </SceneBoundary>
      )}
    </div>
  );
}

export function StoryView() {
  const reduced = useContext(ReducedMotion);
  const { host, mode, visible } = useSceneVisibility(480);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const story = host.current?.closest(".story");
    if (!story) return;
    gsap.registerPlugin(ScrollTrigger);
    const bar = story.querySelector<HTMLElement>(".scene-progress i");
    const update = (trigger: ScrollTrigger) => {
      const value = trigger.progress;
      const next = Math.round(value * 3);
      if (next !== Math.round(progress.current * 3)) setChapter(next);
      progress.current = value;
      if (bar) bar.style.transform = `scaleX(${value})`;
    };
    const trigger = ScrollTrigger.create({
      trigger: story,
      start: () => `top ${-0.2 * window.innerHeight}px`,
      end: () => `+=${3 * window.innerHeight}`,
      invalidateOnRefresh: true,
      onUpdate: update,
      onRefresh: update,
    });
    return () => trigger.kill();
  }, [host]);

  const still = <img src={`/scene-fallback/chapter-${chapter}.webp`} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />;
  return (
    <div className="scene-canvas" aria-hidden="true" ref={host}>
      {mode === "still" && still}
      {mode === "webgl" && (
        <SceneBoundary fallback={still}>
          <ZeroOneScene progress={progress} visible={visible} reduced={reduced} chapter={chapter} />
        </SceneBoundary>
      )}
    </div>
  );
}
