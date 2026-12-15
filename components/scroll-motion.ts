import type { RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

/* The page palette. Keep in sync with the theme set in globals.css. */
const THEMES = {
  light: { "--bg": "#f5f4f0", "--fg": "#111111", "--muted": "#57544e", "--dim": "#6f6b63", "--rule": "rgba(17,17,17,0.12)", "--accent": "#b86a00", "--btn-bg": "#111111", "--btn-fg": "#f5f4f0" },
};

export function setupScroll(
  node: HTMLElement,
  head: HTMLElement,
  story: HTMLElement,
  progress: RefObject<number>,
  menuRef: RefObject<boolean>,
  isReduced: boolean,
) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  /* Smooth wheel scrolling on precise pointers only; touch keeps native momentum. */
  let lenis: Lenis | null = null;
  let tick: ((t: number) => void) | null = null;
  if (!isReduced && window.matchMedia("(pointer: fine)").matches) {
    lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: true, autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
    tick = (t) => lenis!.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    if (menuRef.current) lenis.stop();
  }

  const splits: SplitText[] = [];
  const ctx = gsap.context(() => {
    /* Header: compact background once scrolled, tucks away on scroll down, returns on scroll up. */
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: (self) => {
        const y = self.scroll();
        head.classList.toggle("is-scrolled", y > 12);
        if (menuRef.current) return;
        head.classList.toggle("is-hidden", self.direction === 1 && y > window.innerHeight * 0.7);
      },
    });

    /* Morph progress for the 0 → 1 field. */
    const bar = node.querySelector<HTMLElement>(".scene-progress i");
    /* State k is fully formed while chapter k sits in its reading position. */
    /* Chapters start half a screen into the story, so the stage is locked before the first one reads. */
    ScrollTrigger.create({
      trigger: story, start: () => `top ${-0.2 * window.innerHeight}px`, end: () => `+=${2 * window.innerHeight}`, invalidateOnRefresh: true,
      onUpdate: (self) => { progress.current = self.progress; if (bar) bar.style.transform = `scaleX(${self.progress})`; },
      onRefresh: (self) => { progress.current = self.progress; if (bar) bar.style.transform = `scaleX(${self.progress})`; },
    });

    if (isReduced) {
      /* No motion: sections keep their own static theme; the header follows the section beneath it. */
      gsap.utils.toArray<HTMLElement>("section[data-theme]").forEach((sec) => ScrollTrigger.create({
        trigger: sec, start: "top 40px", end: "bottom 40px",
        onToggle: (self) => { if (self.isActive) head.dataset.theme = sec.dataset.theme; },
      }));
      return;
    }

    /* One palette from top to bottom: paper and ink, as on the front page. */
    node.classList.add("flip-ready");
    gsap.set(node, THEMES.light);

    /* Hero text recedes as you leave it. */
    gsap.to(".hero-inner", { yPercent: -10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    /* ---------- Headlines: masked line rise. ---------- */
    gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
      splits.push(SplitText.create(el, {
        type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 86%", once: true } }),
      }));
    });

    /* Rules draw, then their labels settle. */
    gsap.utils.toArray<HTMLElement>("[data-index]").forEach((el) => {
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } })
        .from(el.querySelector(".rule"), { scaleX: 0, duration: 1.5, ease: "expo.inOut" })
        .from(el.querySelectorAll("span"), { autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.45);
    });

    gsap.utils.toArray<HTMLElement>("[data-fade]").forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 14, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });

    gsap.utils.toArray<HTMLElement>("[data-rules] > *").forEach((el, i) => {
      gsap.from(el, { "--rule-scale": 0, autoAlpha: 0, duration: 1.2, delay: (i % 4) * 0.08, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });

    /* ---------- Chapters surface while they are being read. ---------- */
    /* Each chapter holds a fixed reading position (CSS sticky) and crossfades with the next. */
    const bodies = gsap.utils.toArray<HTMLElement>(".chapter-body");
    bodies.forEach((body, i) => {
      const last = i === bodies.length - 1;
      gsap.timeline({ scrollTrigger: { trigger: body.parentElement, start: "top 88%", end: "bottom 88%", scrub: true } })
        .fromTo(body, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.26, ease: "none" }, 0)
        .to(body, { autoAlpha: last ? 1 : 0, duration: 0.12, ease: "none" }, 0.88);
    });

    /* ---------- Project cards: the screen opens, then the diagram draws itself. ---------- */
    gsap.utils.toArray<HTMLElement>("[data-card]").forEach((card) => {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(card.querySelector(".project-visual"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.35, ease: "expo.inOut" })
        .from(card.querySelector(".art"), { scale: 1.22, duration: 1.8, ease: "expo.out" }, 0.25);
      const draws = card.querySelectorAll("[data-draw]");
      if (draws.length) tl.fromTo(draws, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.04, ease: "power2.inOut" }, 0.7);
      const pops = card.querySelectorAll("[data-pop]");
      if (pops.length) tl.from(pops, { scale: 0, transformOrigin: "50% 50%", duration: 0.7, stagger: 0.035, ease: "back.out(2.2)" }, 0.85);
      const grows = card.querySelectorAll("[data-grow]");
      if (grows.length) tl.from(grows, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.2, ease: "expo.out" }, 0.9);
      tl.from(card.querySelectorAll(".project-info > *, .project-source"), { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.05, ease: "power3.out" }, 0.55);
      /* Reveal each card once, even when scrolling back or moving the pointer over it. */
      ScrollTrigger.create({ trigger: card, start: "top 84%", onEnter: () => tl.play(), onEnterBack: () => tl.play() });
    });

  }, node);

  let disposed = false;
  if (document.fonts.status === "loading") {
    document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
  }

  return {
    lenis,
    dispose() {
      disposed = true;
      splits.forEach((s) => s.revert());
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
    },
  };
}
