import JsonLd from "@/components/json-ld";
import SiteExperience from "@/components/site-experience";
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
    "@type": "Organization",
    "@id": `${siteUrl}#organization`,
    name: siteName,
    url: siteUrl,
    description: homeDescription,
  },
  {
    "@type": "WebPage",
    "@id": `${siteUrl}#page`,
    url: siteUrl,
    name: homeTitle,
    description: homeDescription,
    isPartOf: { "@id": `${siteUrl}#website` },
    about: { "@id": `${siteUrl}#organization` },
    inLanguage: "en",
  },
];

export default function Home() {
  return <><JsonLd graph={graph} /><SiteExperience /></>;
}
