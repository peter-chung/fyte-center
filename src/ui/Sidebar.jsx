import { Link, NavLink } from "react-router-dom";
import { Activity, Blocks, CalendarDays, ChartLine, ChevronDown, LoaderCircle, Target, Trophy } from "lucide-react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { formatEventDate } from "../utils/formatDate";

function getEventTitleParts(title) {
  if (!title) {
    return {
      label: "MMA Event",
      matchup: "Unnamed Event",
    };
  }

  const [label, matchup] = title.split(":").map((part) => part.trim());

  return {
    label: label || "MMA Event",
    matchup: matchup || label || "Unnamed Event",
  };
}

// Pages outside the event tabs, pinned to the bottom of the sidebar.
const footerLinks = [
  { to: "/insights", label: "Insights", Icon: ChartLine },
  { to: "/model", label: "Model record", Icon: Target },
  { to: "/status", label: "Pipeline status", Icon: Activity },
  { to: "/about", label: "How it's built", Icon: Blocks },
];

const tabs = [
  { key: "upcoming", label: "Upcoming", to: "/", Icon: CalendarDays },
  { key: "results", label: "Results", to: "/results", Icon: Trophy },
];

// `activeTab` picks which list is shown; `highlightTab` is false on pages
// outside both tabs (the model page), which keep the list but mark neither tab.
function SidebarContent({
  activeTab,
  highlightTab = true,
  upcomingEvents,
  pastEvents,
  selectedEventId,
  hasMorePast,
  isLoadingMore,
  onLoadMore,
}) {
  const showingResults = activeTab === "results";
  const events = showingResults ? pastEvents : upcomingEvents;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white dark:bg-neutral-800">
      <div className="shrink-0 px-3 pt-4 pb-2">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-700">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              to={tab.to}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-center text-sm font-semibold transition-colors ${
                highlightTab && activeTab === tab.key
                  ? "bg-white text-red-600 shadow-sm dark:bg-neutral-800 dark:text-red-400"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
              }`}
            >
              <tab.Icon aria-hidden="true" className="h-4 w-4" />
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="sidebar-scrollbar flex-1 overflow-y-auto px-3 pb-4 pt-2">
        {events.length === 0 ? (
          <p className="px-3 py-3 text-sm text-neutral-500 dark:text-neutral-400">
            {showingResults ? "No results yet." : "No upcoming events."}
          </p>
        ) : null}

        <ul className="space-y-3">
          {events.map((event) => {
            const { label, matchup } = getEventTitleParts(event.title);
            const isSelected = selectedEventId === event.eventId;

            return (
              <li key={event.eventId}>
                <Link
                  to={`/events/${event.eventId}`}
                  className={`block w-full rounded-xl border-l-2 px-3 py-3 text-left transition-colors ${
                    isSelected
                      ? "border-red-600 bg-red-50 text-neutral-900 dark:bg-red-500/10 dark:text-neutral-100"
                      : "border-transparent text-neutral-800 hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-700"
                  }`}
                >
                  <span
                    className={`block text-[11px] font-semibold uppercase tracking-[0.18em] ${
                      isSelected
                        ? "text-red-600 dark:text-red-400"
                        : "text-neutral-500 dark:text-neutral-400"
                    }`}
                  >
                    {label}
                  </span>
                  <span className="mt-1 block text-sm font-semibold leading-5">{matchup}</span>
                  {showingResults ? (
                    <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
                      {formatEventDate(event.eventDate)}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        {showingResults && hasMorePast ? (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            {isLoadingMore ? (
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <ChevronDown aria-hidden="true" className="h-4 w-4" />
            )}
            {isLoadingMore ? "Loading…" : "Load more"}
          </button>
        ) : null}
      </div>

      <div className="shrink-0 space-y-1 border-t border-neutral-200 px-3 py-3 dark:border-neutral-700">
        {footerLinks.map((link) => (
          <NavLink
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-700"
              }`
            }
            key={link.to}
            to={link.to}
          >
            <link.Icon aria-hidden="true" className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

// Fixed on the left from md up; on smaller screens the same contents open in
// a sheet from the navbar's menu button, closing when a link is tapped. The
// sheet is the screen width minus 56px (always a strip to tap out), capped
// at 320px.
function Sidebar({ menuOpen, onMenuOpenChange, ...contentProps }) {
  return (
    <>
      <aside
        className="fixed left-0 top-16 z-40 hidden h-[calc(100vh-4rem)] w-64 flex-col border-r border-neutral-200 bg-white md:flex dark:border-neutral-700 dark:bg-neutral-800"
        aria-label="Sidebar"
      >
        <SidebarContent {...contentProps} />
      </aside>

      <Sheet onOpenChange={onMenuOpenChange} open={menuOpen}>
        <SheetContent
          aria-describedby={undefined}
          className="flex w-[calc(100%-3.5rem)] max-w-xs flex-col gap-0 border-neutral-200 sm:max-w-xs bg-white p-0 dark:border-neutral-700 dark:bg-neutral-800"
          onClick={(event) => event.target.closest("a") && onMenuOpenChange(false)}
          side="left"
        >
          <SheetTitle className="flex h-16 shrink-0 items-center gap-2 border-b border-neutral-200 px-5 text-xl dark:border-neutral-700">
            <span aria-hidden>🥊</span> FyteCenter
          </SheetTitle>
          <SidebarContent {...contentProps} />
        </SheetContent>
      </Sheet>
    </>
  );
}

export default Sidebar;
