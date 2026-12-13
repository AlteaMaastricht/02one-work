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
The production build uses Next.js standalone output in `.next/standalone` for OpenNext.

## Structure

The homepage renders the original sections on the server. `components/site-experience.tsx` coordinates navigation and scroll animations. The glass hero and faceted story use separate Three.js scenes. The story loads as it approaches the viewport.

Browser and touch icons live in `app/`. The social preview uses `public/og-image.png`.
