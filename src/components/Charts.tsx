import { useMemo, useState, type ReactNode } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { TrendingUp, TrendingDown, Hourglass, Dumbbell, MoonStar } from "lucide-react";
import { chartPalette, METRICS, avg, WEEKDAY_FULL, type DayLog, type MetricKey } from "../lib/data";

/* ---------------------------------------------------------------- */
/* Shared chrome                                                      */
/* ---------------------------------------------------------------- */
export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function CardHeader({
  kicker,
  title,
  right,
}: {
  kicker: string;
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 pb-3.5 pt-4">
      <div>
        <p className="font-mono text-[0.55rem] uppercase tracking-[0.28em] text-accent">{kicker}</p>
        <h2 className="mt-1 font-display text-[1.02rem] font-semibold tracking-tight text-ink">{title}</h2>
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  );
}

export function ChartTip({ active, payload, label, fmt, unit }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="tip px-3 py-2">
      <p className="font-mono text-[0.55rem] uppercase tracking-[0.18em] text-faint">{p?.payload?.full ?? label}</p>
      <p className="mt-1 font-display text-[0.95rem] font-semibold tabular">
        {fmt ? fmt(p.value) : p.value}
        {unit && <span className="ml-1 font-mono text-[0.55rem] font-normal uppercase text-muted">{unit}</span>}
      </p>
    </div>
  );
}

const AXIS_FONT = { fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" };

/* ---------------------------------------------------------------- */
/* 1 · Trend explorer — area chart                                   */
/* ---------------------------------------------------------------- */
export function TrendChart({
  days,
  dark,
  metric,
  onMetricChange,
}: {
  days: DayLog[];
  dark: boolean;
  metric: MetricKey;
  onMetricChange: (m: MetricKey) => void;
}) {
  const pal = chartPalette(dark);
  const m = METRICS[metric];
  const data = useMemo(
    () => days.map((d) => ({ name: d.dayLabel, full: d.fullLabel, value: m.get(d) })),
    [days, m]
  );
  const mean = avg(days, m.get);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { value: 0, name: "—" });
  const half = Math.max(1, Math.floor(data.length / 2));
  const early = data.slice(0, half).reduce((s, d) => s + d.value, 0) / half;
  const late = data.slice(half).reduce((s, d) => s + d.value, 0) / (data.length - half || 1);
  const rising = late >= early;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        kicker="趋势 · Trend"
        title="The shape of your days"
        right={
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-card2 p-1">
            {(Object.keys(METRICS) as MetricKey[]).map((key) => {
              const def = METRICS[key];
              const active = key === metric;
              return (
                <button
                  key={key}
                  onClick={() => onMetricChange(key)}
                  aria-pressed={active}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 font-mono text-[0.58rem] uppercase tracking-wider transition-all duration-200 ${
                    active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: def.hex }} />
                  {def.short}
                </button>
              );
            })}
          </div>
        }
      />
      <div className="flex flex-1 flex-col px-3 pb-4 pt-4">
        <div className="h-[218px] w-full sm:h-[238px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 10, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={m.hex} stopOpacity={0.38} />
                  <stop offset="100%" stopColor={m.hex} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={pal.grid} strokeDasharray="0" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                tick={{ ...AXIS_FONT, fill: pal.axis }}
                dy={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ ...AXIS_FONT, fill: pal.axis }}
                width={52}
                domain={["dataMin - 1", "dataMax + 1"]}
              />
              <Tooltip
                cursor={{ stroke: m.hex, strokeOpacity: 0.4, strokeDasharray: "4 4" }}
                content={<ChartTip fmt={m.fmt} unit={m.unit} />}
              />
              <ReferenceLine
                y={mean}
                stroke={pal.axis}
                strokeOpacity={0.55}
                strokeDasharray="6 5"
                label={{ value: `avg ${m.fmt(mean)}`, position: "insideTopRight", fontSize: 9, fill: pal.axis, fontFamily: "'IBM Plex Mono', monospace" }}
              />
              <Area
                type="monotone"
                dataKey="value"
                name={m.label}
                stroke={m.hex}
                strokeWidth={2.4}
                fill="url(#trendFill)"
                dot={false}
                activeDot={{ r: 4.5, strokeWidth: 0, fill: m.hex }}
                animationDuration={650}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {/* Footnote stats */}
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line px-2 pt-3">
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-faint">
            Peak <span className="ml-1 text-ink tabular normal-case tracking-normal">{m.fmt(peak.value)} · {peak.name}</span>
          </p>
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-faint">
            Window avg <span className="ml-1 text-ink tabular normal-case tracking-normal">{m.fmt(mean)}</span>
          </p>
          <p className="flex items-center gap-1.5 font-mono text-[0.58rem] uppercase tracking-[0.18em] text-faint">
            Arc
            <span className={`flex items-center gap-1 tabular normal-case tracking-normal ${rising ? "text-good" : "text-bad"}`}>
              {rising ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {rising ? "rising" : "cooling"}
            </span>
          </p>
        </div>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- */
/* 2 · Weekly rhythm — bar chart by weekday                          */
/* ---------------------------------------------------------------- */
type RhythmKey = "deepWork" | "exercise" | "sleep";
const RHYTHM: Record<RhythmKey, { label: string; hex: (pal: string[]) => string; icon: typeof Hourglass; fmt: (v: number) => string; unit: string }> = {
  deepWork: { label: "Deep work", hex: () => "lantern", icon: Hourglass, fmt: (v) => `${Math.round(v)}m`, unit: "avg min" },
  exercise: { label: "Movement", hex: () => "matcha", icon: Dumbbell, fmt: (v) => `${Math.round(v)}m`, unit: "avg min" },
  sleep: { label: "Sleep", hex: () => "info", icon: MoonStar, fmt: (v) => `${v.toFixed(1)}h`, unit: "avg hrs" },
};

export function RhythmBars({ days, dark }: { days: DayLog[]; dark: boolean }) {
  const pal = chartPalette(dark);
  const [key, setKey] = useState<RhythmKey>("deepWork");
  const def = RHYTHM[key];
  const hexFor = { deepWork: pal.lantern, exercise: pal.matcha, sleep: pal.info }[key];
  const getter = key === "deepWork" ? (d: DayLog) => d.deepWorkMin : key === "exercise" ? (d: DayLog) => d.exerciseMin : (d: DayLog) => d.sleepHours;

  const data = useMemo(() => {
    const buckets: DayLog[][] = [[], [], [], [], [], [], []];
    for (const d of days) buckets[(d.date.getDay() + 6) % 7].push(d); // Mon first
    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({
      name: label,
      value: buckets[i].length ? Math.round(avg(buckets[i], getter) * 10) / 10 : 0,
      full: `${WEEKDAY_FULL[i]} · ${buckets[i].length}d sample`,
      n: buckets[i].length,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, key]);

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const best = data.reduce((b, d) => (d.value > b.value ? d : b), data[0]);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        kicker="规律 · Rhythm"
        title="When you do your best work"
        right={
          <div className="flex gap-1 rounded-xl border border-line bg-card2 p-1">
            {(Object.keys(RHYTHM) as RhythmKey[]).map((k) => {
              const RIcon = RHYTHM[k].icon;
              const active = k === key;
              return (
                <button
                  key={k}
                  onClick={() => setKey(k)}
                  aria-pressed={active}
                  title={RHYTHM[k].label}
                  aria-label={`Show ${RHYTHM[k].label} by weekday`}
                  className={`rounded-lg p-1.5 transition-all duration-200 ${active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}
                >
                  <RIcon size={15} />
                </button>
              );
            })}
          </div>
        }
      />
      <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
        <div className="h-[172px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 0, left: -14, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke={pal.grid} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ ...AXIS_FONT, fill: pal.axis }} dy={6} />
              <YAxis tickLine={false} axisLine={false} tick={{ ...AXIS_FONT, fill: pal.axis }} width={48} />
              <Tooltip cursor={{ fill: pal.grid, fillOpacity: 0.35 }} content={<ChartTip fmt={def.fmt} unit={def.unit} />} />
              <Bar dataKey="value" radius={[7, 7, 2, 2]} animationDuration={650} animationEasing="ease-out" maxBarSize={40}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={hexFor} fillOpacity={0.32 + 0.68 * (entry.value / maxVal)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-faint">
            Strongest <span className="ml-1 text-ink">{WEEKDAY_FULL[data.indexOf(best)]}</span>
          </p>
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.18em] text-faint tabular">
            {def.fmt(best.value)} <span className="text-faint">peak avg</span>
          </p>
        </div>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- */
/* 3 · Time allocation — donut                                       */
/* ---------------------------------------------------------------- */
export function AllocationDonut({ days, dark }: { days: DayLog[]; dark: boolean }) {
  const pal = chartPalette(dark);
  const [active, setActive] = useState(-1);

  const slices = useMemo(() => {
    const sum = (f: (d: DayLog) => number) => days.reduce((s, d) => s + f(d), 0);
    const sleepH = sum((d) => d.sleepHours);
    const deepH = sum((d) => d.deepWorkMin) / 60;
    const moveH = sum((d) => d.exerciseMin) / 60;
    const mindH = (sum((d) => d.readingPages * 1.8 + d.meditationMin)) / 60;
    const screenH = sum((d) => d.screenMin) / 60;
    const awake = sum((d) => 24 - d.sleepHours);
    const restH = Math.max(0, awake - deepH - moveH - mindH - screenH);
    return [
      { name: "Sleep", value: round2(sleepH), hex: pal.info },
      { name: "Rest & life", value: round2(restH), hex: pal.accent },
      { name: "Screen", value: round2(screenH), hex: pal.axis },
      { name: "Deep work", value: round2(deepH), hex: pal.lantern },
      { name: "Movement", value: round2(moveH), hex: pal.matcha },
      { name: "Mind & reading", value: round2(mindH), hex: pal.violet },
    ].filter((s) => s.value > 0.05);
  }, [days, pal]);

  const totalH = slices.reduce((s, x) => s + x.value, 0);
  const focusSlice = active >= 0 ? slices[active] : null;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader kicker="配分 · Allocation" title="Where the hours actually went" />
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 pb-4 pt-2">
        <div className="relative h-[168px] w-full max-w-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                content={
                  <div className="tip px-3 py-2">
                    <p className="font-semibold">{focusSlice?.name ?? "Hover a slice"}</p>
                    {focusSlice && (
                      <p className="tabular text-muted">
                        {focusSlice.value.toFixed(1)}h · {((focusSlice.value / totalH) * 100).toFixed(0)}%
                      </p>
                    )}
                  </div>
                }
              />
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="96%"
                paddingAngle={2.5}
                cornerRadius={6}
                strokeWidth={0}
                animationDuration={650}
                onMouseEnter={(_, i) => setActive(i)}
                onMouseLeave={() => setActive(-1)}
              >
                {slices.map((s, i) => (
                  <Cell
                    key={s.name}
                    fill={s.hex}
                    fillOpacity={active === -1 || active === i ? 1 : 0.25}
                    style={{ transition: "fill-opacity 0.3s ease", cursor: "pointer" }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          {/* Center readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-[1.32rem] font-semibold leading-none text-ink tabular">
              {focusSlice ? `${focusSlice.value.toFixed(1)}h` : `${Math.round(totalH)}h`}
            </span>
            <span className="mt-1 max-w-[84px] font-mono text-[0.48rem] uppercase leading-tight tracking-[0.18em] text-faint">
              {focusSlice ? focusSlice.name : "total tracked"}
            </span>
          </div>
        </div>
        {/* Legend */}
        <ul className="mt-1 grid w-full grid-cols-2 gap-x-3 gap-y-1.5">
          {slices.map((s, i) => (
            <li key={s.name}>
              <button
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(-1)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(-1)}
                className="flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-accentsofter"
              >
                <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: s.hex }} />
                <span className="truncate text-[0.66rem] text-muted">{s.name}</span>
                <span className="ml-auto font-mono text-[0.58rem] text-faint tabular">{((s.value / totalH) * 100).toFixed(0)}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

const round2 = (v: number) => Math.round(v * 100) / 100;
