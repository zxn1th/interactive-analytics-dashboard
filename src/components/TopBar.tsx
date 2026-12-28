import { useEffect, useRef, useState } from "react";
import {
  Menu,
  Search,
  Sun,
  Moon,
  Bell,
  X,
  MoonStar,
  Flame,
  MonitorSmartphone,
  ChevronDown,
} from "lucide-react";

interface Note {
  id: string;
  icon: typeof Flame;
  tint: string;
  title: string;
  body: string;
  time: string;
}

const SEED_NOTES: Note[] = [
  {
    id: "n1",
    icon: MoonStar,
    tint: "text-info bg-info/10",
    title: "Recovery debt",
    body: "Two nights under 6.5h. Deep work output dips ~18% the morning after — guard tonight.",
    time: "2h ago",
  },
  {
    id: "n2",
    icon: Flame,
    tint: "text-lantern bg-lantern/10",
    title: "Streak intact",
    body: "5 consecutive days with movement. Tomorrow keeps the chain — a 10-minute walk counts.",
    time: "8h ago",
  },
  {
    id: "n3",
    icon: MonitorSmartphone,
    tint: "text-accent bg-accentsoft",
    title: "Screen creep",
    body: "Evening screen time is up 14% vs your January baseline. Wind-down ritual drifting?",
    time: "Yesterday",
  },
];

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="hidden flex-col items-end leading-none md:flex" aria-label="Local time">
      <span className="font-mono text-[0.82rem] font-medium tracking-widest text-ink tabular">
        {pad(now.getHours())}:{pad(now.getMinutes())}
        <span className="text-faint">:{pad(now.getSeconds())}</span>
      </span>
      <span className="mt-1 font-mono text-[0.5rem] uppercase tracking-[0.22em] text-faint">Local · JST</span>
    </div>
  );
}

export default function TopBar({
  onMenu,
  dark,
  onToggleDark,
  query,
  onQueryChange,
  onJumpToLog,
}: {
  onMenu: () => void;
  dark: boolean;
  onToggleDark: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  onJumpToLog: () => void;
}) {
  const [notes, setNotes] = useState<Note[]>(SEED_NOTES);
  const [bellOpen, setBellOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape" && bellOpen) setBellOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bellOpen]);

  // Close popover on outside click
  useEffect(() => {
    if (!bellOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!bellRef.current?.contains(e.target as Node)) setBellOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [bellOpen]);

  const unread = !seen && notes.length > 0;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1720px] items-center gap-2 px-4 sm:gap-3 sm:px-6 xl:px-8">
        <button
          onClick={onMenu}
          aria-label="Open navigation"
          className="rounded-xl p-2.5 text-muted transition-colors hover:bg-card2 hover:text-ink lg:hidden"
        >
          <Menu size={19} />
        </button>

        {/* Breadcrumb */}
        <div className="hidden items-center gap-1.5 text-[0.72rem] text-muted sm:flex">
          <span className="transition-colors hover:text-ink">Sakura</span>
          <span className="text-faint">/</span>
          <span className="flex items-center gap-1 font-semibold text-ink">
            Overview
            <ChevronDown size={12} className="text-faint" />
          </span>
        </div>

        {/* Search */}
        <div className="ml-auto flex items-center">
          <label className="group relative flex items-center">
            <Search size={15} className="pointer-events-none absolute left-3 text-faint transition-colors group-focus-within:text-accent" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onJumpToLog()}
              placeholder="Search your log — “peak”, “mar 12”, “rest”…"
              aria-label="Search daily log"
              className="h-9 w-36 rounded-xl border border-line bg-card pl-9 pr-8 text-[0.78rem] text-ink placeholder:text-faint transition-all duration-300 focus:w-44 focus:border-line2 focus:outline-none sm:w-44 sm:focus:w-60 lg:w-52 lg:focus:w-72"
            />
            <kbd className="pointer-events-none absolute right-2.5 rounded-md border border-line bg-card2 px-1.5 py-0.5 font-mono text-[0.6rem] text-faint">
              /
            </kbd>
          </label>
        </div>

        <LiveClock />

        {/* Theme toggle */}
        <button
          onClick={onToggleDark}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          title={dark ? "Switch to washi (light)" : "Switch to sumi (dark)"}
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-muted transition-all duration-300 hover:border-line2 hover:text-accent"
        >
          <Sun size={17} className={`absolute transition-all duration-500 ${dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />
          <Moon size={17} className={`absolute transition-all duration-500 ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} />
        </button>

        {/* Notifications */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => {
              setBellOpen((v) => !v);
              setSeen(true);
            }}
            aria-label={`Notifications${notes.length ? `, ${notes.length} unread` : ""}`}
            aria-expanded={bellOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-muted transition-all duration-300 hover:border-line2 hover:text-ink"
          >
            <Bell size={17} />
            {unread && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-card" />}
          </button>

          {bellOpen && (
            <div className="absolute right-0 z-30 mt-3 w-[min(92vw,370px)] overflow-hidden rounded-2xl border border-line2 bg-card shadow-[var(--shadow-lg)] fade-up">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="font-mono text-[0.6rem] uppercase tracking-[0.22em] text-muted">Signals for you</p>
                {notes.length > 0 && (
                  <button onClick={() => setNotes([])} className="text-[0.68rem] font-semibold text-accent transition-colors hover:text-accentstrong">
                    Clear all
                  </button>
                )}
              </div>
              {notes.length === 0 ? (
                <p className="px-4 py-6 text-center text-[0.78rem] text-muted">All quiet. Nothing needs your attention. 靜かです。</p>
              ) : (
                <ul className="max-h-[380px] divide-y divide-line overflow-y-auto">
                  {notes.map((n) => {
                    const Icon = n.icon;
                    return (
                      <li key={n.id} className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accentsofter">
                        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${n.tint}`}>
                          <Icon size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[0.75rem] font-semibold text-ink">{n.title}</span>
                          <span className="mt-0.5 block text-[0.68rem] leading-snug text-muted">{n.body}</span>
                          <span className="mt-1 block font-mono text-[0.54rem] uppercase tracking-[0.18em] text-faint">{n.time}</span>
                        </span>
                        <button
                          onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                          aria-label="Dismiss notification"
                          className="rounded-md p-1 text-faint opacity-0 transition-all hover:bg-card2 hover:text-ink focus:opacity-100 group-hover:opacity-100"
                        >
                          <X size={13} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
