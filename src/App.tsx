import { useEffect, useMemo, useState } from "react";
import {
  CalendarRange,
  Layers,
  Briefcase,
  Coffee,
  RotateCcw,
  MousePointerClick,
} from "lucide-react";
import Sidebar, { type NavId } from "./components/Sidebar";
import TopBar from "./components/TopBar";
import Hero from "./components/Hero";
import KpiGrid from "./components/KpiGrid";
import { TrendChart, RhythmBars, AllocationDonut } from "./components/Charts";
import Heatmap from "./components/Heatmap";
import DailyTable from "./components/DailyTable";
import { WeeklyIntent, Signals } from "./components/SidePanels";
import { ALL_DAYS, windowDays, type RangeKey, type Segment, type MetricKey } from "./lib/data";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 7, label: "7D" },
  { key: 14, label: "14D" },
  { key: 30, label: "30D" },
  { key: 90, label: "90D" },
];

const SEGMENTS: { key: Segment; label: string; icon: typeof Layers }[] = [
  { key: "all", label: "All days", icon: Layers },
  { key: "weekdays", label: "Weekdays", icon: Briefcase },
  { key: "weekends", label: "Weekends", icon: Coffee },
];

const SECTION_IDS: NavId[] = ["overview", "trends", "rhythm", "log", "signals"];

export default function App() {
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [range, setRange] = useState<RangeKey>(30);
  const [segment, setSegment] = useState<Segment>("all");
  const [metric, setMetric] = useState<MetricKey>("focus");
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState<NavId>("overview");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Scroll-spy: keep sidebar in sync with the section in view
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let currentSection: NavId = "overview";
        for (const id of SECTION_IDS) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= 110) currentSection = id;
        }
        setActiveNav(currentSection);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const { current, previous } = useMemo(() => windowDays(ALL_DAYS, range, segment), [range, segment]);
  const isFiltered = range !== 30 || segment !== "all";

  const navigate = (id: NavId, target: string) => {
    setActiveNav(id);
    setSidebarOpen(false);
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const jumpToLog = () => document.getElementById("log")?.scrollIntoView({ behavior: "smooth", block: "start" });

  const todayLabel = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  return (
    <div className="ambient min-h-screen font-sans text-ink transition-colors duration-500">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} active={activeNav} onNavigate={navigate} />

      <div className="lg:pl-[252px]">
        <TopBar
          onMenu={() => setSidebarOpen(true)}
          dark={dark}
          onToggleDark={() => setDark((v) => !v)}
          query={query}
          onQueryChange={setQuery}
          onJumpToLog={jumpToLog}
        />

        <main className="mx-auto max-w-[1720px] space-y-4 px-4 py-4 sm:px-6 sm:py-5 xl:px-8">
          {/* ————— Hero ————— */}
          <Hero onReflect={jumpToLog} />

          {/* ————— Filter bar ————— */}
          <div className="card flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accentsoft text-accent">
                <CalendarRange size={17} />
              </span>
              <div className="leading-tight">
                <p className="font-mono text-[0.52rem] uppercase tracking-[0.24em] text-faint">Time window</p>
                <div className="mt-1 flex gap-1">
                  {RANGES.map((r) => (
                    <button
                      key={r.key}
                      onClick={() => setRange(r.key)}
                      aria-pressed={range === r.key}
                      className={`rounded-lg px-2.5 py-1.5 font-mono text-[0.68rem] font-medium transition-all duration-200 tabular ${
                        range === r.key ? "bg-accent text-[#131019] shadow-[0_4px_14px_var(--accent-soft)]" : "text-muted hover:bg-card2 hover:text-ink"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <span className="hidden h-8 w-px bg-line sm:block" aria-hidden="true" />

            {/* Segment */}
            <div className="leading-tight">
              <p className="font-mono text-[0.52rem] uppercase tracking-[0.24em] text-faint">Segment</p>
              <div className="mt-1 flex gap-1 rounded-xl border border-line bg-card2 p-1" role="group" aria-label="Day segment">
                {SEGMENTS.map((s) => {
                  const Icon = s.icon;
                  const active = segment === s.key;
                  return (
                    <button
                      key={s.key}
                      onClick={() => setSegment(s.key)}
                      aria-pressed={active}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.68rem] font-semibold transition-all duration-200 ${
                        active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
                      }`}
                    >
                      <Icon size={13} />
                      <span className="hidden xs:inline sm:inline">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right side: reset + live stamp */}
            <div className="ml-auto flex items-center gap-3">
              {isFiltered && (
                <button
                  onClick={() => { setRange(30); setSegment("all"); }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted transition-all hover:border-accent hover:text-accent"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
              <div className="flex flex-col items-end leading-tight">
                <span className="inline-flex items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-[0.2em] text-matcha">
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-matcha" /> Live
                </span>
                <span className="mt-0.5 hidden font-mono text-[0.54rem] text-faint tabular sm:block">Data through {todayLabel} · {ALL_DAYS.length}d on file</span>
              </div>
            </div>
          </div>

          {/* ————— KPI strip ————— */}
          <section aria-label="Key indicators">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="font-mono text-[0.56rem] uppercase tracking-[0.26em] text-faint">
                Key indicators — trailing {range} days{segment !== "all" ? ` · ${segment}` : ""}
              </p>
              <p className="hidden items-center gap-1.5 font-mono text-[0.54rem] uppercase tracking-[0.18em] text-faint sm:flex">
                <MousePointerClick size={11} /> Tap a card to plot it
              </p>
            </div>
            <KpiGrid current={current} previous={previous} selected={metric} onSelect={setMetric} />
          </section>

          {/* ————— Trends row ————— */}
          <section id="trends" className="grid scroll-mt-24 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <TrendChart days={current} dark={dark} metric={metric} onMetricChange={setMetric} />
            </div>
            <AllocationDonut days={current} dark={dark} />
          </section>

          {/* ————— Rhythm + heatmap ————— */}
          <section id="rhythm" className="grid scroll-mt-24 gap-4 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <RhythmBars days={current} dark={dark} />
            </div>
            <div className="lg:col-span-3">
              <Heatmap dark={dark} segment={segment} />
            </div>
          </section>

          {/* ————— Log + side rail ————— */}
          <section id="log" className="grid scroll-mt-24 items-start gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <DailyTable days={current} query={query} onClearQuery={() => setQuery("")} />
            </div>
            <div id="signals" className="scroll-mt-24 space-y-4">
              <WeeklyIntent />
              <Signals current={current} previous={previous} />
            </div>
          </section>

          {/* ————— Footer ————— */}
          <footer className="flex flex-col items-center justify-between gap-3 border-t border-line px-2 pb-4 pt-5 sm:flex-row">
            <p className="font-mono text-[0.56rem] uppercase tracking-[0.22em] text-faint">
              Sakura OS · crafted for one quiet ambition
            </p>
            <p className="font-jp text-[0.78rem] text-muted">
              継続は力なり <span className="mx-2 text-line2">·</span>
              <span className="font-mono text-[0.54rem] uppercase tracking-[0.18em] text-faint">Seeded sample data · private by design</span>
            </p>
            <p className="font-mono text-[0.56rem] uppercase tracking-[0.22em] text-faint tabular">© {new Date().getFullYear()} · v1.4.2</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
