import { animate, createDraggable } from "animejs";
import { steps } from "animejs/easings";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { FILE_NO } from "../data/profile";
import { DESKTOP_FPS } from "../lib/anim";
import { dirsFirst, isVisible, resolve, toPath, toSegments, vault, type FsDir, type FsFile, type FsNode } from "../lib/fs";
import { prefs } from "../lib/prefs";
import { session } from "../lib/session";
import { MOBILE } from "../lib/viewport";
import { sfx } from "../lib/sfx";
import { PixelIcon, type GlyphName } from "./PixelIcon";
import { SecretInput } from "./SecretInput";

export const USER = "a113";
export const HOME = `/mnt/classified/${FILE_NO}`;

type Rect = { left: number; top: number; width: number; height: number };

const wrapPoints = (name: string) =>
  name.split(/(?<=_)|(?=\.[^.]+$)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));

function relative(r: DOMRect, area: HTMLElement): Rect {
  const a = area.getBoundingClientRect();
  return { left: r.left - a.left, top: r.top - a.top, width: r.width, height: r.height };
}

export function zoomRect(area: HTMLElement, from: DOMRect, to: DOMRect, onDone: () => void) {
  const f = relative(from, area);
  const t = relative(to, area);
  const el = document.createElement("div");
  el.className = "zoom-rect";
  area.appendChild(el);
  animate(el, {
    left: [`${f.left}px`, `${t.left}px`],
    top: [`${f.top}px`, `${t.top}px`],
    width: [`${f.width}px`, `${t.width}px`],
    height: [`${f.height}px`, `${t.height}px`],
    duration: 260,
    ease: steps(8),
    frameRate: DESKTOP_FPS,
    onComplete: () => {
      el.remove();
      onDone();
    },
  });
}

export function DesktopIcon({
  glyph,
  label,
  shortcut,
  selected,
  onSelect,
  onOpen,
  iconRef,
}: {
  glyph: GlyphName;
  label: string;
  shortcut?: boolean;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
  iconRef?: (el: HTMLButtonElement | null) => void;
}) {
  const last = useRef(0);
  return (
    <button
      ref={iconRef}
      type="button"
      className="icon desk-icon"
      data-selected={selected}
      title={label}
      aria-label={`${label}${shortcut ? " (shortcut)" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail === 0) return onOpen();
        if (MOBILE) return onOpen();
        const now = performance.now();
        if (selected && now - last.current < 450) {
          last.current = 0;
          onOpen();
        } else {
          last.current = now;
          sfx.tap();
          onSelect();
        }
      }}
    >
      <PixelIcon name={glyph} shortcut={shortcut} className="h-12 w-auto" />
      <span className="icon-label">{wrapPoints(label)}</span>
    </button>
  );
}

export type WinState = { open: boolean; min: boolean; z: number };

export function Window({
  title,
  state,
  area,
  geometry,
  iconRect,
  taskRect,
  onFocus,
  onMinimize,
  onClose,
  onBack,
  children,
}: {
  title: string;
  state: WinState;
  area: RefObject<HTMLDivElement | null>;
  geometry: string;
  iconRect: () => DOMRect | null;
  taskRect: () => DOMRect | null;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onBack?: () => boolean;
  children: ReactNode;
}) {
  const el = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const prev = useRef<WinState | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!el.current || !bar.current || !area.current || !matchMedia("(min-width: 768px)").matches) return;
    const d = createDraggable(el.current, {
      trigger: bar.current,
      container: area.current,
      containerPadding: [0, 0, 0, 0],
      velocityMultiplier: 0.2,
      cursor: false,
      onGrab: onFocus,
    });
    return () => void d.revert();
  }, [area, onFocus]);

  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = state;
    const node = el.current;
    if (!node || !area.current) return;
    const visible = state.open && !state.min;
    const wasVisible = !!was && was.open && !was.min;
    if (!visible || wasVisible) {
      if (!busy.current) node.style.visibility = visible ? "visible" : "hidden";
      return;
    }
    const from = was?.min ? taskRect() : iconRect();
    node.style.visibility = "hidden";
    sfx.blip();
    if (!from) {
      node.style.visibility = "visible";
      return;
    }
    busy.current = true;
    zoomRect(area.current, from, node.getBoundingClientRect(), () => {
      busy.current = false;
      if (el.current) el.current.style.visibility = "visible";
    });
  });

  const out = (to: DOMRect | null, done: () => void) => {
    if (busy.current || !el.current || !area.current) return;
    sfx.tap();
    const from = el.current.getBoundingClientRect();
    el.current.style.visibility = "hidden";
    if (!to) return done();
    busy.current = true;
    zoomRect(area.current, from, to, () => {
      busy.current = false;
      done();
    });
  };

  return (
    <section
      ref={el}
      aria-label={title}
      onPointerDown={onFocus}
      style={{ zIndex: state.z, visibility: "hidden" }}
      className={`win ${geometry}`}
    >
      {MOBILE ? (
        <header ref={bar} className="win-bar app-bar">
          <button type="button" onClick={() => onBack?.() || out(iconRect(), onClose)} aria-label="Back" className="app-back">
            ◄ BACK
          </button>
          <span className="truncate">{title}</span>
        </header>
      ) : (
        <header ref={bar} className="win-bar">
          <span className="truncate">■ {title}</span>
          <span className="flex shrink-0 gap-1">
            <button type="button" onClick={() => out(taskRect() ?? iconRect(), onMinimize)} aria-label={`Minimise ${title}`} className="win-btn">
              _
            </button>
            <button type="button" onClick={() => out(iconRect(), onClose)} aria-label={`Close ${title}`} className="win-btn">
              X
            </button>
          </span>
        </header>
      )}
      <div className="win-body">{children}</div>
    </section>
  );
}

export function DocApp({ docId, zoom, children }: { docId: string; zoom: number; children: ReactNode }) {
  return (
    <div className="doc-app" data-doc={docId} style={{ fontSize: `${zoom}em` }}>
      <div className="doc-ruler" aria-hidden="true">
        L····|····1····|····2····|····3····|····4····|····5····|····6····R
      </div>
      <div className="doc-page">{children}</div>
      <div className="doc-status">
        <span>PG 1/1 | LN 1 | COL 1 | INS | {Math.round(zoom * 100)}%</span>
        <span className="truncate">CP437 | CRLF | TAB 8</span>
      </div>
    </div>
  );
}

const SECRET_CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export function FolderApp({
  path,
  count,
  showHidden,
  onStatus,
  onOpenFile,
  backRef,
  children,
}: {
  path: string;
  count: number;
  showHidden: boolean;
  onStatus: (s: string) => void;
  onOpenFile: (path: string, file: FsFile) => void;
  backRef?: RefObject<(() => boolean) | null>;
  children: ReactNode;
}) {
  const [hist, setHist] = useState(() => ({ stack: [toSegments(path)], i: 0 }));
  const [selected, setSelected] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string[] | null>(null);
  const [misses, setMisses] = useState(0);
  const [pw, setPw] = useState("");
  const [view, setView] = useState(prefs.view);
  const [, rerender] = useState(0);
  const code = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const cwd = hist.stack[hist.i];
  const here = toPath(cwd);
  const isStart = here === toPath(toSegments(path));
  const listing = isStart ? null : (resolve(cwd)?.children ?? []).filter((n) => isVisible(n, showHidden)).sort(dirsFirst);

  const go = (segments: string[]) => {
    sfx.tap();
    setSelected(null);
    setHist((h) => ({ stack: [...h.stack.slice(0, h.i + 1), segments], i: h.i + 1 }));
    if (!MOBILE) onStatus(toPath(segments).toUpperCase());
    session.bump("cd");
    session.log(`explorer: CD ${toPath(segments)}`);
  };

  const openDir = (segments: string[], node: FsDir) => {
    if (node.password && !vault.unlocked.has(toPath(segments))) {
      sfx.blip();
      setMisses(0);
      setPrompt(segments);
      onStatus(`${node.name.toUpperCase()} IS PASSWORD PROTECTED.`);
      return;
    }
    go(segments);
  };

  const submit = (value: string) => {
    const node = prompt && resolve(prompt);
    if (!prompt || !node) return;
    if (value.trim().toLowerCase() === node.password) {
      vault.unlocked.add(toPath(prompt));
      session.log(`auth: ${node.name.toUpperCase()} UNLOCKED`);
      setPrompt(null);
      go(prompt);
    } else {
      sfx.deny();
      setMisses((m) => m + 1);
      session.bump("denied");
      session.log(`auth: BAD PASSWORD FOR ${node.name.toUpperCase()}`);
      onStatus("INCORRECT PASSWORD.");
    }
  };

  const trackCode = (e: KeyboardEvent) => {
    if (vault.code) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const i = code.current;
    code.current = k === SECRET_CODE[i] ? i + 1 : k === "ArrowUp" ? (i === 2 ? 2 : 1) : 0;
    if (code.current < SECRET_CODE.length) return;
    vault.code = true;
    sfx.blip();
    session.log("mount: /mnt/classified/AH-0000-X MOUNTED (30 LIVES)");
    onStatus("NEW VOLUME MOUNTED: /MNT/CLASSIFIED/AH-0000-X");
    rerender((n) => n + 1);
  };

  const select = (node: FsNode) => {
    setSelected(node.name);
    onStatus(
      node.kind === "file"
        ? node.status
        : (node.status ?? `${node.name.toUpperCase()} | FILE FOLDER | ${node.children.filter((n) => isVisible(n, showHidden)).length} OBJECT(S)`),
    );
  };

  const icons = () => [...(root.current?.querySelectorAll<HTMLButtonElement>(".folder-items .icon") ?? [])];

  const onKeyDown = (e: KeyboardEvent) => {
    trackCode(e);
    if (prompt || e.target instanceof HTMLInputElement) return;
    if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      return step(e.key === "ArrowLeft" ? -1 : 1);
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (cwd.length > 0) go(cwd.slice(0, -1));
      return;
    }
    const list = icons();
    if (list.length === 0) return;
    const cur = list.indexOf(document.activeElement as HTMLButtonElement);
    const cols = Math.max(1, list.filter((b) => b.offsetTop === list[0].offsetTop).length);
    const moves: Record<string, number> = { ArrowRight: cur + 1, ArrowLeft: cur - 1, ArrowDown: cur + cols, ArrowUp: cur - cols, Home: 0, End: list.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const i = cur < 0 ? 0 : Math.min(list.length - 1, Math.max(0, moves[e.key]));
    list[i].focus();
    if (listing?.[i]) select(listing[i]);
  };

  const hint = prompt ? resolve(prompt)?.hint : undefined;

  if (backRef)
    backRef.current = () => {
      if (prompt) {
        cancelPrompt();
        return true;
      }
      if (cwd.length === 0) return false;
      go(cwd.slice(0, -1));
      return true;
    };

  const cancelPrompt = () => {
    setPrompt(null);
    setPw("");
    root.current?.focus();
  };

  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const active = document.activeElement;
    if (root.current && (active === document.body || root.current.contains(active))) (icons()[0] ?? root.current).focus();
  }, [here]);
  const step = (delta: number) => {
    const i = hist.i + delta;
    if (i < 0 || i >= hist.stack.length) return;
    sfx.tap();
    setSelected(null);
    setHist((h) => ({ ...h, i }));
    if (!MOBILE) onStatus(toPath(hist.stack[i]).toUpperCase());
  };

  return (
    <div ref={root} className="folder-app" tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="folder-bar">
        {!MOBILE && (
          <span className="flex gap-1">
            <button type="button" className="folder-nav" disabled={hist.i === 0} onClick={() => step(-1)} aria-label="Back">◄</button>
            <button type="button" className="folder-nav" disabled={hist.i === hist.stack.length - 1} onClick={() => step(1)} aria-label="Forward">►</button>
            <button type="button" className="folder-nav" disabled={cwd.length === 0} onClick={() => go(cwd.slice(0, -1))} aria-label="Up one level">▲</button>
          </span>
        )}
        <span className="folder-address">{here}</span>
        <button
          type="button"
          className="folder-nav"
          onClick={() => {
            sfx.tap();
            const next = view === "list" ? "icons" : "list";
            prefs.view = next;
            setView(next);
          }}
          aria-label={view === "list" ? "Switch to icon view" : "Switch to list view"}
          title={view === "list" ? "ICONS" : "LIST"}
        >
          {view === "list" ? "▦" : "☰"}
        </button>
      </div>
      <div className="folder-items" data-view={view}>
        {listing === null ? (
          children
        ) : listing.length === 0 ? (
          <p className="p-2 opacity-70">THIS FOLDER IS EMPTY.</p>
        ) : (
          listing.map((node) => (
            <DesktopIcon
              key={node.name}
              glyph={node.kind === "dir" ? "folder" : node.glyph}
              label={node.name.toUpperCase()}
              shortcut={node.kind === "file" && node.shortcut}
              selected={selected === node.name}
              onSelect={() => select(node)}
              onOpen={() => {
                const target = [...cwd, node.name];
                if (node.kind === "dir") return openDir(target, node);
                onOpenFile(toPath(target), node);
              }}
            />
          ))
        )}
      </div>
      <div className="doc-status">
        <span>{listing === null ? count : listing.length} OBJECT(S)</span>
      </div>
      {prompt && (
        <form
          className="folder-prompt"
          autoComplete="off"
          data-bwignore=""
          data-form-type="other"
          onSubmit={(e) => {
            e.preventDefault();
            submit(pw);
            setPw("");
          }}
        >
          <p className="dialog-bar">■ {prompt.at(-1)?.toUpperCase()}</p>
          <label className="block p-3">
            ENTER PASSWORD:
            <SecretInput
              autoFocus
              className="folder-input"
              value={pw}
              onValue={setPw}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.stopPropagation();
                cancelPrompt();
              }}
            />
            {misses > 0 && <span className="mt-2 block opacity-70">INCORRECT PASSWORD.{hint && ` HINT: ${hint}`}</span>}
          </label>
          <span className="flex justify-end gap-2 px-3 pb-3">
            <button type="button" className="task-btn" onClick={cancelPrompt}>
              [ CANCEL ]
            </button>
            <button type="submit" className="task-btn">
              [ OK ]
            </button>
          </span>
        </form>
      )}
    </div>
  );
}
