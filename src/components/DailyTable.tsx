import { useEffect, useMemo, useState } from "react";
import {
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  NotebookPen,
  Search,
  X,
} from "lucide-react";
import { statusOf, type DayLog, type Status } from "../lib/data";

type SortKey = "date" | "sleep" | "deepWork" | "exercise" | "mood" | "screen" | "focus";
type StatusFilter = "All" | Status;

const fmtDeep = (v: number) => (v >= 60 ? `${Math.floor(v / 60)}h ${String(Math.round(v % 60)).padStart(2, "0")}m` : `${Math.round(v)}m`);
const fmtScreen = fmtDeep;

const STATUS_STYLE: Record<Status, string> = {
  Peak: "border-good/30 bg-good/12 text-good",
  Steady: "border-lantern/35 bg-lantern/12 text-lantern",
  Low: "border-bad/30 bg-bad/12 text-bad",
};

function sortValue(d: DayLog, key: SortKey): number {
  switch (key) {
    case "date": return d.date.getTime();
    case "sleep": return d.sleepHours;
    case "deepWork": return d.deepWorkMin;
    case "exercise": return d.exerciseMin;
    case "mood": return d.mood;
    case "screen": return d.screenMin;
    case "focus": return d.focus;
  }
}

/** Smart search: keyword shortcuts + substring fallback */
function matchesQuery(d: DayLog, q: string): boolean {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  if (t === "rest") return d.exerciseMin < 10;
  if (t === "peak") return d.focus >= 80;
  if (t === "steady") { const s = statusOf(d.focus); return s === "Steady"; }
  if (t === "low") return d.focus < 62;
  if (t === "weekend" || t === "weekends") return d.isWeekend;
  if (t === "weekday" || t === "weekdays") return !d.isWeekend;
  const hay = `${d.fullLabel} ${d.dayLabel} ${d.weekdayShort} ${statusOf(d.focus)} ${d.focus} ${d.sleepHours} ${d.iso}`.toLowerCase();
  return t.split(/\s+/).every((tok) => hay.includes(tok));
}

export default function DailyTable({
  days,
  query,
  onClearQuery,
}: {
  days: DayLog[];
  query: string;
  onClearQuery: () => void;
}) {
  const [status, setStatus] = useState<StatusFilter>("All");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  useEffect(() => setPage(1), [days, query, status]);

  const searched = useMemo(() => days.filter((d) => matchesQuery(d, query)), [days, query]);
  const filtered = useMemo(
    () => (status === "All" ? searched : searched.filter((d) => statusOf(d.focus) === status)),
    [searched, status]
  );
  const sorted = useMemo(
    () => [...filtered].sort((a, b) => (sortValue(a, sortKey) - sortValue(b, sortKey)) * sortDir),
    [filtered, sortKey, sortDir]
  );

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageDays = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const counts = useMemo(() => {
    const c = { All: searched.length, Peak: 0, Steady: 0, Low: 0 } as Record<StatusFilter, number>;
    for (const d of searched) c[statusOf(d.focus)] += 1;
    return c;
  }, [searched]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(key); setSortDir(key === "date" ? -1 : -1); }
  };

  const exportCsv = () => {
    const header = ["Date", "Weekday", "Sleep (h)", "Deep work (min)", "Movement (min)", "Mood /10", "Screen (min)", "Reading (pages)", "Focus", "Status"];
    const rows = [...sorted].map((d) => [
      d.iso, d.weekdayShort, d.sleepHours.toFixed(1), d.deepWorkMin, d.exerciseMin, d.mood.toFixed(1),
      d.screenMin, d.readingPages, d.focus, statusOf(d.focus),
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `sakura-log-${sorted.length}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ col }: { col: SortKey }) =>
    sortKey !== col ? (
      <ArrowUpDown size={11} className="text-faint transition-colors group-hover:text-muted" />
    ) : sortDir === -1 ? (
      <ArrowDown size={11} className="text-accent" />
    ) : (
      <ArrowUp size={11} className="text-accent" />
    );

  const Th = ({ col, label, className = "" }: { col?: SortKey; label: string; className?: string }) =>
    col ? (
      <th scope="col" className={`px-3 py-2.5 font-mono text-[0.56rem] font-medium uppercase tracking-[0.18em] text-muted ${className}`}>
        <button onClick={() => toggleSort(col)} className="th-sort group inline-flex items-center gap-1.5">
          {label} <SortIcon col={col} />
        </button>
      </th>
    ) : (
      <th scope="col" className={`px-3 py-2.5 font-mono text-[0.56rem] font-medium uppercase tracking-[0.18em] text-muted ${className}`}>{label}</th>
    );

  const pageNumbers = useMemo(() => {
    const out: (number | "…")[] = [];
    for (let i = 1; i <= pageCount; i++) {
      if (i === 1 || i === pageCount || Math.abs(i - safePage) <= 1) out.push(i);
      else if (out[out.length - 1] !== "…") out.push("…");
    }
    return out;
  }, [pageCount, safePage]);

  return (
    <div className="card flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-line px-5 pb-3.5 pt-4">
        <div className="mr-auto">
          <p className="font-mono text-[0.55rem] uppercase tracking-[0.28em] text-accent">記録 · Ledger</p>
          <div className="mt-1 flex items-center gap-2.5">
            <h2 className="font-display text-[1.02rem] font-semibold tracking-tight text-ink">Daily log</h2>
            <span className="rounded-md bg-card2 px-1.5 py-0.5 font-mono text-[0.58rem] text-muted tabular">{filtered.length}d</span>
          </div>
        </div>

        {/* Status filter chips */}
        <div className="flex items-center gap-1 rounded-xl border border-line bg-card2 p-1" role="group" aria-label="Filter by status">
          {(["All", "Peak", "Steady", "Low"] as StatusFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`rounded-lg px-2 py-1.5 text-[0.62rem] font-semibold transition-all duration-200 tabular ${
                status === s ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {s} <span className="ml-0.5 font-mono text-[0.52rem] text-faint">{counts[s]}</span>
            </button>
          ))}
        </div>

        <button
          onClick={exportCsv}
          title="Export the current view as CSV"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-card px-3 text-[0.68rem] font-semibold text-muted transition-all duration-200 hover:border-accent hover:text-accent"
        >
          <Download size={14} /> CSV
        </button>
      </div>

      {/* Active query banner */}
      {query.trim() && (
        <div className="flex items-center gap-2 border-b border-line bg-accentsofter px-5 py-2">
          <Search size={12} className="text-accent" />
          <p className="text-[0.68rem] text-muted">
            Matching <span className="font-semibold text-ink">“{query.trim()}”</span> — {filtered.length} result{filtered.length === 1 ? "" : "s"}
          </p>
          <button onClick={onClearQuery} className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.62rem] font-semibold text-accent hover:bg-accentsoft">
            <X size={11} /> Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-card2/50">
              <Th col="date" label="Day" />
              <Th col="sleep" label="Sleep" />
              <Th col="deepWork" label="Deep work" />
              <Th col="exercise" label="Movement" />
              <Th col="mood" label="Mood" />
              <Th col="screen" label="Screen" />
              <Th col="focus" label="Focus" />
              <Th label="Status" />
            </tr>
          </thead>
          <tbody>
            {pageDays.map((d) => {
              const st = statusOf(d.focus);
              return (
                <tr key={d.iso} className="row-hover border-b border-line/60 last:border-0">
                  <td className="px-3 py-2.5">
                    <span className="block font-mono text-[0.52rem] uppercase tracking-[0.18em] text-faint">{d.weekdayShort}</span>
                    <span className="block text-[0.78rem] font-semibold text-ink tabular">{d.dayLabel}</span>
                  </td>
                  <td className="px-3 py-2.5 text-[0.76rem] text-ink tabular">{d.sleepHours.toFixed(1)}h</td>
                  <td className="px-3 py-2.5 text-[0.76rem] text-ink tabular">{fmtDeep(d.deepWorkMin)}</td>
                  <td className="px-3 py-2.5 text-[0.76rem] text-ink tabular">{d.exerciseMin}m</td>
                  <td className="px-3 py-2.5 text-[0.76rem] text-ink tabular">{d.mood.toFixed(1)}</td>
                  <td className="px-3 py-2.5 text-[0.76rem] text-ink tabular">{fmtScreen(d.screenMin)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-7 text-[0.76rem] font-semibold text-ink tabular">{d.focus}</span>
                      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-card3">
                        <span
                          className="block h-full rounded-full bg-accent transition-all duration-500"
                          style={{ width: `${d.focus}%` }}
                        />
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[0.54rem] font-medium uppercase tracking-[0.14em] ${STATUS_STYLE[st]}`}>
                      {st}
                    </span>
                  </td>
                </tr>
              );
            })}
            {pageDays.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center">
                  <NotebookPen size={26} className="mx-auto text-faint" />
                  <p className="mt-3 text-[0.84rem] font-semibold text-ink">Nothing matches “{query.trim() || status}”</p>
                  <p className="mt-1 text-[0.7rem] text-muted">Try “rest”, “peak”, a weekday like “tue”, or clear the filters.</p>
                  <button
                    onClick={() => { onClearQuery(); setStatus("All"); }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-line bg-card2 px-3 py-2 text-[0.7rem] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <X size={12} /> Reset view
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / pagination */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
        <p className="font-mono text-[0.54rem] uppercase tracking-[0.16em] text-faint tabular">
          {sorted.length === 0 ? "0 days" : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, sorted.length)} of ${sorted.length} days`}
          <span className="mx-2 text-line2">|</span>sorted by {sortKey} {sortDir === -1 ? "↓" : "↑"}
        </p>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            aria-label="Previous page"
            className="rounded-lg border border-line p-1.5 text-muted transition-all hover:border-line2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>
          {pageNumbers.map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="px-1 font-mono text-[0.7rem] text-faint">…</span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p)}
                aria-current={p === safePage ? "page" : undefined}
                className={`h-8 w-8 rounded-lg font-mono text-[0.7rem] transition-all duration-200 tabular ${
                  p === safePage ? "bg-accent text-[#131019]" : "text-muted hover:bg-card2 hover:text-ink"
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={safePage === pageCount}
            aria-label="Next page"
            className="rounded-lg border border-line p-1.5 text-muted transition-all hover:border-line2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
