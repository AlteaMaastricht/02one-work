import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Brand from "@/components/brand";
import JsonLd from "@/components/json-ld";
import ProjectArt from "@/components/project-art";
import { projectPath, projects } from "@/lib/projects";
import { pageMetadata, siteName, siteUrl } from "@/lib/seo";
import styles from "./case.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

async function getProject({ params }: Props) {
  const { slug } = await params;
  return projects.find(project => project.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const project = await getProject(props);
  return pageMetadata(`${project.searchTitle} | ${siteName}`, project.description, projectPath(project.slug), project);
}

export default async function ProjectPage(props: Props) {
  const project = await getProject(props);
  const index = projects.indexOf(project);
  const nextProject = projects[(index + 1) % projects.length];
  const url = new URL(projectPath(project.slug), siteUrl).href;
  const graph = [
    {
      "@type": "WebPage",
      url,
      name: project.searchTitle,
      description: project.description,
      inLanguage: "en",
      isPartOf: { "@type": "WebSite", "@id": `${siteUrl}#website`, name: siteName, url: siteUrl },
      breadcrumb: { "@id": `${url}#breadcrumb` },
      about: {
        "@type": "SoftwareSourceCode",
        name: project.title,
        codeRepository: project.source,
        description: project.description,
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: siteName, item: siteUrl },
        { "@type": "ListItem", position: 2, name: project.title, item: url },
      ],
    },
  ];

  return (
    <div className="site-shell">
      <JsonLd graph={graph} />
      <div className="container">
        <header className={styles.header}>
          <Link className="brand-link" href="/" aria-label="02/ONE.work home" prefetch={false}><Brand /></Link>
          <Link href="/#work" className="text-arrow" prefetch={false}><ArrowLeft size={16} />Selected work</Link>
        </header>
        <main>
          <article>
            <div className={styles.lead}>
              <div>
                <span className="section-eyebrow">{String(index + 1).padStart(2, "0")} / {project.type}</span>
                <h1 className="display">{project.title}<span className="accent">.</span></h1>
                <p>{project.description}</p>
                <div className="project-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
              </div>
              <div className="project-visual" aria-hidden="true" data-nosnippet>
                <ProjectArt kind={project.art} />
              </div>
            </div>
            <div className={styles.details}>
              <h2>{project.question}</h2>
              <div className={styles.copy}>
                <p>{project.problem}</p>
                <h3>Approach</h3>
                <p>{project.method}</p>
                <h3>What the tests showed</h3>
                <p>{project.result}</p>
                <p>{project.limit}</p>
                <div className={styles.links}>
                  <a className="button button-primary" href={project.source}>
                    Code and results on GitHub <ArrowUpRight size={15} />
                  </a>
                  {project.demo && <a className="text-arrow" href={project.demo}>Try {project.title} <ArrowUpRight size={15} /></a>}
                </div>
              </div>
            </div>
          </article>
          <nav className={styles.next} aria-label="More projects">
            <span className="micro-label">Next project</span>
            <Link href={projectPath(nextProject.slug)}>{nextProject.title} <ArrowRight /></Link>
          </nav>
        </main>
      </div>
    </div>
  );
}
