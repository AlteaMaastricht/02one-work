"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Github, Linkedin, Mail, Menu, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ZeroOneScene=dynamic(()=>import("./zero-one-scene"),{ssr:false});
const projects=[
 {n:"01",type:"APPLIED AI / AGENTIC WORKFLOW",title:"SuitBid",desc:"An AI tender-intelligence assistant. It screens Dutch and English public tenders, extracts requirements, matches evidence and drafts cited bid/no-bid memos for human review.",note:"Portfolio prototype · Evaluation in progress",tags:["Python","LLM agents","FastAPI","Evaluation"],url:"https://tenders.02one.work/",source:"https://github.com/AlteaMaastricht/tender-copilot",art:"suit"},
 {n:"02",type:"OPTIMIZATION / C++",title:"Consultancy Routing Optimizer",desc:"A multithreaded C++17 simulated-annealing solver that assigns and routes consultants across candidate orders, balancing revenue and labour cost.",note:"Feasibility validation · Synthetic instance generator · Tests",tags:["C++17","Simulated annealing","Optimization"],url:"https://github.com/AlteaMaastricht/consultancy-routing-optimizer",art:"route"},
 {n:"03",type:"MACHINE LEARNING / API",title:"Market Anomaly Detector",desc:"A FastAPI service that flags unusual daily market behaviour using engineered time-series features and an Isolation Forest / Elliptic Envelope ensemble.",note:"Real-market performance has not been established.",tags:["Python","scikit-learn","FastAPI","WebSockets"],url:"https://github.com/AlteaMaastricht/market-anomaly-detector",art:"market"},
 {n:"04",type:"RESEARCH / EXPLAINABLE AI",title:"Asymmetric Feature Interactions",desc:"Bachelor thesis research into directional feature interactions in neural networks, comparing gradient-based measures, causal-graph approaches and DAG-ordered Shapley methods.",note:"Methodological limitations · Evaluation design",tags:["PyTorch","SHAP","NOTEARS","PCMCI"],url:"https://github.com/AlteaMaastricht/asymmetric-feature-interactions",art:"research"},
 {n:"05",type:"AI / SEARCH ALGORITHMS",title:"Catchup Game-Playing Engine",desc:"A C++ game-playing engine using negamax alpha-beta search, iterative deepening, transposition tables and move-ordering heuristics.",note:"Python interface · Tests and benchmarks",tags:["C++17","Alpha-beta","Search"],url:"https://github.com/AlteaMaastricht/catchup-ai-engine",art:"engine"},
 {n:"06",type:"OPERATIONS RESEARCH / NETWORKS",title:"Last-Mile Delivery Network",desc:"A consulting case redesigning a parcel-delivery network in Maastricht, optimizing service-point and parcel-locker locations using network analysis and mathematical optimization.",note:"Scenario evaluation · Spatial network modelling",tags:["Python","NetworkX","OR-Tools","GIS"],url:"https://github.com/AlteaMaastricht/maastricht-service-point-optimization",art:"map"}
];
const chapters=[
 {n:"01",label:"THE ORIGIN",title:<>Everything<br/>starts somewhere.</>,copy:"A clear question. A real constraint. A problem worth solving. Every useful system starts with a point of intent."},
 {n:"02",label:"DECONSTRUCT",title:<>Make complexity<br/>legible.</>,copy:"Break the problem into signals, components and relationships. Find what matters. Discard what does not."},
 {n:"03",label:"CONNECT",title:<>Structure creates<br/>intelligence.</>,copy:"Connect data, tools and decisions into a coherent system. The parts become more useful together than they are alone."},
 {n:"04",label:"MAKE IT REAL",title:<>From zero<br/>to one<span className="accent">.</span></>,copy:"Not another concept deck. A working product: tested, useful and ready to evolve. The point is not to describe the possible. It is to build it."}
];
function Art({kind}:{kind:string}){
 if(kind==="suit")return <div className="art suit-art"><div className="window"><div className="window-bar"><i/><i/><i/><span>SUITBID / TENDER ANALYSIS</span></div><div className="doc"><small>TENDER / NL-2026-041</small><b>Framework agreement</b><i/><i/><i/><div className="match"><span>REQUIREMENT MATCH</span><strong>86%</strong></div><div className="bar"><i/></div></div><div className="side"><small>AI ANALYSIS</small><b>12</b><span>Requirements found</span><b>08</b><span>Evidence matched</span><em>REVIEW REQUIRED</em></div></div></div>;
 if(kind==="route"||kind==="map")return <div className={"art route-art "+kind}><svg viewBox="0 0 520 260" aria-hidden="true"><g className="grid-lines">{Array.from({length:8},(_,i)=><path key={i} d={`M0 ${i*37+8}H520`}/>)}</g><path className="route-line muted-line" d="M58 198L135 88L220 156L310 54L455 125"/><path className="route-line" d="M58 198L135 88L220 156L310 54L455 125"/>{[[58,198],[135,88],[220,156],[310,54],[455,125]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i===0||i===4?8:5}/>)}</svg><small>{kind==="map"?"NETWORK / MAASTRICHT":"OPTIMIZATION / ROUTE 004"}</small></div>;
 if(kind==="market")return <div className="art market-art"><div><small>MARKET SIGNAL / 24H</small><b>ANOMALY DETECTED</b></div><svg viewBox="0 0 520 240" aria-hidden="true"><path className="market-area" d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48V240H0Z"/><path className="market-line" d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48"/><circle cx="352" cy="40" r="7"/></svg></div>;
 if(kind==="research")return <div className="art research-art"><div>∂² f / ∂xᵢ ∂xⱼ</div><section>{Array.from({length:25},(_,i)=><i key={i} style={{opacity:.15+((i*13)%9)/12}}/>)}</section><small>FEATURE INTERACTION MATRIX</small></div>;
 return <div className="art engine-art"><div className="tree"><b>MAX</b><i/><section><span>MIN</span><span>MIN</span><span>MIN</span></section></div><small>SEARCH TREE / DEPTH 06</small></div>;
}
export default function SiteExperience(){
 const [menu,setMenu]=useState(false);
 const progress=useRef(0);
 const story=useRef<HTMLElement>(null);
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  gsap.registerPlugin(ScrollTrigger);
  const node=root.current;if(!node)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced){progress.current=1;return;}
  const ctx=gsap.context(()=>{
   gsap.fromTo(".hero-kicker,.hero-title-line,.hero-copy,.hero-actions,.hero-index",{y:28,opacity:0},{y:0,opacity:1,duration:.9,stagger:.09,ease:"power3.out",delay:.12});
   gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el=>gsap.fromTo(el,{y:34,opacity:0},{y:0,opacity:1,duration:.85,ease:"power3.out",scrollTrigger:{trigger:el,start:"top 88%",once:true}}));
   if(story.current)ScrollTrigger.create({trigger:story.current,start:"top top",end:"bottom bottom",scrub:.8,onUpdate:self=>{progress.current=self.progress;gsap.set(".scene-progress i",{scaleX:self.progress});}});
   gsap.to(".hero-orbit-a",{rotation:360,duration:42,repeat:-1,ease:"none"});
   gsap.to(".hero-orbit-b",{rotation:-360,duration:58,repeat:-1,ease:"none"});
  },node);
  return()=>ctx.revert();
 },[]);
 const close=()=>setMenu(false);
 return <div ref={root} className="site-shell antialiased">
  <a className="skip-link" href="#main">Skip to content</a>
  <header className="site-header sticky top-0 z-50">
   <a className="brand" href="#top" aria-label="02/ONE home"><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a>
   <div className="header-note">INDEPENDENT APPLIED AI STUDIO</div>
   <button className="mobile-menu-button" onClick={()=>setMenu(!menu)} aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu}>{menu?<X size={20}/>:<Menu size={20}/>}</button>
   <nav className={menu?"main-nav is-open":"main-nav"} aria-label="Main navigation">
    <a href="#work" onClick={close}>Selected work</a><a href="#principle" onClick={close}>The principle</a><a href="#about" onClick={close}>About</a><a className="nav-contact" href="#contact" onClick={close}>Let's talk <ArrowUpRight size={14}/></a>
   </nav>
  </header>
  <main id="main">
   <section id="top" className="hero-section">
    <div className="hero-grid" aria-hidden="true"/>
    <div className="hero-content">
     <div className="hero-kicker"><span className="status-pip"/> IDEAS INTO SYSTEMS. SYSTEMS INTO PRODUCTS.</div>
     <h1 className="hero-title"><span className="hero-title-line">FROM ZERO</span><span className="hero-title-line hero-title-outline">TO <i>ONE</i><b>.</b></span></h1>
     <div className="hero-bottom"><p className="hero-copy">We turn complex problems into <em>intelligent products.</em></p><div className="hero-aside"><span className="micro-label">WHAT WE BUILD</span><p>AI agents / Applied intelligence / Decision systems / Automation</p></div></div>
     <div className="hero-actions"><a className="button button-lime" href="#work">Explore selected work <ArrowDown size={15}/></a><a className="text-arrow" href="#contact">Start a conversation <ArrowUpRight size={15}/></a></div>
    </div>
    <div className="hero-art" aria-hidden="true"><div className="hero-orbit hero-orbit-a"><span/><i/><b/></div><div className="hero-orbit hero-orbit-b"><span/><i/></div><div className="hero-core"><div className="hero-core-inner">02<span>/</span>1</div></div><div className="hero-art-label label-top">FIG. 001 <span>—</span> INITIAL CONDITION</div><div className="hero-art-label label-bottom">POTENTIAL / UNDEFINED</div><div className="hero-coordinates">51° 11′ N<br/>05° 46′ E</div></div>
    <div className="hero-footer"><span>APPLIED AI · ENGINEERING · SYSTEMS</span><span>SCROLL TO EXPLORE <ArrowDown size={12}/></span><span>MAASTRICHT / NL</span></div>
   </section>
   <section className="manifesto-section">
    <div className="section-index" data-reveal><span>01 / THE POINT OF VIEW</span><span>THINK CLEAR. BUILD REAL.</span></div>
    <div className="manifesto-grid"><h2 data-reveal>Ideas are easy.<br/><span>Making them work</span><br/>is the work<span className="accent">.</span></h2><div className="manifesto-copy" data-reveal><span className="micro-label">THE 02/ONE MINDSET</span><p>We move from ambiguous problems to working systems through clear thinking, rapid experimentation and careful engineering.</p><p>Not technology for its own sake. Practical intelligence, built around the problem it needs to solve.</p><a className="text-arrow" href="#principle">See how we think <ArrowDown size={14}/></a></div></div>
    <div className="manifesto-foot"><span>01 — UNDERSTAND THE PROBLEM</span><span>02 — ENGINEER THE SOLUTION</span><span>03 — PROVE IT WORKS</span></div>
   </section>
   <section id="principle" ref={story} className="principle-section">
    <div className="principle-head"><div><span className="section-eyebrow">02 / THE 02—ONE PRINCIPLE</span><h2>From a thought<br/>to something real<span className="accent">.</span></h2></div><p>Follow the transformation. One point becomes a structure. A structure becomes a system. A system becomes a product.</p></div>
    <div className="story-layout"><div className="story-chapters">{chapters.map(c=><article className="story-chapter" key={c.n}><div className="chapter-meta"><span>{c.n}</span><span>{c.label}</span></div><h3>{c.title}</h3><p>{c.copy}</p><span className="chapter-foot">02/ONE — {c.n} / 04</span></article>)}</div>
     <div className="story-stage"><div className="story-stage-inner"><div className="scene-topline"><span><i/> LIVE SYSTEM STUDY</span><span>NODE FIELD / 072</span></div><div className="scene-canvas" aria-hidden="true"><ZeroOneScene progress={progress}/></div><div className="scene-bottomline"><span>IDEA <i>→</i> STRUCTURE <i>→</i> PRODUCT</span><span>SCROLL TO MORPH</span></div><div className="scene-progress"><i/></div><div className="scene-corner scene-corner-tl"/><div className="scene-corner scene-corner-br"/></div></div>
    </div>
    <div className="principle-outro"><span className="outro-mark">02<span>/</span>ONE</span><p>Less talk about the possible.<br/><strong>More proof in what works.</strong></p><a href="#work">See the work <ArrowUpRight size={14}/></a></div>
   </section>
   <section id="work" className="work-section">
    <div className="section-index" data-reveal><span>03 / SELECTED WORK</span><span>BUILT, TESTED, ITERATED.</span></div>
    <div className="work-heading" data-reveal><h2>Proof of work<span className="accent">.</span></h2><p>A selection of independent and academic projects. Clear problem definitions, measurable behaviour and software that can be tested.</p></div>
    <div className="project-grid">{projects.map(p=><article className="project-card" key={p.n} data-reveal>
     <a className="project-main-link" href={p.url} target="_blank" rel="noreferrer" aria-label={`Open ${p.title}`}><div className="project-visual"><Art kind={p.art}/><span className="project-open"><ArrowUpRight size={18}/></span></div><div className="project-info"><div className="project-meta"><span>{p.n} / 06</span><span>{p.type}</span></div><h3>{p.title}</h3><p>{p.desc}</p><span className="project-detail">{p.note}</span><div className="project-tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div></div></a>
     {p.source&&<a className="project-source" href={p.source} target="_blank" rel="noreferrer">SOURCE CODE <ArrowUpRight size={12}/></a>}
    </article>)}</div>
   </section>
   <section id="about" className="about-section">
    <div className="section-index" data-reveal><span>04 / THE BUILDER</span><span>BUSINESS ANALYTICS × APPLIED AI</span></div>
    <div className="about-grid"><div className="about-title" data-reveal><span className="section-eyebrow">ARTHUR MAARSCHALKERWEERD</span><h2>Analytical<br/>thinking.<br/><em>Practical</em><br/>building<span className="accent">.</span></h2></div>
     <div className="about-content" data-reveal><p className="about-lead">I build at the intersection of applied AI, data and business problem-solving.</p><p>My background is in Business Analytics. I enjoy taking an ambiguous business or operational problem, understanding the data and constraints, and turning it into something that works.</p><p>My projects span LLM-powered workflows, machine learning, explainability, search algorithms and operations research. I care about more than a convincing demo: I make assumptions explicit, validate outputs and understand where a system fails.</p>
      <div className="about-facts"><div><span>BASE</span><b>Maastricht, Netherlands</b></div><div><span>EDUCATION</span><b>BSc Business Analytics · Maastricht University</b></div><div><span>LANGUAGES</span><b>Spanish · Dutch · English</b></div><div><span>FOCUS</span><b>Applied AI · Agentic systems · Decision software</b></div></div>
      <div className="about-links"><a href="https://github.com/AlteaMaastricht" target="_blank" rel="noreferrer"><Github size={16}/> GitHub <ArrowUpRight size={13}/></a><a href="https://www.linkedin.com/in/arthur-maars/" target="_blank" rel="noreferrer"><Linkedin size={16}/> LinkedIn <ArrowUpRight size={13}/></a></div>
     </div>
    </div>
   </section>
   <section className="toolkit-section"><div className="section-index" data-reveal><span>05 / TOOLKIT</span><span>THE RIGHT TOOL FOR THE PROBLEM.</span></div><div className="toolkit-grid">
    <div data-reveal><span className="toolkit-number">01</span><h3>AI & intelligence</h3><p>LLM applications · Agent workflows · NLP · PyTorch · scikit-learn · Explainable AI</p></div>
    <div data-reveal><span className="toolkit-number">02</span><h3>Software & APIs</h3><p>Python · C++ · FastAPI · Flask · REST · Git · Docker · pytest</p></div>
    <div data-reveal><span className="toolkit-number">03</span><h3>Data & analytics</h3><p>SQL · PostgreSQL · MySQL · pandas · NumPy · SciPy · R</p></div>
    <div data-reveal><span className="toolkit-number">04</span><h3>Optimization</h3><p>OR-Tools · PuLP · NetworkX · MILP · Simulated Annealing</p></div>
   </div></section>
   <section id="contact" className="contact-section"><div className="contact-orbit" aria-hidden="true"><span>02</span><i/></div><div className="contact-content" data-reveal><span className="section-eyebrow">06 / OPEN THE LOOP</span><h2>Have a real problem<br/>worth building for<span className="accent">?</span></h2><p>Interested in applied AI, agentic workflows and data-driven software that creates practical value. Let's make something useful.</p><a className="button button-lime" href="mailto:arthur.altea@gmail.com">Start a conversation <ArrowUpRight size={16}/></a></div><div className="contact-meta"><a href="mailto:arthur.altea@gmail.com"><Mail size={14}/> ARTHUR.ALTEA@GMAIL.COM</a><span>MAASTRICHT / NL</span></div></section>
  </main>
  <footer className="site-footer"><a className="brand" href="#top"><span className="brand-symbol">02</span><span className="brand-slash">/</span><span>ONE</span><span className="brand-period">.</span></a><span>FROM ZERO TO ONE. © {new Date().getFullYear()}</span><a href="#top">BACK TO TOP ↑</a></footer>
 </div>;
}
