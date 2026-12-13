import { ArrowDown, ArrowUpRight, Github, Linkedin } from "lucide-react";
import SiteExperience from "@/components/site-experience";
import { HeroView, StoryView } from "@/components/scene-views";
import { SectionIndex } from "@/components/section-index";
import { Work } from "@/components/work";

const chapters = [
  { n: "01", label: "THE ORIGIN", title: <>Everything<br />starts somewhere.</>, copy: "A clear question. A real constraint. A problem worth solving. Every useful system starts with a point of intent." },
  { n: "02", label: "DECONSTRUCT", title: <>Make complexity<br />legible.</>, copy: "Break the problem into signals, components and relationships. Find what matters. Discard what does not." },
  { n: "03", label: "CONNECT", title: <>Structure creates<br />intelligence.</>, copy: "Connect data, tools and decisions into a coherent system. The parts become more useful together than they are alone." },
  { n: "04", label: "MAKE IT REAL", title: <>From zero<br />to one<span className="accent">.</span></>, copy: "Not another concept deck. A working product: tested, useful and ready to evolve. The point is not to describe the possible. It is to build it." },
];

export default function Home() {
  return <SiteExperience>
    <main id="main">
      <section id="top" className="hero" data-theme="light">
        <div className="hero-bg" aria-hidden="true"><HeroView /><div className="hero-blur hero-blur-3" /><div className="hero-blur hero-blur-2" /><div className="hero-blur hero-blur-1" /><div className="hero-fade" /></div>
        <div className="container hero-inner">
          <div className="hero-main">
            <div className="hero-kicker" data-intro><span className="status-pip" /> Applied AI and Data-Driven Decision</div>
            <h1 className="hero-title"><span className="hero-line"><span className="hero-line-inner">FROM ZERO</span></span><span className="hero-line hero-line-two"><span className="hero-line-inner">TO <i>ONE</i><b>.</b></span><span className="hero-underline" aria-hidden="true" /></span></h1>
            <p className="hero-copy" data-intro>We turn complex problems into <em>intelligent products.</em></p>
            <div className="hero-actions" data-intro><a className="button button-primary" href="#work">Explore selected work <ArrowDown size={16} /></a><a className="button button-outline" href="#contact">Start a conversation <ArrowUpRight size={16} /></a></div>
          </div>
        </div>
        <div className="container"><div className="hero-footer" data-intro><span>SCROLL TO EXPLORE <ArrowDown size={13} /></span></div></div>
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
        <div className="story">
          <div className="story-stage">
            <div className="stage-grid" aria-hidden="true" />
            <StoryView />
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

      <Work />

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
            <div><span className="toolkit-number">03</span><h3>Data-analytics</h3><p>SQL · PyTorch · NumPy</p></div>
            <div><span className="toolkit-number">04</span><h3>Optimization</h3><p>PuLP · NetworkX · MILP</p></div>
          </div>
        </div>
      </section>

      <section id="contact" className="contact" data-theme="light">
        <div className="container contact-inner">
          <SectionIndex left="05 / CONTACT" right="LET&apos;S BUILD SOMETHING USEFUL." />
          <div className="contact-grid">
            <h2 className="contact-title" data-split>Want to find a solution for workflow automations and data-driven decisions<span className="accent">?</span></h2>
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
    <footer className="site-footer" data-theme="light"><div className="container footer-inner"><a className="brand" href="#top"><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a><span>FROM ZERO TO ONE. © {new Date().getFullYear()}</span><a href="#top">BACK TO TOP ↑</a></div></footer>
  </SiteExperience>;
}
