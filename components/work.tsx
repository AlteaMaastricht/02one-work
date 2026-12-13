import { ArrowUpRight } from "lucide-react";
import { SectionIndex } from "./section-index";

const projects = [
  { n: "01", type: "APPLIED AI / AGENTIC WORKFLOW", title: "SuitBid", desc: "An AI tender-intelligence assistant. It screens Dutch and English public tenders, extracts requirements, matches evidence and drafts cited bid/no-bid memos for human review.", note: "Portfolio prototype · Evaluation in progress", tags: ["Python", "LLM agents", "FastAPI", "Evaluation"], url: "https://tenders.02one.work/", source: "https://github.com/AlteaMaastricht/tender-copilot", art: "suit" },
  { n: "02", type: "OPTIMIZATION / C++", title: "Consultancy Routing Optimizer", desc: "A multithreaded C++17 simulated-annealing solver that assigns and routes consultants across candidate orders, balancing revenue and labour cost.", note: "Feasibility validation · Synthetic instance generator · Tests", tags: ["C++17", "Simulated annealing", "Optimization"], url: "https://github.com/AlteaMaastricht/consultancy-routing-optimizer", art: "route" },
  { n: "03", type: "MACHINE LEARNING / API", title: "Market Anomaly Detector", desc: "A FastAPI service that flags unusual daily market behaviour using engineered time-series features and an Isolation Forest / Elliptic Envelope ensemble.", note: "Real-market performance has not been established.", tags: ["Python", "scikit-learn", "FastAPI", "WebSockets"], url: "https://github.com/AlteaMaastricht/market-anomaly-detector", art: "market" },
  { n: "04", type: "RESEARCH / EXPLAINABLE AI", title: "Asymmetric Feature Interactions", desc: "Bachelor thesis research into directional feature interactions in neural networks, comparing gradient-based measures, causal-graph approaches and DAG-ordered Shapley methods.", note: "Methodological limitations · Evaluation design", tags: ["PyTorch", "SHAP", "NOTEARS", "PCMCI"], url: "https://github.com/AlteaMaastricht/asymmetric-feature-interactions", art: "research" },
  { n: "05", type: "AI / SEARCH ALGORITHMS", title: "Catchup Game-Playing Engine", desc: "A C++ game-playing engine using negamax alpha-beta search, iterative deepening, transposition tables and move-ordering heuristics.", note: "Python interface · Tests and benchmarks", tags: ["C++17", "Alpha-beta", "Search"], url: "https://github.com/AlteaMaastricht/catchup-ai-engine", art: "engine" },
  { n: "06", type: "OPERATIONS RESEARCH / NETWORKS", title: "Last-Mile Delivery Network", desc: "A consulting case redesigning a parcel-delivery network in Maastricht, optimizing service-point and parcel-locker locations using network analysis and mathematical optimization.", note: "Scenario evaluation · Spatial network modelling", tags: ["Python", "NetworkX", "OR-Tools", "GIS"], url: "https://github.com/AlteaMaastricht/maastricht-service-point-optimization", art: "map" },
];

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

export function Work() {
  return (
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
  );
}
