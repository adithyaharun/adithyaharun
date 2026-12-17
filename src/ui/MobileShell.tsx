import { animate } from "animejs";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { DESKTOP_FPS } from "../lib/anim";
import { sfx } from "../lib/sfx";
import { ZONE_CITY } from "../lib/zone";
import { FILE_NO } from "../data/profile";
import { NOTE_PREVIEW } from "./CoworkerNote";

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function Signal() {
  return (
    <svg viewBox="0 0 11 10" className="h-[1.05rem] w-auto" shapeRendering="crispEdges" fill="currentColor">
      <rect x="0" y="7" width="2" height="3" />
      <rect x="4" y="4" width="2" height="6" />
      <rect x="8" y="0" width="2" height="10" />
    </svg>
  );
}

const hhmm = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const fullDate = (d: Date) =>
  `${d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" }).toUpperCase()} ${d.getFullYear()}`;

export function StatusBar({ onOpen }: { onOpen: () => void }) {
  const now = useNow();
  return (
    <button type="button" className="status-bar" onClick={onOpen} aria-label="Open quick settings">
      <span className="tabular-nums">{hhmm(now)}</span>
      <span className="status-carrier">APRDTH</span>
      <span className="status-icons" aria-hidden="true">
        <Signal />
        <span>87% ▮</span>
      </span>
    </button>
  );
}

export function HomeClock() {
  const now = useNow();
  return (
    <div className="home-clock" aria-hidden="true">
      <p className="home-time tabular-nums">{hhmm(now)}</p>
      <p className="home-date">{fullDate(now)} | {ZONE_CITY}</p>
    </div>
  );
}

function useSlideIn(from: "down" | "up") {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const a = animate(el.current, {
      y: [from === "down" ? "-100%" : "100%", "0%"],
      opacity: [0, 1],
      duration: 240,
      ease: "outQuad",
      frameRate: DESKTOP_FPS,
    });
    return () => void a.pause();
  }, [from]);
  return el;
}

const QS_ICONS = {
  crt: ["###########", "#.........#", "#.........#", "#.........#", "#.........#", "#.........#", "###########", "....###....", "..#######.."],
  large: ["####.####", "####.####", "####.####", "####.####", ".........", "####.####", "####.####", "####.####", "####.####"],
  sound: ["....#......", "...##...#..", "..#.#.#..#.", "###.#..#.#.", "#...#..#.#.", "#...#..#.#.", "###.#..#.#.", "..#.#.#..#.", "...##...#..", "....#......"],
  muted: ["....#......", "...##......", "..#.#......", "###.#.#...#", "#...#..#.#.", "#...#...#..", "###.#..#.#.", "..#.#.#...#", "...##......", "....#......"],
  about: ["..#####..", ".#.....#.", "#...#...#", "#.......#", "#...#...#", "#...#...#", "#...#...#", ".#.....#.", "..#####.."],
  restart: ["...####.#", "..#....##", ".#....###", "#........", "#........", "#.......#", ".#.....#.", "..#####.."],
  power: ["....#....", ".#..#..#.", "#...#...#", "#...#...#", "#.......#", "#.......#", ".#.....#.", "..#####.."],
};

export type QsIcon = keyof typeof QS_ICONS;

function Px({ name }: { name: QsIcon }) {
  const rows = QS_ICONS[name];
  const d = rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} className="qs-icon" shapeRendering="crispEdges" aria-hidden="true">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

type Toggle = { label: string; icon: QsIcon; on: boolean; toggle: () => void };

export function QuickSettings({
  toggles,
  onAbout,
  onRestart,
  onPowerOff,
  onClose,
}: {
  toggles: Toggle[];
  onAbout: () => void;
  onRestart: () => void;
  onPowerOff: () => void;
  onClose: () => void;
}) {
  const now = useNow();
  const el = useSlideIn("down");
  const actions: { label: string; icon: QsIcon; run: () => void }[] = [
    { label: "ABOUT", icon: "about", run: onAbout },
    { label: "RESTART", icon: "restart", run: onRestart },
    { label: "POWER OFF", icon: "power", run: onPowerOff },
  ];
  return (
    <div className="sheet-clip">
      <div ref={el} className="sheet" role="dialog" aria-label="Quick settings">
        <p className="mb-3 flex justify-between text-[1.3rem]">
          <span>{fullDate(now)}</span>
          <span className="tabular-nums">{now.toLocaleTimeString("en-GB")}</span>
        </p>
        <div className="qs-grid">
          {toggles.map((t) => (
            <button key={t.icon} type="button" className="qs-tile" aria-pressed={t.on} onClick={t.toggle}>
              <span className="qs-bubble">
                <Px name={t.icon} />
              </span>
              <span className="qs-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="qs-actions">
          {actions.map((a) => (
            <button key={a.icon} type="button" className="qs-action" onClick={a.run}>
              <Px name={a.icon} />
              <span>{a.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-center opacity-60">APRDTH 14 | BUILD {FILE_NO}</p>
        <button type="button" className="sheet-handle" onClick={onClose} aria-label="Close quick settings">
          ▲
        </button>
      </div>
    </div>
  );
}

export function Recents({
  apps,
  onPick,
  onClearAll,
}: {
  apps: { id: string; label: string }[];
  onPick: (id: string) => void;
  onClearAll: () => void;
}) {
  const el = useSlideIn("up");
  return (
    <div className="sheet-clip">
      <div ref={el} className="sheet sheet-bottom" role="dialog" aria-label="Recent apps">
        {apps.length === 0 ? (
          <p className="py-4 text-center opacity-70">NO RECENT APPS.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {apps.map((a) => (
                <li key={a.id}>
                  <button type="button" className="recent-card" onClick={() => onPick(a.id)}>
                    ■ {a.label}
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-center">
              <button type="button" className="task-btn" onClick={onClearAll}>[ CLEAR ALL ]</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function NavBar({ onBack, onHome, onRecents }: { onBack: () => void; onHome: () => void; onRecents: () => void }) {
  return (
    <nav className="nav-bar" aria-label="System navigation">
      <button type="button" onClick={onBack} aria-label="Back">◄</button>
      <button type="button" onClick={onHome} aria-label="Home">●</button>
      <button type="button" onClick={onRecents} aria-label="Recent apps">■</button>
    </nav>
  );
}

export function Toast({ text }: { text: string }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(false), 2800);
    return () => window.clearTimeout(id);
  }, []);
  if (!shown) return null;
  return (
    <p className="toast" role="status" aria-live="polite">
      {text}
    </p>
  );
}

export function PhoneLock({ preview, onDone }: { preview: keyof typeof NOTE_PREVIEW; onDone: (openNote: boolean) => void }) {
  const now = useNow();
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; dy: number; moved: number; note: boolean } | null>(null);
  const leaving = useRef(false);

  const opacityAt = (dy: number) => 1 - Math.min(1, -dy / (root.current?.offsetHeight || 1)) * 0.7;

  const place = (dy: number) => {
    const el = root.current;
    if (!el) return;
    el.style.transform = `translateY(${dy}px)`;
    el.style.opacity = String(opacityAt(dy));
  };

  const unlock = (openNote = false, from = 0) => {
    const el = root.current;
    if (leaving.current || !el) return;
    leaving.current = true;
    sfx.blip();
    animate(el, {
      y: [from, -el.offsetHeight],
      opacity: [opacityAt(from), 0],
      duration: 300,
      ease: "outQuad",
      frameRate: DESKTOP_FPS,
      onComplete: () => onDone(openNote),
    });
  };

  const snapBack = (from: number) => {
    if (!root.current) return;
    animate(root.current, { y: [from, 0], opacity: [opacityAt(from), 1], duration: 220, ease: "outQuad", frameRate: DESKTOP_FPS });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement) return;
      if (e.key === "Enter" || e.key === " ") unlock();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (leaving.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, t: performance.now(), dy: 0, moved: 0, note: !!(e.target as Element).closest(".lock-note") };
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y));
    d.dy = Math.min(0, e.clientY - d.y);
    place(d.dy);
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved < 10) return unlock(d.note, d.dy);
    const flick = d.dy < -40 && performance.now() - d.t < 250;
    if (flick || -d.dy > (root.current?.offsetHeight ?? 0) * 0.25) return unlock(false, d.dy);
    snapBack(d.dy);
  };

  const onCancel = () => {
    const d = drag.current;
    drag.current = null;
    if (d) snapBack(d.dy);
  };

  return (
    <div
      ref={root}
      className="phone-lock"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      role="region"
      aria-label="Lock screen"
    >
      <div className="status-bar pointer-events-none border-0">
        <span />
        <span className="status-carrier">APRDTH</span>
        <span className="status-icons" aria-hidden="true">
          <Signal />
          <span>87% ▮</span>
        </span>
      </div>
      <div className="pt-16 text-center">
        <p className="home-time tabular-nums">{hhmm(now)}</p>
        <p className="home-date">{fullDate(now)}</p>
      </div>
      <button type="button" className="lock-note" onClick={(e) => e.detail === 0 && unlock(true)} aria-label="Open message from Agent BS">
        <span className="block opacity-70">■ AGENT BS | NOW</span>
        <span className="block truncate">{NOTE_PREVIEW[preview]}</span>
      </button>
      <div className="lock-hint">
        <svg viewBox="0 0 16 16" className="mx-auto mb-2 h-8 w-8" shapeRendering="crispEdges" aria-hidden="true">
          <path fill="currentColor" d="M5 2h6v1h1v4h1v7H3V7h1V3h1zm1 1v4h4V3zm1 6v3h2V9z" />
        </svg>
        <p>SWIPE UP TO UNLOCK</p>
      </div>
    </div>
  );
}
