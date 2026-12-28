import { useMemo, useRef, useState } from "react";
import { ALL_DAYS, type DayLog, type Segment } from "../lib/data";

interface TipState {
  left: number;
  top: number;
  day: DayLog;
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Heatmap({ dark, segment }: { dark: boolean; segment: Segment }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<TipState | null>(null);

  const inSegment = (d: DayLog) =>
    segment === "all" ? true : segment === "weekends" ? d.isWeekend : !d.isWeekend;

  /* Trailing 26 weeks (182 days) — padded so columns align Mon→Sun */
  const weeks = useMemo(() => {
    const trailing = ALL_DAYS.slice(-182);
    const first = trailing[0];
    const leadPad = (first.date.getDay() + 6) % 7; // Mon-first offset
    const cells: (DayLog | null)[] = [...Array(leadPad).fill(null), ...trailing];
    while (cells.length % 7 !== 0) cells.push(null);
    const out: { cells: (DayLog | null)[]; month: string | null }[] = [];
    let lastMonth = -1;
    for (let i = 0; i < cells.length; i += 7) {
      const col = cells.slice(i, i + 7);
      const firstReal = col.find((c) => c !== null) ?? null;
      let month: string | null = null;
      if (firstReal && firstReal.date.getMonth() !== lastMonth) {
        month = MONTH_SHORT[firstReal.date.getMonth()];
        lastMonth = firstReal.date.getMonth();
      }
      out.push({ cells: col, month });
    }
    return out;
  }, []);

  const levelOf = (f: number | null) => {
    if (f === null) return -1;
    if (f < 50) return 0;
    if (f < 62) return 1;
    if (f < 74) return 2;
    if (f < 86) return 3;
    return 4;
  };
  const LEVELS = dark
    ? ["rgba(242,163,188,0.10)", "rgba(242,163,188,0.26)", "rgba(242,163,188,0.46)", "rgba(242,163,188,0.68)", "#f2a3bc"]
    : ["rgba(201,85,124,0.10)", "rgba(201,85,124,0.24)", "rgba(201,85,124,0.44)", "rgba(201,85,124,0.66)", "#c9557c"];

  const trailing182 = useMemo(() => ALL_DAYS.slice(-182), []);
  const strongDays = trailing182.filter((d) => d.focus >= 80).length;
  const trailingAvg = Math.round(trailing182.reduce((s, d) => s + d.focus, 0) / trailing182.length);

  const handleMove = (e: React.MouseEvent, day: DayLog) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.min(Math.max(e.clientX - rect.left + 14, 8), rect.width - 208);
    const top = Math.max(e.clientY - rect.top - 10, 4);
    setTip({ left, top, day });
  };

  return (
    <div className="card flex h-full flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 pb-3.5 pt-4">
        <div>
          <p className="font-mono text-[0.55rem] uppercase tracking-[0.28em] text-accent">持続 · Constancy</p>
          <h2 className="mt-1 font-display text-[1.02rem] font-semibold tracking-tight text-ink">182 days, dot by dot</h2>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-1.5 font-mono text-[0.52rem] uppercase tracking-[0.18em] text-faint">
          Less
          {LEVELS.map((c, i) => (
            <span key={i} className="h-3 w-3 rounded-[4px] border border-line" style={{ background: c }} />
          ))}
          More
        </div>
      </div>

      <div ref={boxRef} className="relative flex-1 overflow-x-auto px-5 pb-4 pt-4" onMouseLeave={() => setTip(null)}>
        <div className="flex gap-2">
          {/* Weekday gutter */}
          <div className="flex flex-col gap-[4px] pt-[18px]">
            {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => (
              <span key={i} className="flex h-[13px] items-center font-mono text-[0.5rem] uppercase leading-none text-faint">{d}</span>
            ))}
          </div>

          {/* Week columns */}
          <div className="flex gap-[4px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[4px]">
                <span className="h-[14px] font-mono text-[0.52rem] uppercase leading-none text-faint">{week.month ?? ""}</span>
                {week.cells.map((day, ci) => {
                  if (!day) return <span key={ci} className="h-[13px] w-[13px]" />;
                  const pass = inSegment(day);
                  const level = levelOf(day.focus);
                  return (
                    <button
                      key={ci}
                      aria-label={`${day.fullLabel}: focus ${day.focus}`}
                      onMouseMove={(e) => handleMove(e, day)}
                      onFocus={(e) => {
                        const rect = boxRef.current?.getBoundingClientRect();
                        const btn = (e.target as HTMLElement).getBoundingClientRect();
                        if (rect) setTip({ left: Math.min(btn.left - rect.left + 14, rect.width - 208), top: Math.max(btn.top - rect.top - 10, 4), day });
                      }}
                      onBlur={() => setTip(null)}
                      className="h-[13px] w-[13px] rounded-[4px] border border-transparent transition-transform duration-150 hover:scale-[1.45] hover:border-ink/30"
                      style={{
                        background: pass ? LEVELS[level] : "var(--card-3)",
                        opacity: pass ? 1 : 0.45,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Tooltip */}
        {tip && (
          <div className="tip pointer-events-none absolute z-10 w-[196px] px-3 py-2" style={{ left: tip.left, top: tip.top }}>
            <p className="font-mono text-[0.54rem] uppercase tracking-[0.18em] text-faint">{tip.day.fullLabel}</p>
            <p className="mt-1 flex items-baseline justify-between text-[0.72rem]">
              <span className="text-muted">Focus</span>
              <span className="font-semibold tabular text-ink">{tip.day.focus} pts</span>
            </p>
            <p className="flex items-baseline justify-between text-[0.72rem]">
              <span className="text-muted">Sleep</span>
              <span className="tabular text-ink">{tip.day.sleepHours.toFixed(1)}h</span>
            </p>
            <p className="flex items-baseline justify-between text-[0.72rem]">
              <span className="text-muted">Deep work</span>
              <span className="tabular text-ink">{tip.day.deepWorkMin}m</span>
            </p>
          </div>
        )}

        {/* Footer stats */}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-line pt-3">
          <p className="font-mono text-[0.56rem] uppercase tracking-[0.18em] text-faint">
            Avg focus <span className="ml-1 text-ink tabular">{trailingAvg}</span>
          </p>
          <p className="font-mono text-[0.56rem] uppercase tracking-[0.18em] text-faint">
            Peak days <span className="ml-1 text-ink tabular">{strongDays} × 80+</span>
          </p>
          <p className="font-mono text-[0.56rem] uppercase tracking-[0.18em] text-faint">
            Dimmed = <span className="text-muted">outside segment</span>
          </p>
        </div>
      </div>
    </div>
  );
}
