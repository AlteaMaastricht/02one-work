import { ArrowDown, ArrowDownRight, ArrowRight } from "lucide-react";
import HeroScene from "../hero-scene";
import styles from "./hero.module.css";

export function Hero() {
  return (
    <section className={`container ${styles.hero}`} aria-labelledby="hero-title">
      <div className={styles.spread}>
        <div className={styles.intro}>
          <p className={`micro ${styles.kicker}`}>
            <i aria-hidden="true" />
            Independent applied AI studio
          </p>
          <h1 id="hero-title">
            From zero
            <br />
            to one<span>.</span>
          </h1>
          <p className={styles.copy}>
            I build tools for the decisions inside a working day, from reading a tender to planning a
            route.
          </p>
          <div className={styles.actions}>
            <a className="button" href="#work">
              Explore selected work <ArrowDown size={16} />
            </a>
            <a className="text-link" href="#contact">
              Get in touch <ArrowDownRight size={15} />
            </a>
          </div>
        </div>
        <figure className={styles.figure}>
          <HeroScene />
          <figcaption className="micro">
            <span>
              Fig. 01 <i>/</i> Origin
            </span>
            <a href="#principle">
              Follow the form <ArrowDown size={13} />
            </a>
          </figcaption>
        </figure>
      </div>
      <nav className={`micro ${styles.foot}`} aria-label="Featured case studies">
        <span>Case studies</span>
        <a href="/work/suitbid/">
          SuitBid <ArrowRight size={13} />
        </a>
        <a href="/work/consultancy-routing-optimizer/">
          Consultancy routing <ArrowRight size={13} />
        </a>
      </nav>
    </section>
  );
}
