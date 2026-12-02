# FyteCenter

UFC event cards, fight stats, fighter profiles and model predictions. Vite + React 18 (JavaScript, no TypeScript) + Tailwind 3, deployed on Vercel. Data is read-only from Supabase, schema `fightcenter`, which the `mma-scrape` repo syncs from the `ufc-data-pipeline` BigQuery warehouse.

## Layout
- `src/data/`: Supabase queries plus the mapping from rows to UI-ready objects (`fighters.js`, `fights.js`, `events.js`, `modelRecord.js`, …).
- `src/ui/`: app components and pages.
- `src/components/ui/`: shadcn/ui primitives, added by the CLI. Leave them mostly as generated.
- `src/lib/utils.js`: `cn()` for merging class names.

## Conventions
- **Styling:** hand-written Tailwind, using the neutral/red/blue palette (red corner = red-600, blue corner = blue-600; -500 shades in dark mode). Dark mode is class-based.
- **shadcn/ui:** add components with `npx shadcn@2.3.0 add <name>`. 2.3.0 is the last version for Tailwind 3; newer versions assume Tailwind 4. Theme variables live in `src/index.css` and are tuned to match the existing palette. There's deliberately no global shadcn border/body rule.
- **Charts:** Recharts through shadcn's `ChartContainer`. Any component that imports Recharts must be lazy-loaded with `React.lazy`, so the library stays out of the main bundle. Simple bars stay plain Tailwind.
- **Mobile menu:** below `md` the sidebar opens in a shadcn Sheet (`src/ui/Sidebar.jsx`); Flowbite has been removed.

## Before opening a PR
1. `npm run lint` and `npm test` (Vitest; tests sit next to the code as `*.test.js`). Keep pure logic in `src/utils/` or `src/data/` so it can be tested, not inside components.
2. `npm run build`: the main `index-*.js` chunk should stay around 160 KB gzipped or less.
3. Run `npm run dev` and check every page you touched in light mode, dark mode and at 390px width: no console errors, no horizontal scroll. Playwright screenshots work well for this.

## Workflow
Once a change is agreed, take it straight to a PR: branch from master, verify as above, commit, push, then `gh pr create` with what changed and how it was checked. The owner reviews on the PR's Vercel preview and merges. Don't merge or force-push. No AI co-author trailers in commits or PR descriptions.
