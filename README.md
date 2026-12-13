# 02/ONE.work

A Next.js App Router portfolio and applied-AI studio site. Editorial typography meets a custom Three.js node system and GSAP scroll choreography.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS v4 (PostCSS integration)
- GSAP + ScrollTrigger + SplitText for scroll-led motion, Lenis for smooth wheel scrolling (desktop only)
- Three.js + React Three Fiber with custom shaders for the 02 → ONE transformation
- Archivo (variable width) and Geist Mono, self-hosted via Fontsource + `next/font/local`
- Lucide React icons

## Local development
Requires Node.js 22+ and npm.

```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Production build
```bash
npm run typecheck
npm run build
```
Next.js prerenders the homepage, the project pages, `robots.txt` and `sitemap.xml`. The configured output is `standalone`. To preview the production build locally with its public assets, run the following from the repository root after building.

```bash
cp -R public .next/standalone/
cp -R .next/static .next/standalone/.next/
HOSTNAME=127.0.0.1 PORT=3000 node .next/standalone/server.js
```

## Updating the portfolio

- Edit `lib/projects.ts` to update project cards, case studies and their source links. Keep the evidence and limitations together. The project slugs also drive the sitemap and internal links.
- Use `lib/seo.ts` for page titles, descriptions, the site name and the canonical domain. The Cloudflare HTTP redirect in `next.config.ts` is scoped to the production host. It uses the forwarded protocol and preserves paths and query strings.
- Keep the sharing images in `public/social/` at 1200 × 630 pixels. The homepage uses `02one-work.png` and each project uses its slug as the PNG filename.
- `components/brand.tsx` renders the complete wordmark. The tab and touch icons are in `public/` and linked in `app/layout.tsx`.
- Contact and profile links live in `components/site-experience.tsx`.

After a release, check that the URLs in [the sitemap](https://02one.work/sitemap.xml) return the expected HTTPS pages and that each page links to its own canonical URL. Check [robots.txt](https://02one.work/robots.txt) and the image URLs in the Open Graph metadata on the deployed domain.
