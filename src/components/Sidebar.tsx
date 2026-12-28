import {
  LayoutDashboard,
  ChartLine,
  AudioWaveform,
  NotebookPen,
  Sparkles,
  X,
  Flame,
  BedDouble,
} from "lucide-react";
import { ALL_DAYS, movementStreak } from "../lib/data";
import avatar from "../assets/avatar.jpg";

export type NavId = "overview" | "trends" | "rhythm" | "log" | "signals";

const NAV: { id: NavId; label: string; icon: typeof LayoutDashboard; target: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, target: "overview" },
  { id: "trends", label: "Trend Explorer", icon: ChartLine, target: "trends" },
  { id: "rhythm", label: "Rhythm & Heatmap", icon: AudioWaveform, target: "rhythm" },
  { id: "log", label: "Daily Log", icon: NotebookPen, target: "log" },
  { id: "signals", label: "Signals", icon: Sparkles, target: "signals" },
];

function ToriiMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3.2 8.6c6.4 2.4 19.2 2.4 25.6 0l-1.7 4H4.9l-1.7-4Z" />
      <rect x="6.4" y="14.6" width="19.2" height="2.7" rx="1.35" />
      <path d="M9.6 13.2h3l-.6 14.6h-3.6l-.6-14.6h1.8Z" opacity="0.92" />
      <path d="M19.4 13.2h3l.6 14.6h-3.6l-1.4 0 .6-14.6h0.8Z" opacity="0.92" />
    </svg>
  );
}

function longestStreak(days: typeof ALL_DAYS) {
  let best = 0, run = 0;
  for (const d of days) {
    if (d.exerciseMin >= 15) { run += 1; best = Math.max(best, run); } else run = 0;
  }
  return best;
}

export default function Sidebar({
  open,
  onClose,
  active,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  active: NavId;
  onNavigate: (id: NavId, target: string) => void;
}) {
  const streak = movementStreak(ALL_DAYS);
  const best = longestStreak(ALL_DAYS);

  return (
    <>
      {/* Mobile scrim */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-line bg-card transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
        aria-label="Primary navigation"
      >
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-line px-5 pb-4 pt-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-[#131019] shadow-[0_6px_18px_var(--accent-soft)]">
            <ToriiMark className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[1.35rem] font-semibold leading-none tracking-tight text-ink">Sakura</span>
              <span className="font-jp text-sm text-accent">桜</span>
            </div>
            <p className="mt-1 font-mono text-[0.56rem] uppercase tracking-[0.22em] text-muted">Personal Analytics OS</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto rounded-lg p-2 text-muted transition-colors hover:bg-card2 hover:text-ink lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 font-mono text-[0.58rem] uppercase tracking-[0.24em] text-faint">Workspace</p>
          <ul className="mt-2 space-y-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id, item.target)}
                    aria-current={isActive ? "page" : undefined}
                    className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[0.83rem] font-medium transition-all duration-200 ${
                      isActive ? "bg-accentsoft text-accentstrong" : "text-muted hover:bg-card2 hover:text-ink"
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-accent transition-all duration-300 ${
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-40"
                      }`}
                    />
                    <Icon size={17} strokeWidth={isActive ? 2.2 : 1.8} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.id === "log" && (
                      <span className="ml-auto rounded-md bg-card2 px-1.5 py-0.5 font-mono text-[0.58rem] text-faint">CSV</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Streak card */}
          <div className="mt-6 rounded-2xl border border-line bg-gradient-to-br from-accentsoft to-transparent p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accentsofter text-accent">
                <Flame size={17} strokeWidth={2} />
              </div>
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.2em] text-muted">Momentum</p>
            </div>
            <p className="mt-3 font-display text-[1.65rem] font-semibold leading-none text-ink tabular">
              {streak}<span className="ml-1 text-base font-medium text-muted">day streak</span>
            </p>
            <p className="mt-1.5 text-[0.7rem] leading-snug text-muted">
              Moving daily. Longest run <span className="font-semibold text-ink tabular">{best} days</span> — keep the chain unbroken.
            </p>
          </div>

          {/* Sleep note */}
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-line bg-card2/60 p-3.5">
            <BedDouble size={16} className="mt-0.5 shrink-0 text-info" />
            <p className="text-[0.68rem] leading-snug text-muted">
              Recovery drives everything else. Sleep is weighted <span className="text-ink">2×</span> in your Focus Score tonight.
            </p>
          </div>
        </nav>

        {/* Philosophy + user */}
        <div className="border-t border-line px-5 py-4">
          <p className="font-jp text-[0.95rem] leading-snug text-ink/80">一期一会</p>
          <p className="mt-0.5 font-mono text-[0.52rem] uppercase tracking-[0.18em] text-faint">One time, one meeting</p>
          <div className="mt-3.5 flex items-center gap-2.5">
            <div className="relative">
              <img src={avatar} alt="Kaito Nakamura" className="h-9 w-9 rounded-full border border-line object-cover" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-matcha" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[0.78rem] font-semibold text-ink">Kaito Nakamura</p>
              <p className="truncate font-mono text-[0.58rem] text-muted">kaito@sakura.os</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
