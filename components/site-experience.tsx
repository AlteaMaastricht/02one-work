"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Brand from "./brand";
import { ArrowDown, ArrowUpRight, Github, Linkedin, Menu, X } from "lucide-react";
import type Lenis from "lenis";

const ZeroOneScene = dynamic(() => import("./zero-one-scene"), { ssr: false });
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

const chapters = [
  { n: "01", label: "THE ORIGIN", title: <>Everything<br />starts somewhere.</>, copy: "A clear question. A real constraint. A problem worth solving. Every useful system starts with a point of intent." },
  { n: "02", label: "DECONSTRUCT", title: <>Make complexity<br />legible.</>, copy: "Break the problem into signals, components and relationships. Find what matters. Discard what does not." },
  { n: "03", label: "CONNECT", title: <>Structure creates<br />intelligence.</>, copy: "Connect data, tools and decisions into a coherent system. The parts become more useful together than they are alone." },
  { n: "04", label: "MAKE IT REAL", title: <>From zero<br />to one<span className="accent">.</span></>, copy: "Not another concept deck. A working product: tested, useful and ready to evolve. The point is not to describe the possible. It is to build it." },
];

function SectionIndex({ left = "", right }: { left?: string; right: string }) {
  return <div className="section-index" data-index><span>{left}</span><span>{right}</span><i className="rule" aria-hidden="true" /></div>;
}

// A failed graphics context must never replace the portfolio with an error page.
class SceneBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function SiteExperience({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [webGL, setWebGL] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [storyReady, setStoryReady] = useState(false);
  const progress = useRef(0);
  const story = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const menuRef = useRef(false);

  useEffect(() => {
    const node = root.current, head = header.current, stage = story.current;
    if (!node || !head || !stage) return;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    // Keep the first frame independent of both the animation library and WebGL.
    const frame = requestAnimationFrame(() => {
      Promise.all([import("./scroll-effects"), document.fonts.ready]).then(([{ setupScroll }]) => {
        if (disposed) return;
        cleanup = setupScroll({ node, head, story: stage, isReduced, progress, lenisRef, menuRef, setChapter });
      });

      const context = !isReduced && document.createElement("canvas").getContext("webgl2", {
        failIfMajorPerformanceCaveat: true,
      });
      if (context) {
        context.getExtension("WEBGL_lose_context")?.loseContext();
        setWebGL(true);
      }
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        setStoryReady(true);
        observer?.disconnect();
      }, { rootMargin: "600px 0px" });
      observer.observe(stage);
    });

    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      observer?.disconnect();
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    menuRef.current = menu;
    document.documentElement.classList.toggle("menu-open", menu);
    if (menu) { header.current?.classList.remove("is-hidden"); lenisRef.current?.stop(); } else lenisRef.current?.start();
  }, [menu]);

  const still = storyReady && <img loading="lazy" src={`/scene-fallback/chapter-${chapter}.webp`} alt="" />;
  const close = () => setMenu(false);
  const navStyle = (i: number) => ({ "--i": i } as CSSProperties);

  return <div ref={root} className="site-shell">
    <div className="loader" aria-hidden="true">
      <div className="loader-panel" />
      <div className="loader-word">{["0", "2", "/", "O", "N", "E", ".work"].map((ch, i) => <span key={i} style={{ animationDelay: `${i * 45}ms` }} className={ch === "/" ? "slash" : ch === ".work" ? "brand-work is-highlighted" : undefined}>{ch}</span>)}</div>
    </div>
    <a className="skip-link" href="#main">Skip to content</a>
    <header ref={header} className="site-header" data-theme="light">
      <div className="container header-inner">
        <a className="brand-link" href="#top" aria-label="02/ONE.work home" onClick={close}><Brand highlightWork /></a>
        <button className="mobile-menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="main-nav">{menu ? <X size={22} strokeWidth={1.6} /> : <Menu size={22} strokeWidth={1.6} />}</button>
        <nav id="main-nav" className={menu ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <a href="#work" onClick={close} style={navStyle(0)}>Selected work</a><a href="#principle" onClick={close} style={navStyle(1)}>The principle</a><a href="#about" onClick={close} style={navStyle(2)}>About</a><a className="nav-contact" href="#contact" onClick={close} style={navStyle(3)}>Let&apos;s talk <ArrowUpRight size={15} /></a>
        </nav>
      </div>
    </header>

    <main id="main">
      <section id="top" className="hero" data-theme="light">
        <div className="hero-bg" aria-hidden="true"><div className="hero-scene-wrap">
          <picture>
            <source media="(max-aspect-ratio: 9/10)" srcSet="/hero-portrait.webp" />
            <img src="/hero-landscape.webp" alt="" fetchPriority="high" width="1280" height="768" />
          </picture>
          {webGL && <SceneBoundary><HeroScene /></SceneBoundary>}
        </div><div className="hero-blur hero-blur-3" /><div className="hero-blur hero-blur-2" /><div className="hero-blur hero-blur-1" /><div className="hero-fade" /></div>
        <div className="container hero-inner">
          <div className="hero-main">
            <h1>
              <span className="hero-kicker"><span className="status-pip" />Applied AI and Data-Driven Decisions</span>{" "}
              <span className="hero-title">
                <span className="hero-line"><span className="hero-line-inner">From zero </span></span>
                <span className="hero-line hero-line-two">
                  <span className="hero-line-inner">to one<b>.</b></span>
                  <span className="hero-underline" aria-hidden="true" />
                </span>
              </span>
            </h1>
            <p className="hero-copy">We use <em>AI and optimization</em> to screen tenders, flag anomalies and plan delivery networks.</p>
            <div className="hero-actions"><a className="button button-primary" href="#work">Explore selected work <ArrowDown size={16} /></a><a className="button button-outline" href="#contact">Start a conversation <ArrowUpRight size={16} /></a></div>
          </div>
        </div>
        <div className="container"><div className="hero-footer"><span>SCROLL TO EXPLORE <ArrowDown size={13} /></span></div></div>
      </section>

      <section className="manifesto section" data-theme="light">
        <div className="container">
          <SectionIndex left="01 / THE POINT OF VIEW" right="THINK CLEAR. BUILD REAL." />
          <div className="manifesto-grid">
            <h2 className="display" data-split>Ideas are easy.<br /><span>Making them work</span><br />is the work<span className="accent">.</span></h2>
            <div className="manifesto-copy" data-fade>
              <span className="micro-label">How we approach workflow automation</span>
              <p>Start with the decision someone needs to make. For a bid team, that means finding every mandatory requirement before committing time to a tender.</p>
              <p>In <a className="inline-link" href="/work/suitbid/">SuitBid</a>, we test two things separately. Can a reviewer trace each quote to the source? Did the AI miss a condition that could rule out the bid?</p>
              <a className="text-arrow" href="#principle">See how we think <ArrowDown size={15} /></a>
            </div>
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
            <div className="scene-canvas" aria-hidden="true">{webGL && storyReady ? <SceneBoundary fallback={still}><ZeroOneScene mode="story" progress={progress} /></SceneBoundary> : still}</div>
            <div className="container stage-hud">
              <div className="scene-bottomline"><span>IDEA <i>→</i> STRUCTURE <i>→</i> PRODUCT</span><span>SCROLL TO MORPH</span></div>
              <div className="scene-corner scene-corner-tl" /><div className="scene-corner scene-corner-br" />
            </div>
            <div className="scene-progress"><i /></div>
          </div>
          <div className="container story-chapters">
            {chapters.map((c) => <article className="story-chapter" key={c.n}><div className="chapter-body"><div className="chapter-meta"><span>{c.n}</span><span>{c.label}</span></div><h3>{c.title}</h3><p>{c.copy}</p></div></article>)}
          </div>
        </div>
      </section>

      <section id="work" className="work section" data-theme="light">
        <div className="container">
          <SectionIndex left="03 / SELECTED WORK" right="BUILT, TESTED, ITERATED." />
          <div className="work-heading"><h2 className="display" data-split>Selected projects<span className="accent">.</span></h2><p data-fade>Explore six projects in applied AI, machine learning and operations research. Each case study covers the problem, the method and what the tests revealed.</p></div>
          {children}
        </div>
      </section>

      <section id="about" className="about section" data-theme="light">
        <div className="container">
          <SectionIndex left="04 / ABOUT & TOOLKIT" right="BUSINESS ANALYTICS × APPLIED AI" />
          <div className="about-grid">
            <div className="about-title"><h2 className="display" data-split>Analytical<br />thinking.<br /><em>Practical</em><br />building<span className="accent">.</span></h2></div>
            <div className="about-content" data-fade><p className="about-lead">I build at the intersection of applied AI, data and business problem-solving.</p><p>My background is in Business Analytics. I enjoy taking an ambiguous business or operational problem, understanding the data and constraints, and turning it into something that works.</p><p>My projects span LLM-powered workflows, machine learning, explainability, search algorithms and operations research. I care about more than a convincing demo: I make assumptions explicit, validate outputs and understand where a system fails.</p>
              <div className="about-facts"><div><span>LANGUAGES</span><b>Spanish · Dutch · English</b></div></div>
            </div>
          </div>
          <div className="toolkit-grid" data-rules>
            <div><span className="toolkit-number">01</span><h3>AI</h3><p>LLM applications · Agent workflows · Explainable AI</p></div>
            <div><span className="toolkit-number">02</span><h3>Software</h3><p>Python · C++ · FastAPI</p></div>
            <div><span className="toolkit-number">03</span><h3>Data analytics</h3><p>SQL · PyTorch · NumPy</p></div>
            <div><span className="toolkit-number">04</span><h3>Optimization</h3><p>PuLP · NetworkX · MILP</p></div>
          </div>
        </div>
      </section>

      <section id="contact" className="contact" data-theme="light">
        <div className="container contact-inner">
          <SectionIndex left="05 / CONTACT" right="LET&apos;S BUILD SOMETHING USEFUL." />
          <div className="contact-grid">
            <h2 className="contact-title" data-split>Which workflow would you like to automate<span className="accent">?</span></h2>
            <div className="contact-links">
              <a className="is-primary" href="mailto:arthur.altea@gmail.com">Email <ArrowUpRight /></a>
              <a href="https://www.linkedin.com/in/arthur-maars/" target="_blank" rel="noopener noreferrer"><Linkedin /> LinkedIn <ArrowUpRight /></a>
              <a href="https://github.com/AlteaMaastricht" target="_blank" rel="noopener noreferrer"><Github /> GitHub <ArrowUpRight /></a>
              <a href="https://tenders.02one.work/" target="_blank" rel="noopener noreferrer">SuitBid <ArrowUpRight /></a>
            </div>
          </div>
        </div>
      </section>
    </main>
    <footer className="site-footer" data-theme="light">
      <div className="container footer-inner">
        <a className="brand-link" href="#top" aria-label="02/ONE.work home"><Brand /></a>
        <span>FROM ZERO TO ONE. © {new Date().getFullYear()}</span>
        <a href="#top">BACK TO TOP ↑</a>
      </div>
    </footer>
  </div>;
}
