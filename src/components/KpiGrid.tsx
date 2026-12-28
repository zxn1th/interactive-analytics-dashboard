import {
  Brain,
  MoonStar,
  Hourglass,
  Dumbbell,
  Heart,
  MonitorSmartphone,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import { METRICS, type MetricKey, type DayLog, avg, deltaPct } from "../lib/data";

const ICONS: Record<MetricKey, typeof Brain> = {
  focus: Brain,
  sleep: MoonStar,
  deepWork: Hourglass,
  exercise: Dumbbell,
  mood: Heart,
  screen: MonitorSmartphone,
};

function Spark({ values, hex, id }: { values: number[]; hex: string; id: string }) {
  if (values.length < 2) return <div className="h-[38px] w-[104px]" />;
  const W = 104, H = 38, P = 2;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = P + (i / (values.length - 1)) * (W - P * 2);
    const y = H - P - ((v - min) / span) * (H - P * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${H} L${pts[0][0].toFixed(1)},${H} Z`;
  const gid = `spark-${id}`;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hex} stopOpacity="0.42" />
          <stop offset="100%" stopColor={hex} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={hex} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.1" fill={hex} />
    </svg>
  );
}

export default function KpiGrid({
  current,
  previous,
  selected,
  onSelect,
}: {
  current: DayLog[];
  previous: DayLog[];
  selected: MetricKey;
  onSelect: (m: MetricKey) => void;
}) {
  const keys: MetricKey[] = ["focus", "sleep", "deepWork", "exercise", "mood", "screen"];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {keys.map((key) => {
        const m = METRICS[key];
        const Icon = ICONS[key];
        const cur = avg(current, m.get);
        const prev = avg(previous, m.get);
        const delta = deltaPct(cur, prev);
        const flat = Math.abs(delta) < 0.05;
        const good = m.better === "up" ? delta >= 0 : delta <= 0;
        const active = selected === key;
        const Arrow = flat ? Minus : delta >= 0 ? ArrowUpRight : ArrowDownRight;
        const sparkVals = current.map(m.get);

        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            aria-pressed={active}
            title={`${m.label} over the selected window — click to ${active ? "keep" : "plot"} in the trend explorer`}
            className={`card card-hover group flex flex-col justify-between p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              active ? "kpi-active" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110"
                  style={{ background: `color-mix(in oklab, ${m.hex} 16%, transparent)`, color: m.hex }}
                >
                  <Icon size={15} strokeWidth={2} />
                </span>
                <span className="font-mono text-[0.56rem] font-medium uppercase leading-tight tracking-[0.16em] text-muted">
                  {m.label}
                </span>
              </span>
            </div>

            <p className="mt-3 whitespace-nowrap font-display text-[1.18rem] font-semibold leading-none tracking-tight text-ink tabular 2xl:text-[1.34rem]">
              {m.fmt(cur)}
              <span className="ml-1 whitespace-nowrap align-baseline font-mono text-[0.5rem] font-normal uppercase tracking-wider text-faint">{m.unit}</span>
            </p>
            <div className="mt-2 flex items-end justify-between gap-2">
              <span
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-mono text-[0.58rem] font-medium tabular ${
                  flat
                    ? "border-line bg-card2 text-muted"
                    : good
                      ? "border-good/25 bg-good/10 text-good"
                      : "border-bad/25 bg-bad/10 text-bad"
                }`}
              >
                <Arrow size={10} strokeWidth={2.5} />
                {flat ? "0.0" : `${Math.abs(delta).toFixed(1)}%`}
              </span>
              <Spark values={sparkVals} hex={m.hex} id={key} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
