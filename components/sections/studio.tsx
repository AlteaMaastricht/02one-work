import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { SectionHeading } from "../section-heading";
import styles from "./studio.module.css";

export function Perspective() {
  return (
    <section className={`container section ${styles.manifesto}`}>
      <SectionHeading>Point of view</SectionHeading>
      <div className="section-lead">
        <h2>
          Ideas are easy.
          <br />
          Making them work
          <br />
          is the work<span>.</span>
        </h2>
        <div>
          <p>
            A bid team needs to know which clause a recommendation rests on. A planner needs to know if
            the last visit still fits before the shift ends. Those questions shape what I build.
          </p>
          <a className="text-link" href="#principle">
            See the process <ArrowDownRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className="container section">
      <SectionHeading>About & toolkit</SectionHeading>
      <div className="section-lead">
        <h2>
          Analytical thinking.
          <br />
          Practical building<span>.</span>
        </h2>
        <div>
          <p>
            My background is in Business Analytics. I work across applied AI, data and operations
            research, building software that makes a decision easier to inspect.
          </p>
          <p>I work in Spanish, Dutch and English.</p>
        </div>
      </div>
      <dl className={styles.tools}>
        <div>
          <dt>AI</dt>
          <dd>LLM applications · Agent workflows · Explainable AI</dd>
        </div>
        <div>
          <dt>Software</dt>
          <dd>Python · C++ · FastAPI</dd>
        </div>
        <div>
          <dt>Data analytics</dt>
          <dd>SQL · PyTorch · NumPy</dd>
        </div>
        <div>
          <dt>Optimization</dt>
          <dd>PuLP · NetworkX · MILP</dd>
        </div>
      </dl>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className={`section ${styles.contact}`}>
      <div className="container">
        <SectionHeading>Contact</SectionHeading>
        <div className="section-lead">
          <h2>
            What are you
            <br />
            working on<span>?</span>
          </h2>
          <div className={styles.contacts}>
            <a href="mailto:arthur.altea@gmail.com">
              Email <ArrowUpRight />
            </a>
            <a href="https://www.linkedin.com/in/arthur-maars/" target="_blank" rel="noreferrer">
              LinkedIn <ArrowUpRight />
            </a>
            <a href="https://github.com/AlteaMaastricht" target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight />
            </a>
            <a href="https://tenders.02one.work/" target="_blank" rel="noreferrer">
              SuitBid <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
