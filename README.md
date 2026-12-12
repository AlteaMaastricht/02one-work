# 02/ONE — 02one.work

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
Next.js static export is configured with `output: "export"`. The production site is generated in `out/`.

## Cloudflare Pages
Keep the existing Git-connected Cloudflare Pages project and set:

| Setting | Value |
|---|---|
| Framework preset | Next.js (Static HTML Export) |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `out` |
| Root directory | `/` |
| Node.js version | `22` |

The custom domain and DNS records do not need to change. Static export is intentional for this portfolio: it does not currently require a Node server, API routes, cookies or server actions. If dynamic server functionality is needed later, move to a Cloudflare Workers adapter.

## Structure
```
app/
  globals.css
  layout.tsx
  page.tsx
  robots.ts
  sitemap.ts
components/
  site-experience.tsx
  zero-one-scene.tsx
public/
  favicon.svg
  og-image.svg
  _headers
```

Project descriptions retain prototype and evaluation caveats. Update contact and social links in `components/site-experience.tsx` if they change.
