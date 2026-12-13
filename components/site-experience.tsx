"use client";

import { ReducedMotion } from "./scene-views";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

/* The page palette. Keep in sync with the theme set in globals.css. */
const THEMES = {
  light: { "--bg": "#f5f4f0", "--fg": "#111111", "--muted": "#57544e", "--dim": "#6f6b63", "--rule": "rgba(17,17,17,0.12)", "--accent": "#b86a00", "--btn-bg": "#111111", "--btn-fg": "#f5f4f0" },
};

export default function SiteExperience({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const introPlayed = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const menuRef = useRef(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const node = root.current, head = header.current;
    if (!node || !head || reduced === null) return;

    /* Smooth wheel scrolling on precise pointers only; touch keeps native momentum. */
    let lenis: Lenis | null = null;
    if (!reduced && window.matchMedia("(pointer: fine)").matches) {
      lenis = new Lenis({ lerp: 0.14, autoRaf: true });
      lenis.on("scroll", ScrollTrigger.update);
      if (menuRef.current) lenis.stop();
      lenisRef.current = lenis;
    }

    // A native anchor jump and a Lenis tween would otherwise race each other.
    const followAnchor = (event: MouseEvent) => {
      if (!lenis || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!link || link.target || link.hasAttribute("download")) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (window.location.hash !== link.hash) history.pushState(null, "", link.hash);
      lenis.start();
      lenis.scrollTo(target, {
        duration: 0.85,
        easing: (t) => 1 - Math.pow(1 - t, 4),
        onComplete: () => {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        },
      });
    };
    if (lenis) node.addEventListener("click", followAnchor);

    const splits: SplitText[] = [];
    const cleanups: (() => void)[] = [];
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

      if (reduced) {
        document.documentElement.classList.remove("motion");
        introPlayed.current = true;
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

      /* ---------- Hero: one orchestrated entrance. ---------- */
      if (!introPlayed.current && document.documentElement.classList.contains("motion") && !location.hash && window.scrollY === 0) {
        (window as unknown as { __introStarted?: boolean }).__introStarted = true;
        const lines = node.querySelectorAll(".hero-line-inner");
        const intro = node.querySelectorAll("[data-intro]");
        const html = document.documentElement;
        const loader = node.querySelector<HTMLElement>(".loader");
        const letters = loader ? loader.querySelectorAll(".loader-word span") : [];
        /* The scene arrives as a card that rises and grows to fill the screen. */
        gsap.set(".hero-bg", { autoAlpha: 1, scale: 0.8, yPercent: 9, transformOrigin: "50% 100%" });
        gsap.set(lines, { autoAlpha: 0, y: 32, filter: "blur(24px)" });
        gsap.set(".hero-title", { visibility: "visible" });
        gsap.set(intro, { autoAlpha: 0, y: 20, filter: "blur(16px)" });
        gsap.set(head, { autoAlpha: 0, y: -12 });
        loader?.classList.add("is-running");
        html.classList.add("is-loading");
        lenis?.stop();
        html.classList.remove("motion");

        const tl = gsap.timeline({ delay: 0.05, defaults: { ease: "expo.out" } });
        // Let the first intentional scroll pass through, even while the intro is playing.
        const input = new AbortController();
        const finish = () => tl.progress(1);
        const options = { capture: true, passive: true, signal: input.signal };
        window.addEventListener("wheel", finish, options);
        window.addEventListener("touchmove", finish, options);
        window.addEventListener("keydown", (event) => {
          if (["Tab", "ArrowDown", "PageDown", "End", " "].includes(event.key)) finish();
        }, options);
        tl.eventCallback("onComplete", () => input.abort());
        cleanups.push(() => input.abort());

        let reveal = 0.15;
        /* Loading: the mark comes into focus letter by letter, then the paper lifts away. */
        if (loader && letters.length) {
          tl.to(letters, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.7, stagger: 0.05 }, 0)
            .to(letters, { autoAlpha: 0, filter: "blur(24px)", duration: 0.5, stagger: 0.06, ease: "power2.in" }, 0.85)
            .to(".loader-panel", { scaleY: 0, duration: 0.85, ease: "expo.inOut" }, 1.0)
            .call(() => { loader.classList.remove("is-running"); }, [], 1.9);
          reveal = 1.15;
        }
        tl.call(() => { html.classList.remove("is-loading"); if (!menuRef.current) lenis?.start(); }, [], reveal)
          .to(".hero-bg", { scale: 1, yPercent: 0, duration: 1.45, ease: "expo.out", clearProps: "transform" }, reveal - 0.1)
          .to(lines, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.1, stagger: 0.12, clearProps: "filter" }, reveal + 0.55)
          .to(intro, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.07, clearProps: "filter" }, reveal + 0.8)
          .to(head, { autoAlpha: 1, y: 0, duration: 0.9, clearProps: "transform,opacity,visibility" }, reveal + 0.85)
          .fromTo(".hero-underline", { scaleX: 0 }, { scaleX: 1, duration: 1.0, ease: "expo.inOut" }, reveal + 1.05);
      } else {
        document.documentElement.classList.remove("motion");
      }
      introPlayed.current = true;

      /* Hero recedes as you leave it; the field drifts a little slower than the words. */
      gsap.to(".hero-inner", { yPercent: -10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero-scene-wrap", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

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
        /* Replays every time the card comes into view and whenever the pointer enters its image. */
        ScrollTrigger.create({ trigger: card, start: "top 84%", onEnter: () => tl.restart(), onEnterBack: () => tl.restart() });
        const link = card.querySelector<HTMLElement>(".project-main-link");
        const replay = (event: PointerEvent) => { if (event.pointerType === "mouse" && !tl.isActive()) tl.restart(); };
        link?.addEventListener("pointerenter", replay);
        cleanups.push(() => link?.removeEventListener("pointerenter", replay));
      });

    }, node);

    let disposed = false;
    if (document.fonts.status === "loading") {
      document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuRef.current) {
        setMenu(false);
        head.querySelector<HTMLButtonElement>(".mobile-menu-button")?.focus();
      }
    };
    const desktop = matchMedia("(min-width: 860px)");
    const closeMenu = () => setMenu(false);
    desktop.addEventListener("change", closeMenu);
    window.addEventListener("keydown", onKey);

    return () => {
      disposed = true;
      desktop.removeEventListener("change", closeMenu);
      node.removeEventListener("click", followAnchor);
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("is-loading");
      node.querySelector(".loader")?.classList.remove("is-running");
      node.classList.remove("flip-ready");
      splits.forEach((s) => s.revert());
      cleanups.forEach((f) => f());
      ctx.revert();
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    menuRef.current = menu;
    document.documentElement.classList.toggle("menu-open", menu);
    if (!menu) {
      lenisRef.current?.start();
      return;
    }
    header.current?.classList.remove("is-hidden");
    lenisRef.current?.stop();
    const content = root.current?.querySelectorAll<HTMLElement>("main, footer");
    content?.forEach((element) => { element.inert = true; });
    return () => {
      document.documentElement.classList.remove("menu-open");
      content?.forEach((element) => { element.inert = false; });
    };
  }, [menu]);

  const close = () => setMenu(false);
  const navStyle = (i: number) => ({ "--i": i } as CSSProperties);

  return <div ref={root} className="site-shell">
    <div className="loader" aria-hidden="true"><div className="loader-panel" /><div className="loader-word">{["0", "2", "/", "O", "N", "E"].map((ch, i) => <span key={i} className={ch === "/" ? "slash" : undefined}>{ch}</span>)}</div></div>
    <a className="skip-link" href="#main">Skip to content</a>
    <header ref={header} className="site-header" data-theme="light">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label="02/ONE home" onClick={close}><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a>
        <button className="mobile-menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="main-nav">{menu ? <X size={22} strokeWidth={1.6} /> : <Menu size={22} strokeWidth={1.6} />}</button>
        <nav id="main-nav" className={menu ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <a href="#work" onClick={close} style={navStyle(0)}>Selected work</a><a href="#principle" onClick={close} style={navStyle(1)}>The principle</a><a href="#about" onClick={close} style={navStyle(2)}>About</a><a className="nav-contact" href="#contact" onClick={close} style={navStyle(3)}>Let&apos;s talk <ArrowUpRight size={15} /></a>
        </nav>
      </div>
    </header>

    <ReducedMotion.Provider value={reduced ?? true}>{children}</ReducedMotion.Provider>
  </div>;
}
