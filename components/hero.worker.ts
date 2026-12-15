import { mountHero, type HeroView } from "./hero-renderer";

let renderer: Awaited<ReturnType<typeof mountHero>>;

self.onmessage = async ({ data }: MessageEvent<{ canvas?: OffscreenCanvas; view: HeroView }>) => {
  if (data.canvas) {
    if (typeof self.requestAnimationFrame !== "function") {
      self.postMessage("fallback");
      return;
    }
    try {
      renderer = await mountHero(data.canvas, data.view, () => self.postMessage("ready"));
    } catch {
      // Some browsers expose OffscreenCanvas without WebGL support in workers.
      self.postMessage("fallback");
    }
  } else {
    renderer?.update(data.view);
  }
};
