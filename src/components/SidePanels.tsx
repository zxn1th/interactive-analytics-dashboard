import { useMemo } from "react";
import {
  Sparkles,
  MoonStar,
  TrendingUp,
  TrendingDown,
  MonitorSmartphone,
  BookOpenCheck,
  Check,
} from "lucide-react";
import { ALL_DAYS, avg, total, deltaPct, WEEKDAY_FULL, type DayLog } from "../lib/data";

/* ---------------------------------------------------------------- */
/* Weekly intent — real behavior vs chosen goals                     */
/* ---------------------------------------------------------------- */
export function WeeklyIntent() {
  const week = ALL_DAYS.slice(-7);
  const deepH = total(week, (d) => d.deepWorkMin) / 60;
  const moveMin = total(week, (d) => d.exerciseMin);
  const sleepAvg = avg(week, (d) => d.sleepHours);
  const screenAvg = avg(week, (d) => d.screenMin) / 60;
  const pages = total(week, (d) => d.readingPages);

  const goals = [
    { label: "Deep work", value: `${deepH.toFixed(1)}h`, target: "of 22h", pct: Math.min(100, (deepH / 22) * 100), good: deepH >= 22 },
    { label: "Movement", value: `${moveMin}m`, target: "of 150m", pct: Math.min(100, (moveMin / 150) * 100), good: moveMin >= 150 },
    { label: "Sleep", value: `${sleepAvg.toFixed(1)}h`, target: "of 8.0h avg", pct: Math.min(100, (sleepAvg / 8) * 100), good: sleepAvg >= 7.5 },
    { label: "Reading", value: `${pages}pg`, target: "of 120pg", pct: Math.min(100, (pages / 120) * 100), good: pages >= 120 },
  ];

  return (
    <div className="card p-5">
      <p className="font-mono text-[0.55rem] uppercase tracking-[0.28em] text-accent">意図 · Intent</p>
      <h2 className="mt-1 font-display text-[1.02rem] font-semibold tracking-tight text-ink">This week vs your word</h2>

      <div className="mt-4 space-y-3.5">
        {goals.map((g) => (
          <div key={g.label}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[0.72rem] font-semibold text-ink">{g.label}</span>
              <span className="font-mono text-[0.6rem] text-muted tabular">
                <span className="text-ink">{g.value}</span> {g.target}
                {g.good && <Check size={11} className="mb-0.5 ml-1 inline text-good" strokeWidth={3} />}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-card3">
              <div
                className={`h-full rounded-full transition-[width] duration-1000 ease-out ${g.good ? "bg-matcha" : "bg-gradient-to-r from-accent to-lantern"}`}
                style={{ width: `${g.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Screen budget — inverse goal */}
      <div className="mt-4 rounded-xl border border-line bg-card2/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.7rem] font-semibold text-ink">Screen budget</span>
          <span className="font-mono text-[0.6rem] text-muted tabular">
            <span className={screenAvg <= 2.5 ? "text-good" : "text-bad"}>{screenAvg.toFixed(1)}h</span> / 2.5h daily
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-card3">
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ease-out ${screenAvg <= 2.5 ? "bg-matcha" : screenAvg <= 3 ? "bg-lantern" : "bg-accent"}`}
            style={{ width: `${Math.min(100, (screenAvg / 4) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Signals — computed stories from the selected window               */
/* ---------------------------------------------------------------- */
export function Signals({ current, previous }: { current: DayLog[]; previous: DayLog[] }) {
  const signals = useMemo(() => {
    if (current.length === 0) return [];
    const out: { icon: typeof Sparkles; tone: string; title: string; body: string }[] = [];

    // 1 — Peak weekday
    const buckets: DayLog[][] = [[], [], [], [], [], [], []];
    for (const d of current) buckets[(d.date.getDay() + 6) % 7].push(d);
    let bestIdx = 0, bestVal = -1, overall = 0;
    buckets.forEach((b, i) => {
      if (!b.length) return;
      const a = avg(b, (d) => d.focus);
      overall += a * b.length;
      if (a > bestVal) { bestVal = a; bestIdx = i; }
    });
    overall /= current.length;
    out.push({
      icon: Sparkles,
      tone: "text-accent bg-accentsoft",
      title: `You peak on ${WEEKDAY_FULL[bestIdx]}`,
      body: `${Math.round(bestVal)} avg focus vs ${Math.round(overall)} overall — defend that morning for deep work.`,
    });

    // 2 — Sleep debt / surplus
    const sleep = avg(current, (d) => d.sleepHours);
    const debt = (8 - sleep) * current.length;
    out.push(
      sleep >= 7.5
        ? {
            icon: MoonStar,
            tone: "text-info bg-info/10",
            title: "Recovery is compounding",
            body: `${sleep.toFixed(1)}h average across ${current.length} days — past-you set up future-you well.`,
          }
        : {
            icon: MoonStar,
            tone: "text-lantern bg-lantern/10",
            title: "Sleep debt is accruing",
            body: `${sleep.toFixed(1)}h vs 8.0h target — about ${Math.max(0, Math.round(debt))}h owed this window. Tonight pays it down.`,
          }
    );

    // 3 — Movement delta vs previous window
    const moveCur = total(current, (d) => d.exerciseMin);
    const movePrev = total(previous, (d) => d.exerciseMin);
    const moveDelta = deltaPct(moveCur, movePrev);
    const moveUp = moveDelta >= 0;
    out.push({
      icon: moveUp ? TrendingUp : TrendingDown,
      tone: moveUp ? "text-matcha bg-matcha/10" : "text-bad bg-bad/10",
      title: `Movement ${moveUp ? "up" : "down"} ${Math.abs(moveDelta).toFixed(0)}%`,
      body: `${moveCur}m this window vs ${movePrev}m prior — ${moveUp ? "the habit is sticking." : "future-you would like ten more minutes a day."}`,
    });

    // 4 — Screen creep
    const scrCur = avg(current, (d) => d.screenMin);
    const scrPrev = avg(previous, (d) => d.screenMin);
    const scrDelta = deltaPct(scrCur, scrPrev);
    const creep = scrDelta > 3;
    out.push({
      icon: MonitorSmartphone,
      tone: creep ? "text-bad bg-bad/10" : "text-matcha bg-matcha/10",
      title: creep ? "Evening screen creep" : "Screens under discipline",
      body: creep
        ? `+${scrDelta.toFixed(0)}% vs prior window (${Math.round(scrCur)}m/day) — evenings are drifting later.`
        : `${Math.abs(scrDelta).toFixed(0)}% ${scrDelta < 0 ? "down" : "flat"} vs prior (${Math.round(scrCur)}m/day) — the phone goes to bed early.`,
    });

    return out;
  }, [current, previous]);

  return (
    <div className="card flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[0.55rem] uppercase tracking-[0.28em] text-accent">兆し · Signals</p>
          <h2 className="mt-1 font-display text-[1.02rem] font-semibold tracking-tight text-ink">What the data whispers</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card2 px-2 py-1 font-mono text-[0.5rem] uppercase tracking-[0.2em] text-muted">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" /> Live
        </span>
      </div>

      <ul className="mt-4 flex-1 space-y-2">
        {signals.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={i} className="flex items-start gap-3 rounded-xl border border-line/70 bg-card2/40 p-3 transition-colors duration-200 hover:border-line2 hover:bg-card2">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
                <Icon size={15} />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.75rem] font-semibold leading-snug text-ink">{s.title}</span>
                <span className="mt-0.5 block text-[0.66rem] leading-snug text-muted">{s.body}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 font-mono text-[0.52rem] uppercase tracking-[0.18em] text-faint">
        <BookOpenCheck size={11} /> Computed live · last {current.length} days
      </p>
    </div>
  );
}
