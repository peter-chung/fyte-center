# FyteCenter

[![ci](https://github.com/peter-chung/fyte-center/actions/workflows/ci.yml/badge.svg)](https://github.com/peter-chung/fyte-center/actions/workflows/ci.yml)

**[fyte-center.vercel.app](https://fyte-center.vercel.app)** · UFC event cards, fight and fighter stats, and win predictions from a model trained on every UFC fight since 2001 (the data goes back to 1994; earlier fights had different rules and few stats). All of it is refreshed nightly by a data pipeline built for it.

FyteCenter is a portfolio project covering the whole path from raw data to a product: scraping, a cloud data warehouse with tested models, a machine learning model, a sync service and this React site. The site's [How it's built](https://fyte-center.vercel.app/about) page walks through it, and its [Pipeline status](https://fyte-center.vercel.app/status) page shows last night's run. The same data also feeds an interactive [Tableau dashboard](https://public.tableau.com/app/profile/peter.chung3936/viz/UFCExplorer/UFCExplorer) for exploring it by year, city and weight class.

| Upcoming card | Fight page |
|---|---|
| ![Upcoming event card with the model's win odds](docs/screenshots/event-card.png) | ![Fight page with strikes by round, target and position](docs/screenshots/fight-page.png) |
| **Fighter page** | **Insights** |
| ![Fighter page with how their fights ended and striking difference by fight](docs/screenshots/fighter-page.png) | ![Insights page with finish trends by year](docs/screenshots/insights.png) |
| **Model record** | **Pipeline status** |
| ![The model's accuracy and calibration](docs/screenshots/model-record.png) | ![Pipeline health, freshness and run history](docs/screenshots/pipeline-status.png) |

## What's on the site

- **Event cards:**
  - **Upcoming cards** are split into main card, prelims and early prelims, with broadcast times.
  - **Each fight** shows the model's win odds.
  - **Completed cards** show results, plus a ✓ or ✗ for whether the model called each fight.
- **Fight pages:**
  - **Upcoming fights:** a head-to-head of records, physicals and career stats.
  - **Completed fights:** full stats, with mirrored strike bars by round, target and position.
- **Fighter pages:** career stats, how their UFC fights ended, a striking-difference chart across every fight, and their full UFC history.
- **[Model record](https://fyte-center.vercel.app/model):** the model's accuracy on fights it never saw, and a calibration chart. When the model says 65%, how often does the favourite actually win?
- **[Insights](https://fyte-center.vercel.app/insights):** three questions answered from the data, each linking to its SQL:
  - Are more fights going to decision?
  - Does reach or youth matter more?
  - Does landing more strikes win?
- **[Pipeline status](https://fyte-center.vercel.app/status):** data freshness, dbt test results and run history.

## How it fits together

```mermaid
flowchart LR
    cron["cron-job.org<br/>(daily trigger)"] -->|workflow_dispatch| gha

    subgraph gha["ufc-data-pipeline · GitHub Actions"]
        direction TB
        scrape["Playwright scraper<br/>ufcstats.com"] --> raw[("BigQuery<br/>raw")]
        raw --> dbt["dbt build<br/>staging → marts<br/>49 tests + freshness"]
        dbt --> marts[("BigQuery<br/>analytics")]
        marts --> ml["ML: retrain + score<br/>upcoming fights"]
        ml --> marts
    end

    gha -->|"POST /sync<br/>(dbt results)"| sync["mma-scrape<br/>Node sync · Vercel"]
    marts --> sync
    espn["ESPN<br/>card times"] --> sync
    sync --> pg[("Supabase Postgres<br/>fightcenter schema")]
    pg --> site["fyte-center<br/>React · Vercel"]
```

| Repo | Role | Stack |
|---|---|---|
| [ufc-data-pipeline](https://github.com/peter-chung/ufc-data-pipeline) | Scraping, the BigQuery warehouse, dbt models and tests, the prediction model, orchestration | Python, Playwright, BigQuery, dbt, scikit-learn, GitHub Actions |
| [mma-scrape](https://github.com/peter-chung/mma-scrape) | Syncs the warehouse into Postgres in one transaction, adds ESPN broadcast times, records each run | Node.js, Express, Postgres, Vercel |
| **fyte-center** (this one) | The site | React 18, Vite, Tailwind, shadcn/ui, Recharts, Supabase |

## About this repo

- **Data access:** read-only, straight from Supabase. The browser uses a publishable key that maps to a role with `select` only on the `fightcenter` schema, enforced by row-level security. Only the sync service writes.
- **Charts:**
  - Recharts through shadcn/ui's chart component, on pages that load on demand, so the main bundle stays around 160 KB gzipped.
  - Simple comparisons, like the strike bars and win-rate bars, are plain Tailwind.
  - Chart colours are checked for colour-blind separation and contrast in light and dark mode, and every chart has direct labels or a table of its numbers.
- **Tested:** Vitest covers the logic behind what's shown: comparison rows and edges, round grouping, fight duration, judges' scores, chart axes, pipeline health rules and the insight headlines. These headlines are computed from the data, so they stay true as numbers change.
- **CI:** every pull request runs lint, tests and a production build.
- **Resilient:** a page whose data isn't there yet, such as before a migration or the first sync, shows an empty state rather than an error.

```
src/data/        Supabase queries, mapping rows to what the pages show
src/utils/       pure logic (tested): comparisons, health rules, insight summaries
src/ui/          pages and components
src/components/  shadcn/ui primitives
```

## Running it locally

```bash
npm install
cp .env.example .env.local   # VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev                  # http://localhost:5173
npm test                     # Vitest
npm run lint && npm run build
```
