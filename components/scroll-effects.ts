import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

import type { RefObject } from "react";

type ScrollOptions = {
  node: HTMLDivElement;
  head: HTMLElement;
  story: HTMLDivElement;
  isReduced: boolean;
  progress: RefObject<number>;
  lenisRef: RefObject<Lenis | null>;
  menuRef: RefObject<boolean>;
  setChapter: (index: number) => void;
};

export function setupScroll({ node, head, story, isReduced, progress, lenisRef, menuRef, setChapter }: ScrollOptions) {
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
    lenisRef.current = lenis;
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
    const updateStory = (self: ScrollTrigger) => {
      const next = Math.round(self.progress * 3);
      if (next !== Math.round(progress.current * 3)) setChapter(next);
      progress.current = self.progress;
      if (bar) bar.style.transform = `scaleX(${self.progress})`;
    };
    ScrollTrigger.create({
      trigger: story, start: () => `top ${-0.2 * window.innerHeight}px`, end: () => `+=${3 * window.innerHeight}`, invalidateOnRefresh: true,
      onUpdate: updateStory,
      onRefresh: updateStory,
    });

    if (isReduced) return;

    /* Hero recedes as you leave it; the field drifts a little slower than the words. */
    gsap.to(".hero-inner", { yPercent: -10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-scene-wrap", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    /* ---------- Chapters surface while they are being read. ---------- */
    /* Each chapter holds a fixed reading position (CSS sticky) and crossfades with the next. */
    const bodies = gsap.utils.toArray<HTMLElement>(".chapter-body");
    const baseline = node.querySelector<HTMLElement>(".scene-bottomline");
    bodies.forEach((body, i) => {
      const last = i === bodies.length - 1;
      const start = () => {
        if (i < 2 || !baseline) return "top 88%";
        /* The chapter sits below its anchor on mobile and straddles it on desktop. */
        const below = body.offsetHeight * (window.matchMedia("(max-width: 859px)").matches ? 1 : 0.5);
        return `top ${Math.min(window.innerHeight * 0.88, baseline.offsetTop - below - 12)}px`;
      };
      gsap.timeline({ scrollTrigger: { trigger: body.parentElement, start, end: "bottom 88%", scrub: true } })
        .fromTo(body, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.26, ease: "none" }, 0)
        .to(body, { autoAlpha: last ? 1 : 0, duration: 0.12, ease: "none" }, 0.88);
    });

  }, node);

  // Split text and measure diagrams only as they approach the viewport. Content reached
  // directly through a fragment or browser history stays visible without replaying.
  const reveals = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveals.unobserve(entry.target);
      if (entry.boundingClientRect.top < innerHeight * 0.8) continue;
      ctx.add(() => prepareReveal(entry.target, splits));
    }
  }, { rootMargin: "0px 0px 300px" });

  if (!isReduced) {
    node.querySelectorAll("[data-split], [data-index], [data-fade], [data-rules], [data-card]")
      .forEach(element => reveals.observe(element));
  }

  return () => {
    reveals.disconnect();
    splits.forEach(split => split.revert());
    ctx.revert();
    if (tick) gsap.ticker.remove(tick);
    lenis?.destroy();
    lenisRef.current = null;
  };
}

function prepareReveal(el: Element, splits: SplitText[]) {
  if (el.hasAttribute("data-split")) {
    splits.push(SplitText.create(el, {
      type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 86%", once: true } }),
    }));
  } else if (el.hasAttribute("data-index")) {
    gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } })
      .from(el.querySelector(".rule"), { scaleX: 0, duration: 1.5, ease: "expo.inOut" })
      .from(el.querySelectorAll("span"), { opacity: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.45);
  } else if (el.hasAttribute("data-fade")) {
    gsap.from(el, { opacity: 0, y: 14, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  } else if (el.hasAttribute("data-rules")) {
    Array.from(el.children).forEach((child, i) => {
      gsap.from(child, { "--rule-scale": 0, opacity: 0, duration: 1.2, delay: i * 0.08, ease: "expo.out", scrollTrigger: { trigger: child, start: "top 90%", once: true } });
    });
  } else if (el.hasAttribute("data-card")) {
    const card = el;
    const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 84%", once: true } });
    tl.fromTo(card.querySelector(".project-visual"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.35, ease: "expo.inOut" })
      .from(card.querySelector(".art"), { scale: 1.22, duration: 1.8, ease: "expo.out" }, 0.25);
    const draws = card.querySelectorAll("[data-draw]");
    if (draws.length) tl.fromTo(draws, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.04, ease: "power2.inOut" }, 0.7);
    const pops = card.querySelectorAll("[data-pop]");
    if (pops.length) tl.from(pops, { scale: 0, transformOrigin: "50% 50%", duration: 0.7, stagger: 0.035, ease: "back.out(2.2)" }, 0.85);
    const grows = card.querySelectorAll("[data-grow]");
    if (grows.length) tl.from(grows, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.2, ease: "expo.out" }, 0.9);
    tl.from(card.querySelectorAll(".project-info > *, .project-source"), { y: 14, duration: 0.9, stagger: 0.05, ease: "power3.out" }, 0.55);
  }
}
