/* ------------------------------------------------------------------ */
/*  Sakura OS — data engine                                            */
/*  Deterministic, seeded sample data: ~220 days of a lived life.      */
/* ------------------------------------------------------------------ */

export type Segment = "all" | "weekdays" | "weekends";
export type RangeKey = 7 | 14 | 30 | 90;

export interface DayLog {
  date: Date;
  iso: string;
  dayLabel: string;      // "Mar 14"
  fullLabel: string;     // "Tue, Mar 14"
  weekdayShort: string;  // "Tue"
  isWeekend: boolean;
  sleepHours: number;    // 4.8 – 9.6
  deepWorkMin: number;   // 0 – 480
  exerciseMin: number;   // 0 – 120
  mood: number;          // 1 – 10
  screenMin: number;     // 60 – 330
  readingPages: number;  // 0 – 60
  meditationMin: number; // 0 – 30
  focus: number;         // 0 – 100 composite
  lifeScore: number;     // 0 – 100 composite
}

/* Seeded RNG so the data is stable across reloads */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260320);
const noise = (amp: number) => (rand() - 0.5) * 2 * amp;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildAllDays(): DayLog[] {
  const days: DayLog[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const TOTAL = 224;

  for (let i = TOTAL - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dow = d.getDay();
    const isWeekend = dow === 0 || dow === 6;
    const idx = TOTAL - 1 - i; // 0 = oldest

    // Slow seasonal drift + gentle 2-week cycles keep the curves organic
    const drift = Math.sin(idx / 21) * 0.9 + Math.sin(idx / 9.5) * 0.45;

    // Sleep — slightly deeper on weekends, plus drift
    let sleep = 6.9 + (isWeekend ? 0.85 : 0) + drift * 0.55 + noise(0.85);
    sleep = clamp(sleep, 4.8, 9.6);

    // Deep work — weekday-biased, with occasional deep-flow bonuses
    let deep = (isWeekend ? 105 : 235) + drift * 38 + noise(95);
    if (rand() < 0.09) deep += 110 + rand() * 60; // flow state day
    deep = clamp(deep, 0, 480);

    // Movement — mix of walks, gym and rest days
    let ex = 30 + Math.sin(idx / 13) * 12 + noise(17);
    if (rand() < 0.26) ex += 32 + rand() * 28; // gym / long ride
    if (rand() < 0.08) ex = rand() * 8;        // full rest day
    if (idx >= TOTAL - 8) ex = Math.max(ex + 16, 24); // recent upswing → live streak
    ex = clamp(ex, 0, 120);

    // Screen time — inverse of discipline, creeps with poor sleep
    let screen = 158 + Math.sin(idx / 17 + 1.4) * 34 + noise(48);
    if (sleep < 6.4) screen += 42;
    screen = clamp(screen, 62, 335);

    // Mood & energy
    let mood = 6.7 + drift * 0.8 + (sleep - 7) * 0.55 - (screen - 150) * 0.0035 + noise(1.35);
    mood = clamp(mood, 2.8, 9.8);

    // Reading & meditation
    const readingPages = clamp(Math.round((rand() < 0.18 ? 0 : 14 + rand() * 26 + Math.sin(idx / 11) * 8 + noise(8))), 0, 62);
    const meditationMin = rand() < 0.62 ? clamp(Math.round(7 + rand() * 16 + (isWeekend ? 4 : 0)), 0, 30) : 0;

    // Composite focus score — weighted sleep, screen-light evenings, movement
    const sleepN = clamp((sleep - 4.8) / (9.6 - 4.8), 0, 1);
    const screenN = clamp((screen - 62) / (335 - 62), 0, 1);
    const exN = clamp(ex / 75, 0, 1);
    let focus = 50 + sleepN * 36 + exN * 10 - screenN * 8 + drift * 4 + noise(5.5);
    focus = clamp(focus, 34, 97);

    const lifeScore = clamp(focus * 0.45 + (mood / 10) * 30 + sleepN * 15 + exN * 10, 0, 100);

    const iso = d.toISOString().slice(0, 10);
    days.push({
      date: d,
      iso,
      dayLabel: `${MONTHS[d.getMonth()]} ${d.getDate()}`,
      fullLabel: `${WEEKDAYS[dow]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`,
      weekdayShort: WEEKDAYS[dow],
      isWeekend,
      sleepHours: round1(sleep),
      deepWorkMin: Math.round(deep),
      exerciseMin: Math.round(ex),
      mood: round1(mood),
      screenMin: Math.round(screen),
      readingPages,
      meditationMin,
      focus: Math.round(focus),
      lifeScore: Math.round(lifeScore),
    });
  }
  return days;
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export const ALL_DAYS: DayLog[] = buildAllDays();

/* ------------------------------------------------------------------ */
/*  Windowing                                                          */
/* ------------------------------------------------------------------ */
const segmentMatch = (d: DayLog, seg: Segment) =>
  seg === "all" ? true : seg === "weekends" ? d.isWeekend : !d.isWeekend;

export function windowDays(all: DayLog[], range: RangeKey, segment: Segment) {
  const current = all.slice(all.length - range).filter((d) => segmentMatch(d, segment));
  const prevEnd = all.length - range;
  const previous = all.slice(Math.max(0, prevEnd - range), prevEnd).filter((d) => segmentMatch(d, segment));
  return { current, previous };
}

/* ------------------------------------------------------------------ */
/*  Aggregation helpers                                                */
/* ------------------------------------------------------------------ */
export const avg = (days: DayLog[], pick: (d: DayLog) => number) =>
  days.length ? days.reduce((s, d) => s + pick(d), 0) / days.length : 0;

export const total = (days: DayLog[], pick: (d: DayLog) => number) =>
  days.reduce((s, d) => s + pick(d), 0);

/** Percentage delta of current vs previous period (guard against 0) */
export function deltaPct(current: number, previous: number): number {
  if (!previous) return 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export type Status = "Peak" | "Steady" | "Low";
export const statusOf = (focus: number): Status => (focus >= 80 ? "Peak" : focus >= 62 ? "Steady" : "Low");

/* ------------------------------------------------------------------ */
/*  Metric registry — drives KPI cards + the trend chart               */
/* ------------------------------------------------------------------ */
export type MetricKey = "focus" | "sleep" | "deepWork" | "exercise" | "mood" | "screen";

export interface MetricDef {
  key: MetricKey;
  label: string;
  short: string;
  unit: string;
  better: "up" | "down";
  get: (d: DayLog) => number;
  fmt: (v: number) => string;
  hex: string; // series color
}

export const METRICS: Record<MetricKey, MetricDef> = {
  focus: {
    key: "focus", label: "Focus Score", short: "Focus", unit: "pts", better: "up",
    get: (d) => d.focus, fmt: (v) => `${Math.round(v)}`,
    hex: "#f2a3bc",
  },
  sleep: {
    key: "sleep", label: "Avg Sleep", short: "Sleep", unit: "hrs", better: "up",
    get: (d) => d.sleepHours, fmt: (v) => `${v.toFixed(1)}h`,
    hex: "#8fb0d4",
  },
  deepWork: {
    key: "deepWork", label: "Deep Work", short: "Deep work", unit: "per day", better: "up",
    get: (d) => d.deepWorkMin,
    fmt: (v) => (v >= 60 ? `${Math.floor(v / 60)}h ${String(Math.round(v % 60)).padStart(2, "0")}m` : `${Math.round(v)}m`),
    hex: "#e6b873",
  },
  exercise: {
    key: "exercise", label: "Movement", short: "Movement", unit: "min / day", better: "up",
    get: (d) => d.exerciseMin, fmt: (v) => `${Math.round(v)}m`,
    hex: "#9dbb87",
  },
  mood: {
    key: "mood", label: "Mood", short: "Mood", unit: "/ 10", better: "up",
    get: (d) => d.mood, fmt: (v) => v.toFixed(1),
    hex: "#c9b1e8",
  },
  screen: {
    key: "screen", label: "Screen Time", short: "Screen", unit: "per day", better: "down",
    get: (d) => d.screenMin,
    fmt: (v) => (v >= 60 ? `${Math.floor(v / 60)}h ${String(Math.round(v % 60)).padStart(2, "0")}m` : `${Math.round(v)}m`),
    hex: "#a3a0b8",
  },
};

/* Chart palette per theme — passed into Recharts props */
export interface ChartPalette {
  grid: string;
  axis: string;
  accent: string;
  lantern: string;
  matcha: string;
  info: string;
  violet: string;
  card: string;
  line: string;
  muted: string;
  ink: string;
}

export const chartPalette = (dark: boolean): ChartPalette =>
  dark
    ? {
        grid: "rgba(236,231,224,0.07)", axis: "#8d8798", accent: "#f2a3bc", lantern: "#e6b873",
        matcha: "#9dbb87", info: "#8fb0d4", violet: "#c9b1e8",
        card: "#262230", line: "rgba(236,231,224,0.12)", muted: "#9d97a8", ink: "#ece7de",
      }
    : {
        grid: "rgba(35,32,42,0.09)", axis: "#8f8a86", accent: "#c9557c", lantern: "#c98f3d",
        matcha: "#6f8f5f", info: "#4f7396", violet: "#8a6fc9",
        card: "#fffdf6", line: "rgba(35,32,42,0.14)", muted: "#6e6875", ink: "#23202a",
      };

/* Streak: consecutive days (ending today) with >= 15 min movement */
export function movementStreak(all: DayLog[]): number {
  let streak = 0;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i].exerciseMin >= 15) streak++;
    else break;
  }
  return streak;
}

export const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const WEEKDAY_FULL = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
