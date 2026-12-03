import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { DarkModeProvider } from "./context/DarkModeContext";
import Layout from "./ui/Layout";
import EventPage from "./ui/EventPage";
import FightPage from "./ui/FightPage";
import FighterPage from "./ui/FighterPage";
import Loader from "./ui/Loader";
import NotFound from "./ui/NotFound";

// Chart pages load on demand so Recharts stays out of the first download.
const ModelPage = lazy(() => import("./ui/ModelPage"));
const StatusPage = lazy(() => import("./ui/StatusPage"));
const InsightsPage = lazy(() => import("./ui/InsightsPage"));
const AboutPage = lazy(() => import("./ui/AboutPage"));

// /                  → next upcoming card
// /results           → most recent results
// /events/:eventId   → any event, upcoming or past (shareable link)
// /fighters/:fighterId → fighter profile, career stats and UFC fight history
// /fights/:fightId   → head-to-head of the two fighters in a bout
// /model             → the prediction model's track record and how it works
// /insights          → data stories from every UFC fight since 2001
// /status            → the nightly data pipeline's health and run history
// /about             → how the site and its data pipeline are built
function App() {
  return (
    <DarkModeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<EventPage defaultTab="upcoming" />} />
            <Route path="results" element={<EventPage defaultTab="results" />} />
            <Route path="events/:eventId" element={<EventPage />} />
            <Route path="fighters/:fighterId" element={<FighterPage />} />
            <Route path="fights/:fightId" element={<FightPage />} />
            <Route
              path="model"
              element={
                <Suspense fallback={<Loader inline />}>
                  <ModelPage />
                </Suspense>
              }
            />
            <Route
              path="insights"
              element={
                <Suspense fallback={<Loader inline />}>
                  <InsightsPage />
                </Suspense>
              }
            />
            <Route
              path="about"
              element={
                <Suspense fallback={<Loader inline />}>
                  <AboutPage />
                </Suspense>
              }
            />
            <Route
              path="status"
              element={
                <Suspense fallback={<Loader inline />}>
                  <StatusPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DarkModeProvider>
  );
}

export default App;
