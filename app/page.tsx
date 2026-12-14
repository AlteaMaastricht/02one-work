import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import ProjectArt from "@/components/project-art";
import SiteExperience from "@/components/site-experience";
import { projectPath, projects } from "@/lib/projects";
import { homeDescription, homeTitle, pageMetadata, siteName, siteUrl } from "@/lib/seo";

export const metadata = pageMetadata(homeTitle, homeDescription, "/");

const graph = [
  {
    "@type": "WebSite",
    "@id": `${siteUrl}#website`,
    name: siteName,
    alternateName: "02/ONE",
    url: siteUrl,
    inLanguage: "en",
  },
  {
    "@type": "CollectionPage",
    "@id": `${siteUrl}#page`,
    url: siteUrl,
    name: homeTitle,
    description: homeDescription,
    isPartOf: { "@id": `${siteUrl}#website` },
    mainEntity: {
      "@type": "ItemList",
      name: "Selected work",
      itemListElement: projects.map(({ slug, title }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: title,
        url: new URL(projectPath(slug), siteUrl).href,
      })),
    },
  },
];

export default function Home() {
  return (
    <>
      <JsonLd graph={graph} />
      <SiteExperience>
        <div className="project-grid">
          {projects.map((project, index) => (
            <article className="project-card" key={project.slug} data-card>
              <Link className="project-main-link" href={projectPath(project.slug)} prefetch={false}
                aria-label={`${project.title} case study`}>
                <div className="project-visual" aria-hidden="true" data-nosnippet>
                  <div className="project-visual-inner"><ProjectArt kind={project.art} /></div>
                  <span className="project-open"><ArrowUpRight size={18} /></span>
                </div>
                <div className="project-info">
                  <div className="project-meta">
                    <span>{String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
                    <span>{project.type}</span>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <span className="project-detail">{project.note}</span>
                  <div className="project-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
                </div>
              </Link>
              <div className="project-links">
                {project.demo && <a className="project-source" href={project.demo} target="_blank" rel="noreferrer">
                  Try {project.title} <ArrowUpRight size={13} />
                </a>}
                <a className="project-source" href={project.source} target="_blank" rel="noreferrer"
                  aria-label={`Source code for ${project.title} on GitHub`}>
                  Source code <ArrowUpRight size={13} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </SiteExperience>
    </>
  );
}
