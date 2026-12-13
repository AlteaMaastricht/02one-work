import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { projects } from "@/lib/projects";
import { caseStudies, isCaseSlug } from "@/lib/case-studies";
import { ProjectArt } from "../project-art";
import { SectionHeading } from "../section-heading";
import styles from "./work.module.css";

export function Work() {
  return (
    <section id="work" className="section container" aria-labelledby="work-title">
      <SectionHeading>
        Selected work <span>01 — 06</span>
      </SectionHeading>
      <div className="section-lead">
        <h2 id="work-title">
          Proof of work<span>.</span>
        </h2>
        <p>
          Independent and academic projects. Inspect the methods, open the source and see where each
          system reaches its limits.
        </p>
      </div>
      <div className={styles.grid}>
        {projects.map((p) => {
          const study = p.study && isCaseSlug(p.study) ? caseStudies[p.study] : null;
          const external = study ? {} : { target: "_blank", rel: "noreferrer" };
          const target = study ? `/work/${p.study}/` : p.url;
          return (
            <article key={p.n} className={styles.card}>
              <div className={`project-plate ${styles.visual}`}>
                <div aria-hidden="true">
                  <ProjectArt kind={p.art} />
                </div>
                <a
                  href={target}
                  {...external}
                  aria-label={study ? `Read the ${p.title} case study` : `Open ${p.title} source code`}
                />
                {study && (
                  <details className={styles.drawer}>
                    <summary className="micro" aria-label={`Preview result for ${p.title}`}>
                      Result <Plus size={14} />
                    </summary>
                    <div className={styles.preview}>
                      <small className="micro">{study.resultLabel}</small>
                      <strong>{study.resultValue}</strong>
                      <p>{study.sample}</p>
                      <a className="text-link" href={target}>
                        Read case study <ArrowRight size={15} />
                      </a>
                    </div>
                  </details>
                )}
              </div>
              <div className={`micro ${styles.meta}`}>
                <span>{p.n} / 06</span>
                <span>{p.type}</span>
              </div>
              <h3>
                <a href={target} {...external}>
                  {p.title}
                </a>
              </h3>
              <p>{p.desc}</p>
              <p className={styles.note}>{p.note}</p>
              <ul className={styles.tags}>
                {p.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              <div className={styles.links}>
                {study && (
                  <a href={target}>
                    Read case study <ArrowRight size={15} />
                  </a>
                )}
                {p.source && (
                  <a href={p.url} target="_blank" rel="noreferrer">
                    Live prototype <ArrowUpRight size={14} />
                  </a>
                )}
                <a href={p.source ?? p.url} target="_blank" rel="noreferrer">
                  Source code <ArrowUpRight size={14} />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
