import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, Database, ExternalLink, FlaskConical, ShieldCheck, Workflow } from "lucide-react";

import Loader from "./Loader";
import { getPipelineStatus } from "../data/pipelineStatus";
import { latestPipelineRun } from "../utils/pipelineHealth";

const GITHUB = "https://github.com/peter-chung";
const TABLEAU = "https://public.tableau.com/app/profile/peter.chung3936/viz/UFCExplorer/UFCExplorer";

const repos = {
  pipeline: {
    name: "ufc-data-pipeline",
    summary: "Scraping, the warehouse, dbt models and tests, and the prediction model",
    border: "border-l-blue-600 dark:border-l-blue-400",
  },
  sync: {
    name: "mma-scrape",
    summary: "Syncs the warehouse into the site's database and records every run",
    border: "border-l-amber-500 dark:border-l-amber-400",
  },
  site: {
    name: "fyte-center",
    summary: "This site",
    border: "border-l-red-600 dark:border-l-red-400",
  },
};

// The nightly path from UFC Stats to this page, in order.
const stages = [
  {
    repo: "pipeline",
    title: "Scrape",
    detail: "A Playwright scraper reads UFC Stats: new and upcoming events, fight pages and changed fighter profiles.",
    stack: ["Python", "Playwright", "BeautifulSoup"],
  },
  {
    repo: "pipeline",
    title: "Load",
    detail: "Raw scrapes are appended to BigQuery as nested JSON, one snapshot per run.",
    stack: ["BigQuery"],
  },
  {
    repo: "pipeline",
    title: "Model and test",
    detail: "dbt builds staging, mart, ML-feature and insight tables, then runs its data quality checks and a freshness check on the scraper.",
    stack: ["dbt", "SQL"],
  },
  {
    repo: "pipeline",
    title: "Predict",
    detail: "A corner-neutral logistic regression retrains on every fight, re-checks itself on recent fights it never saw, and scores the upcoming card.",
    stack: ["scikit-learn", "pandas"],
  },
  {
    repo: "sync",
    title: "Sync",
    detail: "The warehouse is copied into Postgres in one transaction, with ESPN broadcast times added, and the run is recorded.",
    stack: ["Node.js", "Express", "Vercel"],
  },
  {
    repo: "site",
    title: "Serve",
    detail: "This site reads Postgres directly, with read-only access enforced by row-level security.",
    stack: ["React", "Vite", "Tailwind", "Recharts", "Supabase"],
  },
];

const highlights = [
  {
    Icon: FlaskConical,
    title: "Tested and checked in CI",
    text: "Unit tests in all three repos (Vitest, Node's test runner, pytest) and a dbt parse run on every pull request. The tests check things like the model never seeing a fight's own stats.",
  },
  {
    Icon: Database,
    title: "Data quality built in",
    text: "dbt checks keys, values and relationships every night. Per-round stats were validated to add up exactly to fight totals, and every percentage on the insights page has a range check.",
  },
  {
    Icon: Workflow,
    title: "Monitored",
    text: "Each run reports what dbt built and tested and how fresh the data is. A backup sync runs every morning, and the history is public on the status page.",
  },
  {
    Icon: ShieldCheck,
    title: "Least privilege",
    text: "Keyless Google Cloud auth from GitHub Actions, a database role limited to its own schema, read-only public access, and private error details kept out of the public API.",
  },
];

function Stack({ items }) {
  return (
    <span className="flex flex-wrap gap-1 pt-1.5">
      {items.map((item) => (
        <span
          className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
          key={item}
        >
          {item}
        </span>
      ))}
    </span>
  );
}

function RepoLink({ repo }) {
  return (
    <a
      className="inline-flex items-center gap-1 font-semibold hover:underline"
      href={`${GITHUB}/${repos[repo].name}`}
      rel="noreferrer"
      target="_blank"
    >
      {repos[repo].name}
      <ExternalLink aria-hidden="true" className="h-3 w-3" />
    </a>
  );
}

function Pipeline() {
  return (
    <ol className="space-y-1 text-left">
      {stages.map((stage, index) => {
        const startsRepo = index === 0 || stages[index - 1].repo !== stage.repo;
        return (
          <li key={stage.title}>
            {startsRepo ? (
              <p className="pb-1 pt-3 text-xs text-neutral-500 first:pt-0 dark:text-neutral-400">
                <RepoLink repo={stage.repo} />
                {" · "}
                {repos[stage.repo].summary}
              </p>
            ) : null}
            <div
              className={`rounded-md border border-l-4 border-neutral-200 bg-white px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 ${repos[stage.repo].border}`}
            >
              <p className="font-semibold">
                <span className="text-neutral-400">{index + 1}.</span> {stage.title}
              </p>
              <p className="text-sm text-neutral-700 dark:text-neutral-200">{stage.detail}</p>
              <Stack items={stage.stack} />
            </div>
            {index < stages.length - 1 ? (
              <ArrowDown aria-hidden="true" className="mx-auto my-0.5 h-4 w-4 text-neutral-400" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function Numbers({ status }) {
  const dbt = latestPipelineRun(status.runs)?.dbt;
  const checks = dbt ? (dbt.tests_passed ?? 0) + (dbt.tests_warned ?? 0) + (dbt.tests_failed ?? 0) : null;
  const tiles = [
    { value: status.counts.fights, label: "Fights" },
    { value: status.counts.fighters, label: "Fighters" },
    { value: status.counts.fight_round_stats, label: "Round stat lines" },
    { value: checks, label: "Data checks each night" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {tiles.map((tile) => (
        <div className="rounded-md bg-neutral-100 px-3 py-2 dark:bg-neutral-700" key={tile.label}>
          <p className="text-xl font-semibold">{tile.value?.toLocaleString() ?? "–"}</p>
          <p className="text-xs text-neutral-600 dark:text-neutral-200">{tile.label}</p>
        </div>
      ))}
    </div>
  );
}

function AboutPage() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    document.title = "How it's built | FyteCenter";
    let cancelled = false;
    getPipelineStatus().then((result) => !cancelled && setStatus(result));

    return () => {
      cancelled = true;
    };
  }, []);

  if (!status) {
    return <Loader inline />;
  }

  return (
    <div className="pt-24 md:ml-60">
      <div className="space-y-10 px-4 pb-10 text-center">
        <div className="mx-auto max-w-3xl px-6 pt-4">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            How it&apos;s built
          </p>
          <h2 className="pt-2 text-3xl font-semibold sm:text-4xl">From UFC Stats to this page, every night</h2>
          <p className="pt-3 text-neutral-600 dark:text-neutral-300">
            FyteCenter is a full data product built as a portfolio project: a scraper, a cloud data warehouse
            with tested models, a machine learning model, a sync service and this site. Each piece lives in its own
            repository.
          </p>
        </div>

        <section className="mx-auto max-w-2xl">
          <Numbers status={status} />
        </section>

        <section className="mx-auto max-w-2xl">
          <h3 className="pb-3 text-lg font-medium">The nightly pipeline</h3>
          <Pipeline />
        </section>

        <section className="mx-auto max-w-2xl">
          <h3 className="pb-3 text-lg font-medium">Engineering highlights</h3>
          <ul className="grid gap-3 text-left sm:grid-cols-2">
            {highlights.map(({ Icon, title, text }) => (
              <li className="rounded-md border border-neutral-200 px-3 py-2.5 dark:border-neutral-700" key={title}>
                <p className="flex items-center gap-2 font-semibold">
                  <Icon aria-hidden="true" className="h-4 w-4 text-red-600 dark:text-red-400" />
                  {title}
                </p>
                <p className="pt-1 text-sm text-neutral-700 dark:text-neutral-200">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-2xl">
          <h3 className="pb-2 text-lg font-medium">See it working</h3>
          <p className="text-sm text-neutral-700 dark:text-neutral-200">
            <Link className="font-semibold underline hover:text-red-600 dark:hover:text-red-400" to="/insights">
              Insights
            </Link>{" "}
            answers questions from the data,{" "}
            <Link className="font-semibold underline hover:text-red-600 dark:hover:text-red-400" to="/model">
              Model record
            </Link>{" "}
            shows how the predictions are doing, and{" "}
            <Link className="font-semibold underline hover:text-red-600 dark:hover:text-red-400" to="/status">
              Pipeline status
            </Link>{" "}
            shows last night&apos;s run. To explore the data yourself, the same warehouse feeds an interactive{" "}
            <a
              className="inline-flex items-center gap-1 font-semibold underline hover:text-red-600 dark:hover:text-red-400"
              href={TABLEAU}
              rel="noreferrer"
              target="_blank"
            >
              Tableau dashboard
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
            , refreshed daily. The code and write-ups are on GitHub:{" "}
            {Object.keys(repos).map((repo, index) => (
              <span key={repo}>
                {index ? ", " : ""}
                <RepoLink repo={repo} />
              </span>
            ))}
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export default AboutPage;
