"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ArrowDown, ArrowUpRight, Github, Linkedin, Mail, Menu, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

const ZeroOneScene = dynamic(() => import("./zero-one-scene"), { ssr: false });
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

const projects = [
  { n: "01", type: "APPLIED AI / AGENTIC WORKFLOW", title: "SuitBid", desc: "An AI tender-intelligence assistant. It screens Dutch and English public tenders, extracts requirements, matches evidence and drafts cited bid/no-bid memos for human review.", note: "Portfolio prototype · Evaluation in progress", tags: ["Python", "LLM agents", "FastAPI", "Evaluation"], url: "https://tenders.02one.work/", source: "https://github.com/AlteaMaastricht/tender-copilot", art: "suit" },
  { n: "02", type: "OPTIMIZATION / C++", title: "Consultancy Routing Optimizer", desc: "A multithreaded C++17 simulated-annealing solver that assigns and routes consultants across candidate orders, balancing revenue and labour cost.", note: "Feasibility validation · Synthetic instance generator · Tests", tags: ["C++17", "Simulated annealing", "Optimization"], url: "https://github.com/AlteaMaastricht/consultancy-routing-optimizer", art: "route" },
  { n: "03", type: "MACHINE LEARNING / API", title: "Market Anomaly Detector", desc: "A FastAPI service that flags unusual daily market behaviour using engineered time-series features and an Isolation Forest / Elliptic Envelope ensemble.", note: "Real-market performance has not been established.", tags: ["Python", "scikit-learn", "FastAPI", "WebSockets"], url: "https://github.com/AlteaMaastricht/market-anomaly-detector", art: "market" },
  { n: "04", type: "RESEARCH / EXPLAINABLE AI", title: "Asymmetric Feature Interactions", desc: "Bachelor thesis research into directional feature interactions in neural networks, comparing gradient-based measures, causal-graph approaches and DAG-ordered Shapley methods.", note: "Methodological limitations · Evaluation design", tags: ["PyTorch", "SHAP", "NOTEARS", "PCMCI"], url: "https://github.com/AlteaMaastricht/asymmetric-feature-interactions", art: "research" },
  { n: "05", type: "AI / SEARCH ALGORITHMS", title: "Catchup Game-Playing Engine", desc: "A C++ game-playing engine using negamax alpha-beta search, iterative deepening, transposition tables and move-ordering heuristics.", note: "Python interface · Tests and benchmarks", tags: ["C++17", "Alpha-beta", "Search"], url: "https://github.com/AlteaMaastricht/catchup-ai-engine", art: "engine" },
  { n: "06", type: "OPERATIONS RESEARCH / NETWORKS", title: "Last-Mile Delivery Network", desc: "A consulting case redesigning a parcel-delivery network in Maastricht, optimizing service-point and parcel-locker locations using network analysis and mathematical optimization.", note: "Scenario evaluation · Spatial network modelling", tags: ["Python", "NetworkX", "OR-Tools", "GIS"], url: "https://github.com/AlteaMaastricht/maastricht-service-point-optimization", art: "map" },
];
const chapters = [
  { n: "01", label: "THE ORIGIN", title: <>Everything<br />starts somewhere.</>, copy: "A clear question. A real constraint. A problem worth solving. Every useful system starts with a point of intent." },
  { n: "02", label: "DECONSTRUCT", title: <>Make complexity<br />legible.</>, copy: "Break the problem into signals, components and relationships. Find what matters. Discard what does not." },
  { n: "03", label: "CONNECT", title: <>Structure creates<br />intelligence.</>, copy: "Connect data, tools and decisions into a coherent system. The parts become more useful together than they are alone." },
  { n: "04", label: "MAKE IT REAL", title: <>From zero<br />to one<span className="accent">.</span></>, copy: "Not another concept deck. A working product: tested, useful and ready to evolve. The point is not to describe the possible. It is to build it." },
];

/* The page palette. Keep in sync with the theme set in globals.css. */
const THEMES = {
  light: { "--bg": "#f5f4f0", "--fg": "#111111", "--muted": "#57544e", "--dim": "#6f6b63", "--rule": "rgba(17,17,17,0.12)", "--accent": "#b86a00", "--btn-bg": "#111111", "--btn-fg": "#f5f4f0" },
};

const MAP_NODES: [number, number, number][] = [[64, 70, 4], [128, 48, 3], [196, 92, 7], [150, 150, 3], [86, 186, 4], [236, 200, 3], [300, 132, 7], [352, 70, 3], [404, 160, 4], [460, 96, 3], [382, 218, 7], [180, 226, 3], [262, 40, 3], [470, 210, 4]];
const MAP_EDGES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 6], [6, 7], [7, 9], [6, 8], [8, 9], [8, 10], [10, 13], [5, 10], [3, 5], [5, 11], [4, 11], [12, 6], [12, 1], [9, 13]];

function Art({ kind }: { kind: string }) {
  if (kind === "suit") return <div className="art suit-art"><div className="window"><div className="window-bar"><i /><i /><i /><span>SUITBID / TENDER ANALYSIS</span></div><div className="doc"><small>TENDER / NL-2026-041</small><b>Framework agreement</b><i /><i /><i /><div className="match"><span>REQUIREMENT MATCH</span><strong>86%</strong></div><div className="bar"><i data-grow /></div></div><div className="side"><small>AI ANALYSIS</small><b>12</b><span>Requirements found</span><b>08</b><span>Evidence matched</span><em>REVIEW REQUIRED</em></div></div></div>;
  if (kind === "route") return <div className="art route-art"><svg viewBox="0 0 520 260" aria-hidden="true"><g className="grid-lines">{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M0 ${i * 37 + 8}H520`} />)}</g><path className="route-line muted-line" d="M58 198L135 88L220 156L310 54L455 125" /><path className="route-line" data-draw pathLength={1} d="M58 198L135 88L220 156L310 54L455 125" />{[[58, 198], [135, 88], [220, 156], [310, 54], [455, 125]].map(([x, y], i) => <circle key={i} data-pop cx={x} cy={y} r={i === 0 || i === 4 ? 8 : 5} />)}</svg><small>OPTIMIZATION / ROUTE 004</small></div>;
  if (kind === "map") return <div className="art route-art map"><svg viewBox="0 0 520 260" aria-hidden="true"><path className="river" d="M232 -10C252 40 214 92 246 140S286 210 262 270" /><g className="map-edges">{MAP_EDGES.map(([a, b], i) => <path key={i} data-draw pathLength={1} d={`M${MAP_NODES[a][0]} ${MAP_NODES[a][1]}L${MAP_NODES[b][0]} ${MAP_NODES[b][1]}`} />)}</g>{MAP_NODES.map(([x, y, r], i) => <circle key={i} data-pop className={r > 5 ? "hub" : undefined} cx={x} cy={y} r={r} />)}</svg><small>NETWORK / MAASTRICHT</small></div>;
  if (kind === "market") return <div className="art market-art"><div><small>MARKET SIGNAL / 24H</small><b>ANOMALY DETECTED</b></div><svg viewBox="0 0 520 240" preserveAspectRatio="none" aria-hidden="true"><path className="market-area" d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48V240H0Z" /><path className="market-line" data-draw pathLength={1} d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48" /></svg><span className="market-dot" data-pop /></div>;
  if (kind === "research") return <div className="art research-art"><div>∂² f / ∂xᵢ ∂xⱼ</div><section>{Array.from({ length: 25 }, (_, i) => <i key={i} data-pop style={{ opacity: 0.15 + ((i * 13) % 9) / 12 }} />)}</section><small>FEATURE INTERACTION MATRIX</small></div>;
  return <div className="art engine-art"><div className="tree"><b data-pop>MAX</b><i data-grow /><section><span data-pop>MIN</span><span data-pop>MIN</span><span data-pop>MIN</span></section></div><small>SEARCH TREE / DEPTH 06</small></div>;
}

function SectionIndex({ left, right }: { left: string; right: string }) {
  return <div className="section-index" data-index><span>{left}</span><span>{right}</span><i className="rule" aria-hidden="true" /></div>;
}

export default function SiteExperience() {
  const [menu, setMenu] = useState(false);
  const [reduced, setReduced] = useState(false);
  const progress = useRef(0);
  const story = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const menuRef = useRef(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const node = root.current, head = header.current;
    if (!node || !head) return;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);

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
      if (story.current) ScrollTrigger.create({
        trigger: story.current, start: () => `top ${-0.2 * window.innerHeight}px`, end: () => `+=${3 * window.innerHeight}`, invalidateOnRefresh: true,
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

      /* ---------- Hero: one orchestrated entrance. ---------- */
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
      let reveal = 0.15;
      /* Loading: the mark comes into focus letter by letter, then the paper lifts away. */
      if (loader && letters.length) {
        tl.to(letters, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.7, stagger: 0.05 }, 0)
          .to(letters, { autoAlpha: 0, filter: "blur(24px)", duration: 0.5, stagger: 0.06, ease: "power2.in" }, 0.85)
          .to(".loader-panel", { scaleY: 0, duration: 0.85, ease: "expo.inOut" }, 1.0)
          .call(() => { loader.classList.remove("is-running"); }, [], 1.9);
        reveal = 1.15;
      }
      tl.call(() => { html.classList.remove("is-loading"); lenis?.start(); }, [], reveal)
        .to(".hero-bg", { scale: 1, yPercent: 0, duration: 1.45, ease: "expo.out", clearProps: "transform" }, reveal - 0.1)
        .to(lines, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.1, stagger: 0.12, clearProps: "filter" }, reveal + 0.55)
        .to(intro, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.07, clearProps: "filter" }, reveal + 0.8)
        .to(head, { autoAlpha: 1, y: 0, duration: 0.9, clearProps: "transform,opacity,visibility" }, reveal + 0.85)
        .fromTo(".hero-underline", { scaleX: 0 }, { scaleX: 1, duration: 1.0, ease: "expo.inOut" }, reveal + 1.05);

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
        const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 84%", once: true } });
        tl.fromTo(card.querySelector(".project-visual"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.35, ease: "expo.inOut" })
          .from(card.querySelector(".art"), { scale: 1.22, duration: 1.8, ease: "expo.out" }, 0.25);
        const draws = card.querySelectorAll("[data-draw]");
        if (draws.length) tl.fromTo(draws, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, stagger: 0.04, ease: "power2.inOut" }, 0.7);
        const pops = card.querySelectorAll("[data-pop]");
        if (pops.length) tl.from(pops, { scale: 0, transformOrigin: "50% 50%", duration: 0.7, stagger: 0.035, ease: "back.out(2.2)" }, 0.85);
        const grows = card.querySelectorAll("[data-grow]");
        if (grows.length) tl.from(grows, { scaleX: 0, transformOrigin: "0% 50%", duration: 1.2, ease: "expo.out" }, 0.9);
        tl.from(card.querySelectorAll(".project-info > *, .project-source"), { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.05, ease: "power3.out" }, 0.55);
      });

    }, node);

    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      splits.forEach((s) => s.revert());
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    menuRef.current = menu;
    document.documentElement.classList.toggle("menu-open", menu);
    if (menu) { header.current?.classList.remove("is-hidden"); lenisRef.current?.stop(); } else lenisRef.current?.start();
  }, [menu]);

  const close = () => setMenu(false);
  const navStyle = (i: number) => ({ "--i": i } as CSSProperties);

  return <div ref={root} className="site-shell">
    <div className="loader" aria-hidden="true"><div className="loader-panel" /><div className="loader-word">{["0", "2", "/", "O", "N", "E"].map((ch, i) => <span key={i} className={ch === "/" ? "slash" : undefined}>{ch}</span>)}</div></div>
    <a className="skip-link" href="#main">Skip to content</a>
    <header ref={header} className="site-header" data-theme="light">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label="02/ONE home" onClick={close}><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a>
        <div className="header-note">INDEPENDENT APPLIED AI STUDIO</div>
        <button className="mobile-menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="main-nav">{menu ? <X size={22} strokeWidth={1.6} /> : <Menu size={22} strokeWidth={1.6} />}</button>
        <nav id="main-nav" className={menu ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <a href="#work" onClick={close} style={navStyle(0)}>Selected work</a><a href="#principle" onClick={close} style={navStyle(1)}>The principle</a><a href="#about" onClick={close} style={navStyle(2)}>About</a><a className="nav-contact" href="#contact" onClick={close} style={navStyle(3)}>Let&apos;s talk <ArrowUpRight size={15} /></a>
        </nav>
      </div>
    </header>

    <main id="main">
      <section id="top" className="hero" data-theme="light">
        <div className="hero-bg" aria-hidden="true"><div className="hero-scene-wrap"><HeroScene reduced={reduced} /></div><div className="hero-blur hero-blur-3" /><div className="hero-blur hero-blur-2" /><div className="hero-blur hero-blur-1" /><div className="hero-fade" /></div>
        <div className="container hero-inner">
          <div className="hero-main">
            <div className="hero-kicker" data-intro><span className="status-pip" /> IDEAS INTO SYSTEMS. SYSTEMS INTO PRODUCTS.</div>
            <h1 className="hero-title"><span className="hero-line"><span className="hero-line-inner">FROM ZERO</span></span><span className="hero-line hero-line-two"><span className="hero-line-inner">TO <i>ONE</i><b>.</b></span><span className="hero-underline" aria-hidden="true" /></span></h1>
            <p className="hero-copy" data-intro>We turn complex problems into <em>intelligent products.</em></p>
            <div className="hero-actions" data-intro><a className="button button-primary" href="#work">Explore selected work <ArrowDown size={16} /></a><a className="button button-outline" href="#contact">Start a conversation <ArrowUpRight size={16} /></a></div>
          </div>
          <div className="hero-aside" data-intro><span className="micro-label">WHAT WE BUILD</span><p>AI agents / Applied intelligence / Decision systems / Automation</p></div>
        </div>
        <div className="container"><div className="hero-footer" data-intro><span>APPLIED AI · ENGINEERING · SYSTEMS</span><span>SCROLL TO EXPLORE <ArrowDown size={13} /></span><span>MAASTRICHT / NL</span></div></div>
      </section>

      <section className="manifesto section" data-theme="light">
        <div className="container">
          <SectionIndex left="01 / THE POINT OF VIEW" right="THINK CLEAR. BUILD REAL." />
          <div className="manifesto-grid">
            <h2 className="display" data-split>Ideas are easy.<br /><span>Making them work</span><br />is the work<span className="accent">.</span></h2>
            <div className="manifesto-copy" data-fade><span className="micro-label">THE 02/ONE MINDSET</span><p>We move from ambiguous problems to working systems through clear thinking, rapid experimentation and careful engineering.</p><p>Not technology for its own sake. Practical intelligence, built around the problem it needs to solve.</p><a className="text-arrow" href="#principle">See how we think <ArrowDown size={15} /></a></div>
          </div>
          <div className="manifesto-foot" data-rules><span>01 — UNDERSTAND THE PROBLEM</span><span>02 — ENGINEER THE SOLUTION</span><span>03 — PROVE IT WORKS</span></div>
        </div>
      </section>

      <section id="principle" className="principle" data-theme="light">
        <div className="container principle-head">
          <div><span className="section-eyebrow" data-fade>02 / THE 02—ONE PRINCIPLE</span><h2 className="display" data-split>From a thought<br />to something real<span className="accent">.</span></h2></div>
          <p data-fade>Follow the transformation. One point becomes a structure. A structure becomes a system. A system becomes a product.</p>
        </div>
        <div ref={story} className="story">
          <div className="story-stage">
            <div className="stage-grid" aria-hidden="true" />
            <div className="scene-canvas" aria-hidden="true"><ZeroOneScene mode="story" progress={progress} reduced={reduced} /></div>
            <div className="container stage-hud">
              <div className="scene-topline"><span><i /> LIVE SYSTEM STUDY</span><span>NODE FIELD / 072</span></div>
              <div className="scene-bottomline"><span>IDEA <i>→</i> STRUCTURE <i>→</i> PRODUCT</span><span>SCROLL TO MORPH</span></div>
              <div className="scene-corner scene-corner-tl" /><div className="scene-corner scene-corner-br" />
            </div>
            <div className="scene-progress"><i /></div>
          </div>
          <div className="container story-chapters">
            {chapters.map((c) => <article className="story-chapter" key={c.n}><div className="chapter-body"><div className="chapter-meta"><span>{c.n}</span><span>{c.label}</span></div><h3>{c.title}</h3><p>{c.copy}</p><span className="chapter-foot">02/ONE — {c.n} / 04</span></div></article>)}
          </div>
        </div>
        <div className="container"><div className="principle-outro" data-fade><span className="outro-mark">02<span>/</span>ONE</span><p>Less talk about the possible.<br /><strong>More proof in what works.</strong></p><a href="#work">See the work <ArrowUpRight size={15} /></a></div></div>
      </section>

      <section id="work" className="work section" data-theme="light">
        <div className="container">
          <SectionIndex left="03 / SELECTED WORK" right="BUILT, TESTED, ITERATED." />
          <div className="work-heading"><h2 className="display" data-split>Proof of work<span className="accent">.</span></h2><p data-fade>A selection of independent and academic projects. Clear problem definitions, measurable behaviour and software that can be tested.</p></div>
          <div className="project-grid">{projects.map((p) => <article className="project-card" key={p.n} data-card>
            <a className="project-main-link" href={p.url} target="_blank" rel="noreferrer" aria-label={`Open ${p.title}`}>
              <div className="project-visual"><div className="project-visual-inner"><Art kind={p.art} /></div><span className="project-open"><ArrowUpRight size={18} /></span></div>
              <div className="project-info"><div className="project-meta"><span>{p.n} / 06</span><span>{p.type}</span></div><h3>{p.title}</h3><p>{p.desc}</p><span className="project-detail">{p.note}</span><div className="project-tags">{p.tags.map((t) => <span key={t}>{t}</span>)}</div></div>
            </a>
            {p.source && <a className="project-source" href={p.source} target="_blank" rel="noreferrer">SOURCE CODE <ArrowUpRight size={13} /></a>}
          </article>)}</div>
        </div>
      </section>

      <section id="about" className="about section" data-theme="light">
        <div className="container">
          <SectionIndex left="04 / THE BUILDER" right="BUSINESS ANALYTICS × APPLIED AI" />
          <div className="about-grid">
            <div className="about-title"><span className="section-eyebrow" data-fade>ARTHUR MAARSCHALKERWEERD</span><h2 className="display" data-split>Analytical<br />thinking.<br /><em>Practical</em><br />building<span className="accent">.</span></h2></div>
            <div className="about-content" data-fade><p className="about-lead">I build at the intersection of applied AI, data and business problem-solving.</p><p>My background is in Business Analytics. I enjoy taking an ambiguous business or operational problem, understanding the data and constraints, and turning it into something that works.</p><p>My projects span LLM-powered workflows, machine learning, explainability, search algorithms and operations research. I care about more than a convincing demo: I make assumptions explicit, validate outputs and understand where a system fails.</p>
              <div className="about-facts"><div><span>BASE</span><b>Maastricht, Netherlands</b></div><div><span>EDUCATION</span><b>BSc Business Analytics · Maastricht University</b></div><div><span>LANGUAGES</span><b>Spanish · Dutch · English</b></div><div><span>FOCUS</span><b>Applied AI · Agentic systems · Decision software</b></div></div>
              <div className="about-links"><a href="https://github.com/AlteaMaastricht" target="_blank" rel="noreferrer"><Github size={17} /> GitHub <ArrowUpRight size={14} /></a><a href="https://www.linkedin.com/in/arthur-maars/" target="_blank" rel="noreferrer"><Linkedin size={17} /> LinkedIn <ArrowUpRight size={14} /></a></div>
            </div>
          </div>
        </div>
      </section>

      <section className="toolkit section" data-theme="light">
        <div className="container">
          <SectionIndex left="05 / TOOLKIT" right="THE RIGHT TOOL FOR THE PROBLEM." />
          <div className="toolkit-grid" data-rules>
            <div><span className="toolkit-number">01</span><h3>AI & intelligence</h3><p>LLM applications · Agent workflows · NLP · PyTorch · scikit-learn · Explainable AI</p></div>
            <div><span className="toolkit-number">02</span><h3>Software & APIs</h3><p>Python · C++ · FastAPI · Flask · REST · Git · Docker · pytest</p></div>
            <div><span className="toolkit-number">03</span><h3>Data & analytics</h3><p>SQL · PostgreSQL · MySQL · pandas · NumPy · SciPy · R</p></div>
            <div><span className="toolkit-number">04</span><h3>Optimization</h3><p>OR-Tools · PuLP · NetworkX · MILP · Simulated Annealing</p></div>
          </div>
        </div>
      </section>

      <section id="contact" className="contact" data-theme="light">
        <div className="container contact-inner">
          <div className="contact-grid">
            <span className="section-eyebrow contact-eyebrow" data-fade>06 / OPEN THE LOOP</span>
            <h2 className="contact-title" data-split>Have a real problem<br />worth building <span className="nowrap">for<span className="accent">?</span></span></h2>
            <p className="contact-copy">Interested in applied AI, agentic workflows and data-driven software that creates practical value. Let&apos;s make something useful.</p>
            <div className="contact-links">
              <a className="is-primary" href="mailto:arthur.altea@gmail.com">Email <ArrowUpRight /></a>
              <a href="https://www.linkedin.com/in/arthur-maars/" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight /></a>
              <a href="https://github.com/AlteaMaastricht" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight /></a>
              <a href="https://tenders.02one.work/" target="_blank" rel="noopener noreferrer">SuitBid <ArrowUpRight /></a>
            </div>
          </div>
          <div className="contact-meta"><a href="mailto:arthur.altea@gmail.com"><Mail size={15} /> ARTHUR.ALTEA@GMAIL.COM</a><span>MAASTRICHT / NL</span></div>
        </div>
      </section>
    </main>
    <footer className="site-footer" data-theme="light"><div className="container footer-inner"><a className="brand" href="#top"><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a><span>FROM ZERO TO ONE. © {new Date().getFullYear()}</span><a href="#top">BACK TO TOP ↑</a></div></footer>
  </div>;
}
