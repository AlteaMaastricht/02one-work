import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { ProjectArt } from "@/components/project-art";
import { caseStudies, isCaseSlug } from "@/lib/case-studies";
import { projects } from "@/lib/projects";
import styles from "./case.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(caseStudies).map((slug) => ({ slug }));
}
type PageProps = { params: Promise<{ slug: string }> };

function getCase(slug: string) {
  const project = projects.find((p) => p.study === slug);
  if (!isCaseSlug(slug) || !project) notFound();
  return { project, study: caseStudies[slug] };
}
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { project } = getCase(slug);
  const url = `/work/${slug}/`;
  const title = `${project.title} — 02/ONE`;
  const description = project.desc;
  const image = `/previews/${slug}.png`;
  return {
    title: project.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "article",
      siteName: "02/ONE",
      url,
      images: [
        { url: image, width: 1200, height: 630, type: "image/png", alt: project.title + " case study" },
      ],
    },
    twitter: { title, description, card: "summary_large_image", images: [image] },
  };
}
export default async function CaseStudy({ params }: PageProps) {
  const { slug } = await params;
  const { project, study } = getCase(slug);
  const next = projects.find((p) => p.study && p.study !== slug)!;
  return (
    <main id="main" tabIndex={-1} className={`container ${styles.page}`}>
      <a className="text-link" href="/#work">
        <ArrowLeft size={15} /> Selected work
      </a>
      <header className={styles.head}>
        <p className="micro">
          {project.n} / Case study <span> — </span> {project.type}
        </p>
        <h1>
          {project.title}
          <span>.</span>
        </h1>
        <p className={styles.subtitle}>{study.headline}</p>
      </header>
      <div className={styles.spread}>
        <div className={`project-plate ${styles.art}`} aria-hidden="true">
          <ProjectArt kind={project.art} />
        </div>
        <aside className={styles.result}>
          <span className="micro">{study.resultLabel}</span>
          <strong>{study.resultValue}</strong>
          <p>{study.sample}</p>
          <a className="text-link" href={study.evidence} target="_blank" rel="noreferrer">
            {study.artifact}
            <ArrowUpRight size={15} />
          </a>
        </aside>
      </div>
      <div className={styles.editorial}>
        <section>
          <h2>The question</h2>
          <div>
            <h3>{study.question}</h3>
            <p>{study.context}</p>
          </div>
        </section>
        <section>
          <h2>Method</h2>
          <div>
            <p>{study.method}</p>
            <div className={styles.steps}>
              {study.stages.map(([label, detail], i) => (
                <details key={label} name="method">
                  <summary>
                    <span className="micro">0{i + 1}</span>
                    {label}
                    <Plus size={17} />
                  </summary>
                  <p>{detail}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section>
          <h2>Result & limits</h2>
          <div>
            <p>{study.result}</p>
            <p>{study.limit}</p>
            <div className={styles.links}>
              <a
                className="button"
                href={project.source ?? project.url}
                target="_blank"
                rel="noreferrer"
              >
                Source code <ArrowUpRight size={15} />
              </a>
              {project.source && (
                <a className="text-link" href={project.url} target="_blank" rel="noreferrer">
                  Live prototype <ArrowUpRight size={15} />
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
      <a className={styles.next} href={`/work/${next.study}/`}>
        <span className="micro">Next case study</span>
        <strong>{next.title}</strong>
        <ArrowRight />
      </a>
    </main>
  );
}
