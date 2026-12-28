import { useMemo } from "react";
import { Flower2, Sparkles, Flame, MoonStar, Footprints, ChevronRight } from "lucide-react";
import { ALL_DAYS, movementStreak } from "../lib/data";
import banner from "../assets/sakura-banner.jpg";

const APHORISMS = [
  { jp: "一期一会", en: "One time, one meeting — this moment returns never." },
  { jp: "静かな水は深い", en: "Still water runs deep — quiet focus, great depth." },
  { jp: "継続は力なり", en: "Continuance is strength — small reps, compounded." },
  { jp: "石の上にも三年", en: "Three years on a cold stone — mastery loves patience." },
  { jp: "和敬清寂", en: "Harmony, respect, purity, tranquility — the way of tea." },
];

function buildPetals(count: number) {
  const rng = (() => {
    let s = 987123;
    return () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  })();
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: 8 + rng() * 84,
    size: 5 + rng() * 9,
    delay: -rng() * 14,
    duration: 9 + rng() * 9,
    drift: -40 - rng() * 110,
    rotate: 380 + rng() * 320,
    opacity: 0.55 + rng() * 0.4,
  }));
}

export default function Hero({ onReflect }: { onReflect: () => void }) {
  const petals = useMemo(() => buildPetals(9), []);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 5 ? "Moonlit, Kaito." : hour < 12 ? "Good morning, Kaito." : hour < 18 ? "Good afternoon, Kaito." : "Good evening, Kaito.";
  const dateLine = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const aphorism = APHORISMS[dayOfYear % APHORISMS.length];

  // Week-at-a-glance aggregates
  const week = ALL_DAYS.slice(-7);
  const deepMin = week.reduce((s, d) => s + d.deepWorkMin, 0);
  const deepHours = deepMin / 60;
  const GOAL_H = 22;
  const pct = Math.min(100, Math.round((deepHours / GOAL_H) * 100));
  const moveSessions = week.filter((d) => d.exerciseMin >= 15).length;
  const pages = week.reduce((s, d) => s + d.readingPages, 0);
  const streak = movementStreak(ALL_DAYS);
  const todayLog = ALL_DAYS[ALL_DAYS.length - 1];

  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <section id="overview" aria-label="Welcome" className="relative overflow-hidden rounded-3xl border border-line shadow-[var(--shadow-lg)]">
      {/* Backdrop */}
      <img
        src={banner}
        alt="Misty pagoda and cherry blossom over a stone path"
        className="absolute inset-0 h-full w-full object-cover object-[68%_30%]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0d0b12]/92 via-[#0d0b12]/62 to-[#0d0b12]/5" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b12]/80 via-transparent to-[#0d0b12]/35" />

      {/* Petals */}
      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.35,
            ["--petal-t" as string]: `${p.duration}s`,
            ["--petal-d" as string]: `${p.delay}s`,
            ["--petal-x" as string]: `${p.drift}px`,
            ["--petal-r" as string]: `${p.rotate}deg`,
            ["--petal-o" as string]: p.opacity,
          }}
        />
      ))}

      <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10 lg:p-9">
        {/* Left copy */}
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-2 pr-3 backdrop-blur-md">
            <Flower2 size={13} className="text-[#f6c3d4]" />
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.26em] text-white/85">桜 · Personal rhythm</span>
          </div>

          <h1 className="mt-4 font-display text-[1.9rem] font-medium leading-[1.08] tracking-tight text-[#f5f0e8] sm:text-[2.6rem] xl:text-[2.9rem]">
            {greeting.replace("Kaito.", "")}
            <em className="font-light italic text-[#f2a3bc]">Kaito.</em>
          </h1>
          <p className="mt-2.5 font-mono text-[0.66rem] uppercase tracking-[0.2em] text-white/60">{dateLine}</p>

          <div className="mt-5 flex max-w-lg items-start gap-2.5">
            <Sparkles size={15} className="mt-1 shrink-0 text-[#e6b873]" />
            <p className="font-display text-[0.92rem] font-light italic leading-snug text-white/85">
              <span className="font-jp not-italic text-[#f6c3d4]">{aphorism.jp}</span>
              <span className="mx-2 text-white/35">·</span>
              {aphorism.en}
            </p>
          </div>

          {/* Quick stat chips */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/10 px-3 py-1.5 text-[0.72rem] font-medium text-white/90 backdrop-blur-md">
              <Flame size={13} className="text-[#e6b873]" /> {streak}-day movement streak
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/10 px-3 py-1.5 text-[0.72rem] font-medium text-white/90 backdrop-blur-md">
              <MoonStar size={13} className="text-[#8fb0d4]" /> {todayLog.sleepHours.toFixed(1)}h last night
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/10 px-3 py-1.5 text-[0.72rem] font-medium text-white/90 backdrop-blur-md">
              <Footprints size={13} className="text-[#9dbb87]" /> {todayLog.exerciseMin}m moved today
            </span>
            <button
              onClick={onReflect}
              className="group inline-flex items-center gap-1 rounded-xl border border-[#f2a3bc]/40 bg-[#f2a3bc]/15 px-3 py-1.5 text-[0.72rem] font-semibold text-[#f6c3d4] backdrop-blur-md transition-all duration-300 hover:bg-[#f2a3bc]/25"
            >
              Open daily log
              <ChevronRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* Right: weekly intent ring */}
        <div className="hidden w-[240px] shrink-0 flex-col items-center rounded-2xl border border-white/12 bg-[#0d0b12]/45 p-5 backdrop-blur-xl md:flex">
          <p className="font-mono text-[0.55rem] uppercase tracking-[0.26em] text-white/60">Week’s Deep Work</p>
          <div className="relative mt-3">
            <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`${pct}% of weekly deep work goal`}>
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f2a3bc" />
                  <stop offset="100%" stopColor="#e6b873" />
                </linearGradient>
              </defs>
              <circle cx="66" cy="66" r={R} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="10" />
              <circle
                cx="66" cy="66" r={R} fill="none" stroke="url(#ringGrad)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C - (C * pct) / 100}
                transform="rotate(-90 66 66)"
                style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[1.7rem] font-semibold leading-none text-[#f5f0e8] tabular">{pct}<span className="text-base align-top">%</span></span>
              <span className="mt-1 font-mono text-[0.48rem] uppercase tracking-[0.2em] text-white/55">of goal</span>
            </div>
          </div>
          <p className="mt-3 text-center text-[0.74rem] font-medium text-white/85 tabular">
            {deepHours.toFixed(1)}h <span className="text-white/45">of {GOAL_H}h</span>
          </p>
          <div className="mt-3 w-full space-y-1.5 border-t border-white/10 pt-3 text-[0.65rem] text-white/70">
            <div className="flex items-center justify-between"><span>Movement</span><span className="tabular text-white/90">{moveSessions}/5 sessions</span></div>
            <div className="flex items-center justify-between"><span>Reading</span><span className="tabular text-white/90">{pages} pages</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
