# 02/ONE

An independent applied AI engineering portfolio at 02one.work. The homepage, project index and case studies render on the server. The hero responds to scroll and pointer input, and a Three.js sculpture follows the four chapters of the principle section. Reduced-motion and WebGL-free views use still illustrations.

## Local development

Use Node.js 22 or newer and npm.

```sh
npm install
npm run dev
```

## Production build

```sh
npm run typecheck
npm run build
```

Next.js uses standalone output in `.next/standalone`. The home page and the two case study routes are prerendered. The domain, deployment adapter and platform settings are managed separately.

## Editing the portfolio

- Section components and their scoped styles live in `components/sections/`.
- Project descriptions and links live in `lib/projects.ts`. The two case studies and their evidence links live in `lib/case-studies.ts`.
- The four sculpture states are defined in `lib/field-geometry.ts`. Their still plates are in `public/forms/`.
- Social cards live in `public/og-image.png` and `public/previews/`. Browser and touch icons live in `app/`.
