import { animate, createTimeline } from "animejs";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ICONS, type IconId } from "../data/desktop";
import { PORTFOLIO } from "../data/portfolio";
import { FILE_NO, LINKS } from "../data/profile";
import { useGame } from "../lib/game";
import { disk } from "../lib/disk";
import type { EggId, FsFile } from "../lib/fs";
import { session } from "../lib/session";
import { consumeHolidayNote, eggs, HOLIDAY_NOTE, TERMINAL_EGG } from "../lib/holiday";
import { lockout } from "../lib/lockout";
import { prefs } from "../lib/prefs";
import { DESKTOP_FPS } from "../lib/anim";
import { sfx } from "../lib/sfx";
import { MOBILE } from "../lib/viewport";
import { YEAR } from "../lib/year";
import { DiskFailScreen, LoadingScreen, LoginScreen } from "./BootScreens";
import { CoworkerNote, type NoteKind } from "./CoworkerNote";
import { HomeClock, NavBar, PhoneLock, QuickSettings, Recents, StatusBar, Toast } from "./MobileShell";
import { Menubar, type Menu } from "./Menubar";
import { DesktopIcon, DocApp, FolderApp, HOME, Window, type WinState } from "./Desktop";

const BOOT = [
  `APRDTH-14 TERMINAL  BIOS v1.07  (C) ${YEAR}`,
  "MEMORY TEST ............ 640K OK",
  "LOADING SECURE SHELL ......... OK",
  "AUTHENTICATING AGENT ...... GRANTED",
  `MOUNTING /mnt/classified/${FILE_NO} ...... OK`,
  "STARTING DESKTOP",
];

const READY = "READY.";

let warmRestart = false;
let resumeLogin = false;


type DialogId = "about" | "keys" | "aboutDoc";

function Dialog({ title, locked, onClose, children }: { title: string; locked?: boolean; onClose: () => void; children: ReactNode }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ok.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      if (!locked) onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, locked]);
  return (
    <div className="absolute inset-0 z-[150] grid place-items-center bg-black/40 p-4">
      <div role="alertdialog" aria-label={title} className="dialog">
        <p className="dialog-bar">■ {title}</p>
        <div className="p-4 text-[1.35rem] leading-tight">{children}</div>
        {!locked && (
          <div className="flex justify-end px-4 pb-4">
            <button ref={ok} type="button" onClick={onClose} className="task-btn">
              [ OK ]
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const WIPE_FILES = ["HAL.DLL", "KERNEL32.DLL", "USER32.DLL", "SHELL32.DLL", "CMD.EXE"];

function Wipe({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const id = window.setInterval(() => setPct((p) => Math.min(100, p + 3 + Math.floor(Math.random() * 6))), 140);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (pct < 100) return void sfx.seek();
    const t = window.setTimeout(() => done.current(), 700);
    return () => window.clearTimeout(t);
  }, [pct]);
  return (
    <>
      <p>DELETING C:\SYSTEM32\{WIPE_FILES[Math.min(WIPE_FILES.length - 1, Math.floor(pct / 20))]}</p>
      <p className="mt-3 whitespace-pre">
        [{"#".repeat(Math.floor(pct / 5)).padEnd(20, "·")}] {pct}%
      </p>
      <p className="mt-3 opacity-70">PLEASE DO NOT TURN OFF YOUR TERMINAL.</p>
    </>
  );
}

type WinId = "profile" | "portfolio" | "viewer";
type Viewer = { path: string; name: string; lines: string[] };
type Egg = { title: string; body: ReactNode; locked?: boolean };

const WIN_IDS: WinId[] = ["profile", "portfolio", "viewer"];

const WIN_GEOMETRY: Record<WinId, string> = {
  profile: "max-md:inset-0 md:left-[19%] md:top-[5%] md:w-[min(46rem,60%)] md:h-[86%]",
  portfolio: "max-md:inset-0 md:left-[14%] md:top-[6%] md:w-[min(60rem,72%)] md:h-[80%]",
  viewer: "max-md:inset-0 md:left-[26%] md:top-[10%] md:w-[min(44rem,56%)] md:h-[72%]",
};

const ext = { target: "_blank", rel: "noopener" } as const;

function ProfileDoc() {
  return (
    <article className="doc-text">
      <h1>PROFILE.DOC</h1>
      <table>
        <tbody>
          <tr><th>NAME</th><td>ADITHYA ████</td></tr>
          <tr><th>ROLE</th><td>SOFTWARE ENGINEER</td></tr>
          <tr><th>BASE</th><td>DENPASAR, BALI, INDONESIA</td></tr>
          <tr><th>CURRENT</th><td>FINANCIAL TECHNOLOGY, AUSTRALIA</td></tr>
        </tbody>
      </table>
      <h2>SUMMARY</h2>
      <p>
        Software engineer based in Bali, Indonesia, working for a financial technology company in Australia. Strongest discipline is backend engineering, with experience in frontend development.
        Works mainly in TypeScript/JavaScript, Python and PHP; also fluent in Go, Rust, Java/Kotlin and Swift.
      </p>
      <h2>CAPABILITIES</h2>
      <ul>
        <li>Designs and builds backend services and APIs.</li>
        <li>Builds user interfaces and experiences with a keen eye for detail.</li>
        <li>Creates intuitive, user-friendly applications.</li>
        <li>Strong background in DevOps and infrastructure management: Docker, Kubernetes.</li>
        <li>Field experience across AWS, Cloudflare, GCP and Vercel.</li>
      </ul>
      <h2>OPERATIONS</h2>
      <ul>
        <li>
          <a href="https://wallette.id" {...ext}>WALLETTE</a>: personal finance management app. Open source.
        </li>
        <li>
          <a href="https://github.com/adithyaharun/wyvpn" {...ext}>WYVPN</a>: alternative OpenVPN client built in Rust. Fast and lightweight.
        </li>
      </ul>
      <h2>CHANNELS</h2>
      <p className="flex flex-wrap gap-x-6">
        <a href={LINKS.github} {...ext}>GITHUB</a>
        <a href={LINKS.linkedin} {...ext}>LINKEDIN</a>
        <a href={LINKS.email}>EMAIL</a>
        <a href={LINKS.cv} {...ext}>RESUME / CV</a>
      </p>
    </article>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="shrink-0 tabular-nums">
      America/Los_Santos
      <span className="hidden sm:inline"> | {now.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).toUpperCase()} {now.getFullYear()} {now.toLocaleTimeString("en-GB")}</span>
    </span>
  );
}

function PortfolioIcon({ title, url, status, onStatus }: { title: string; url?: string; status: string; onStatus: (s: string) => void }) {
  const [selected, setSelected] = useState(false);
  return (
    <DesktopIcon
      glyph="app"
      label={title.toUpperCase()}
      shortcut={!!url}
      selected={selected}
      onSelect={() => {
        setSelected(true);
        onStatus(status);
      }}
      onOpen={() => {
        if (!url) return;
        sfx.blip();
        window.open(url, "_blank", "noopener");
      }}
    />
  );
}

export function Terminal() {
  const { setScreenOn, setPhase, booted, setBooted, poweredOn, setPoweredOn, muted, toggleMuted } = useGame();
  const awake = MOBILE && poweredOn;
  const [stage, setStage] = useState<"post" | "fail" | "loading" | "login" | "desk">(() =>
    booted ? "desk" : resumeLogin || awake ? "login" : disk.failsNextBoot() ? "fail" : MOBILE ? "loading" : "post",
  );
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatusText] = useState(READY);
  const [toastId, setToastId] = useState(0);
  const setStatus = useCallback((s: string) => {
    setStatusText(s);
    setToastId((n) => n + 1);
  }, []);
  const [crt, setCrt] = useState(prefs.crt);
  const [large, setLarge] = useState(prefs.large);
  const [dialog, setDialog] = useState<DialogId | null>(null);
  const [selected, setSelected] = useState<IconId | null>(null);
  const [docZoom, setDocZoom] = useState(1);
  const [hidden, setHidden] = useState(prefs.hidden);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [egg, setEgg] = useState<Egg | null>(null);
  const paging = useRef(false);
  const [sheet, setSheet] = useState<"quick" | "recents" | null>(null);
  const explorerBack = useRef<(() => boolean) | null>(null);
  const [wins, setWins] = useState<Record<WinId, WinState>>({
    profile: { open: false, min: false, z: 1 },
    portfolio: { open: false, min: false, z: 1 },
    viewer: { open: false, min: false, z: 1 },
  });
  const top = useRef(1);
  const area = useRef<HTMLDivElement>(null);
  const iconEls = useRef<Partial<Record<IconId, HTMLButtonElement | null>>>({});
  const taskEls = useRef<Partial<Record<WinId, HTMLButtonElement | null>>>({});
  const tube = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const firstBoot = useRef(!booted && !resumeLogin && !awake);
  const [note, setNote] = useState<NoteKind | null>(() => (booted ? eggs.pendingReward() : null));
  const closeNote = () => {
    if (note === "eggs") eggs.rewardPending = false;
    setNote(note === "eggs" ? null : eggs.pendingReward());
  };
  const closeEgg = () => {
    setEgg(null);
    if (!note) setNote(eggs.pendingReward());
  };

  useEffect(() => {
    resumeLogin = false;
  }, []);
  const warm = useRef(warmRestart);
  const recorded = useRef(false);

  useEffect(() => {
    if (!firstBoot.current || recorded.current) return;
    recorded.current = true;
    disk.recordBoot(stage === "fail");
  }, []);

  useLayoutEffect(() => {
    if (!tube.current) return;
    if (firstBoot.current) {
      sfx.boot(warm.current);
      warmRestart = false;
      createTimeline(MOBILE ? { frameRate: DESKTOP_FPS } : undefined)
        .add(tube.current, { scaleX: [0, 1], scaleY: [0.006, 0.006], filter: ["brightness(1.6)", "brightness(1.4)"], duration: 220, ease: "outQuad" })
        .add(tube.current, { scaleY: [0.006, 1], filter: ["brightness(1.4)", "brightness(1)"], duration: 420, ease: "outExpo" });
    } else {
      animate(tube.current, { opacity: [0, 1], duration: 220, ease: "outQuad", ...(MOBILE && { frameRate: DESKTOP_FPS }) });
    }
  }, []);

  const shuttingDown = useRef(false);
  useEffect(() => {
    sfx.humStart(firstBoot.current ? 4 : 0);
    sfx.humLevel(1);
    return () => {
      if (!shuttingDown.current) sfx.humLevel(0.35);
    };
  }, []);

  useEffect(() => {
    if (stage !== "post") return;
    let i = 0;
    const id = window.setInterval(() => {
      if (i < BOOT.length) {
        const line = BOOT[i++];
        setLines((l) => [...l, line]);
        sfx.seek();
      } else {
        window.clearInterval(id);
        window.setTimeout(() => setStage("loading"), 250);
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage !== "desk") return;
    setBooted(true);
  }, [stage, setBooted]);

  const powerOff = useCallback((then: () => void, warm = false) => {
    if (leaving.current || !tube.current) return;
    leaving.current = true;
    shuttingDown.current = true;
    if (warm) {
      sfx.tap();
    } else {
      sfx.crtOff();
      sfx.humStop();
    }
    createTimeline({ onComplete: then, ...(MOBILE && { frameRate: DESKTOP_FPS }) })
      .add(tube.current, { scaleY: 0.006, filter: "brightness(1.4)", duration: 200, ease: "inQuad" })
      .add(tube.current, { scaleX: 0, duration: 200, ease: "inQuad" })
      .add(tube.current, { opacity: 0, duration: 120 });
  }, []);

  const shutDown = useCallback(
    () =>
      powerOff(() => {
        setBooted(false);
        setPoweredOn(false);
        setScreenOn(false);
        setPhase("desk");
      }),
    [powerOff, setBooted, setPoweredOn, setScreenOn, setPhase],
  );

  const restart = useCallback(
    () =>
      powerOff(() => {
        warmRestart = true;
        setBooted(false);
        setPoweredOn(false);
        setScreenOn(false);
        window.setTimeout(() => setScreenOn(true), 900);
      }, true),
    [powerOff, setBooted, setPoweredOn, setScreenOn],
  );

  const leave = useCallback(() => {
    if (stage === "fail") return shutDown();
    if (leaving.current || !tube.current) return;
    leaving.current = true;
    sfx.tap();
    animate(tube.current, {
      opacity: 0,
      duration: 260,
      ease: "inQuad",
      ...(MOBILE && { frameRate: DESKTOP_FPS }),
      onComplete: () => {
        resumeLogin = stage === "login" && lockout.locked();
        setBooted(!resumeLogin);
        setScreenOn(false);
        setPhase("desk");
      },
    });
  }, [stage, shutDown, setScreenOn, setPhase, setBooted]);

  const setWin = useCallback((id: WinId, patch: Partial<WinState>) => {
    setWins((w) => ({ ...w, [id]: { ...w[id], ...patch, z: patch.min ? w[id].z : ++top.current } }));
  }, []);
  const focusWin = useMemo(() => {
    const focus = (id: WinId) => () => setWins((w) => (w[id].z === top.current ? w : { ...w, [id]: { ...w[id], z: ++top.current } }));
    return { profile: focus("profile"), portfolio: focus("portfolio"), viewer: focus("viewer") };
  }, []);

  const openWin = (id: WinId) => {
    if (id === "profile") {
      session.bump("profile");
      session.log("doc: OPENED profile.doc");
    }
    setWin(id, { open: true, min: false });
  };

  const launch = (id: IconId) => {
    if (id === "cv" || id === "github" || id === "linkedin") {
      sfx.blip();
      window.open(LINKS[id], "_blank", "noopener");
    } else if (id === "mail") {
      sfx.blip();
      window.location.href = LINKS.email;
    } else {
      openWin(id);
    }
  };

  const openIcon = (id: IconId) => {
    setSelected(id);
    launch(id);
  };

  const deny = (path: string) => {
    sfx.deny();
    session.bump("denied");
    session.log(`explorer: ACCESS DENIED ${path}`);
    setStatus(`ACCESS DENIED: ${path.toUpperCase()}`);
  };

  const runEgg = (id: EggId, path: string) => {
    if (id === "passwd") {
      deny(path);
      setEgg({
        title: "SECURITY ALERT",
        body: (
          <>
            <p>ACCESS TO /etc/passwd HAS BEEN LOGGED.</p>
            <p>THE ADMINISTRATOR HAS BEEN NOTIFIED.</p>
            <p className="mt-3 opacity-70">HAVE A NICE DAY.</p>
          </>
        ),
      });
    } else if (id === "easter") {
      const fresh = !eggs.found.has(TERMINAL_EGG);
      eggs.find(TERMINAL_EGG);
      const n = eggs.found.size;
      session.log(`egg: ${fresh ? "EGG COLLECTED" : "EGG ALREADY COLLECTED"}`);
      setEgg({
        title: "EGG.EXE",
        body: fresh ? (
          <>
            <p>CONGRATULATIONS, AGENT. YOU FOUND EGG {n} OF {eggs.total}.</p>
            <p>{n === eggs.total ? "THAT'S ALL OF THEM. AGENT BS OWES YOU LUNCH." : `${eggs.total - n} MORE ARE HIDDEN ON YOUR DESK.`}</p>
            <p className="mt-3 opacity-70">THIS ONE WAS HIDING IN PROGRAM FILES. BS KNOWS WHERE YOU LOOK.</p>
          </>
        ) : (
          <>
            <p>YOU ALREADY FOUND THIS ONE.</p>
            <p className="mt-3 opacity-70">GREEDY. — BS</p>
          </>
        ),
      });
    } else if (id === "devnull") {
      const n = session.bump("devnull");
      sfx.tap();
      setStatus(n === 1 ? "NOTHING TO SEE HERE." : n === 2 ? "STOP LOOKING." : "/DEV/NULL IS IGNORING YOU NOW.");
    } else if (id === "doc") {
      setViewer({ path: "UNTITLED", name: "UNTITLED", lines: ["NO DOCUMENT OPEN.", "", "OPEN A FILE FROM EXPLORER.EXE TO READ IT HERE."] });
      session.log("doc: STARTED WITHOUT A DOCUMENT");
      setWin("viewer", { open: true, min: false });
    } else if (id === "explorer") {
      sfx.blip();
      setStatus("EXPLORER.EXE IS ALREADY RUNNING. YOU ARE LOOKING AT IT.");
    } else if (id === "iexplore") {
      sfx.deny();
      session.log("iexplore: CRASHED");
      setEgg({
        title: "IEXPLORE.EXE",
        body: (
          <>
            <p>IEXPLORE.EXE HAS ENCOUNTERED A PROBLEM AND NEEDS TO CLOSE.</p>
            <p>WE ARE SORRY FOR THE INCONVENIENCE.</p>
            <p className="mt-3 opacity-70">TIP: TRY A DIFFERENT BROWSER. THERE IS NO DIFFERENT BROWSER.</p>
          </>
        ),
      });
    } else if (id === "pagefile") {
      if (paging.current) return;
      paging.current = true;
      setStatus("PAGING PAGEFILE.SYS TO DISK ...");
      const seeks = 14;
      for (let i = 0; i < seeks; i++) window.setTimeout(() => sfx.seek(), i * 160);
      window.setTimeout(() => {
        paging.current = false;
        sfx.deny();
        setStatus(READY);
        setEgg({
          title: "PAGEFILE.SYS",
          body: (
            <>
              <p>OUT OF MEMORY.</p>
              <p className="mt-3">I'M SORRY, A113. I'M AFRAID I CAN'T DO THAT.</p>
            </>
          ),
        });
      }, seeks * 160 + 300);
    } else if (id === "deleteme") {
      session.log("cmd: DELETE_ME.BAT EXECUTED. GOOD LUCK.");
      setEgg({
        title: "DELETE_ME.BAT",
        locked: true,
        body: (
          <Wipe
            onDone={() => {
              setEgg(null);
              setStage("fail");
            }}
          />
        ),
      });
    }
  };

  const openFile = (path: string, file: FsFile) => {
    const a = file.action;
    if (!a) return deny(path);
    if (a.type === "icon") return launch(a.id);
    if (a.type === "egg") return runEgg(a.id, path);
    if (a.type === "link") {
      sfx.blip();
      window.open(a.url, "_blank", "noopener");
      return;
    }
    setViewer({ path, name: file.name, lines: typeof a.body === "function" ? a.body() : a.body });
    session.log(`doc: OPENED ${path}`);
    setWin("viewer", { open: true, min: false });
  };

  const topWin = (): WinId | null => {
    const open = (Object.keys(wins) as WinId[]).filter((id) => wins[id].open && !wins[id].min);
    return open.sort((a, b) => wins[b].z - wins[a].z)[0] ?? null;
  };

  const onTask = (id: WinId) => {
    sfx.tap();
    if (wins[id].min) setWin(id, { min: false });
    else if (topWin() === id) setWin(id, { min: true });
    else focusWin[id]();
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(LINKS.emailAddress);
      setStatus(`COPIED ${LINKS.emailAddress}`);
    } catch {
      setStatus("CLIPBOARD UNAVAILABLE.");
    }
  };

  const toggleCrt = () => {
    prefs.crt = !crt;
    setCrt(prefs.crt);
  };
  const toggleLarge = () => {
    prefs.large = !large;
    setLarge(prefs.large);
  };
  const toggleHidden = () => {
    prefs.hidden = !hidden;
    setHidden(prefs.hidden);
  };

  const openWins = () => WIN_IDS.filter((id) => wins[id].open).sort((a, b) => wins[b].z - wins[a].z);

  const navBack = () => {
    const id = topWin();
    if (!sheet && !egg && !dialog && !note && !id) return leave();
    sfx.tap();
    if (note) return closeNote();
    if (sheet) return setSheet(null);
    if (egg) return egg.locked ? undefined : closeEgg();
    if (dialog) return setDialog(null);
    if (id === "portfolio" && explorerBack.current?.()) return;
    if (id) setWin(id, { open: false, min: false });
  };

  const navHome = () => {
    sfx.tap();
    setSheet(null);
    openWins().forEach((id) => setWin(id, { min: true }));
  };

  const front = topWin();
  const docWin = front === "profile" || front === "viewer" ? front : null;
  const docActive = docWin !== null;
  const docText = () => area.current?.querySelector<HTMLElement>(`[data-doc="${docWin}"] .doc-text`) ?? null;
  const winTitle: Record<WinId, string> = {
    profile: `DOC.EXE - ${HOME}/profile.doc (READ ONLY)`,
    portfolio: "EXPLORER.EXE",
    viewer: `DOC.EXE - ${viewer?.path ?? ""} (READ ONLY)`,
  };
  const winTask: Record<WinId, string> = { profile: "PROFILE.DOC", portfolio: "EXPLORER.EXE", viewer: viewer?.name.toUpperCase() ?? "" };
  const selectAllDoc = () => {
    const el = docText();
    if (el) window.getSelection()?.selectAllChildren(el);
  };
  const copyDoc = async () => {
    const text = window.getSelection()?.toString() || docText()?.innerText || "";
    try {
      await navigator.clipboard.writeText(text);
      setStatus("COPIED TO CLIPBOARD.");
    } catch {
      setStatus("CLIPBOARD UNAVAILABLE.");
    }
  };
  const zoomDoc = (d: number) => setDocZoom((z) => Math.min(1.6, Math.max(0.8, Math.round((z + d) * 10) / 10)));

  const docMenus: Menu[] = [
    {
      id: "file",
      label: "File",
      items: [
        { label: "New", shortcut: "Ctrl+N", disabled: true },
        { label: "Open…", shortcut: "Ctrl+O", disabled: true },
        { label: "Save", shortcut: "Ctrl+S", disabled: true },
        "separator",
        { label: "Print…", shortcut: "Ctrl+P", disabled: true },
        "separator",
        { label: "Minimise", action: () => docWin && setWin(docWin, { min: true }) },
        { label: "Close Document", action: () => docWin && setWin(docWin, { open: false, min: false }) },
      ],
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { label: "Undo", shortcut: "Ctrl+Z", disabled: true },
        "separator",
        { label: "Cut", shortcut: "Ctrl+X", disabled: true },
        { label: "Copy", shortcut: "Ctrl+C", action: () => void copyDoc() },
        { label: "Paste", shortcut: "Ctrl+V", disabled: true },
        "separator",
        { label: "Select All", shortcut: "Ctrl+A", action: selectAllDoc },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        { label: "Zoom In", shortcut: "+", disabled: docZoom >= 1.6, action: () => zoomDoc(0.1) },
        { label: "Zoom Out", shortcut: "-", disabled: docZoom <= 0.8, action: () => zoomDoc(-0.1) },
        { label: "Actual Size", checked: docZoom === 1, action: () => setDocZoom(1) },
        "separator",
        { label: "CRT Effects", checked: crt, action: toggleCrt },
      ],
    },
    {
      id: "insert",
      label: "Insert",
      items: [
        { label: "Page Break", disabled: true },
        { label: "Date & Time", disabled: true },
        { label: "Redaction Bar", disabled: true },
      ],
    },
    {
      id: "format",
      label: "Format",
      items: [
        { label: "Bold", shortcut: "Ctrl+B", disabled: true },
        { label: "Underline", shortcut: "Ctrl+U", disabled: true },
        { label: "Font…", disabled: true },
      ],
    },
    {
      id: "tools",
      label: "Tools",
      items: [
        { label: "Spelling…", shortcut: "F7", disabled: true },
        { label: "Word Count", action: () => setStatus(`WORD COUNT: ${(docText()?.innerText.trim().split(/\s+/).length ?? 0)}`) },
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [{ label: "About DOC.EXE…", action: () => setDialog("aboutDoc") }],
    },
  ];

  const systemMenu: Menu = {
    id: "system",
    label: "APRDTH",
    items: [
      { label: "About APRDTH-14…", action: () => setDialog("about") },
      "separator",
      ...(MOBILE ? [] : [{ label: "Back to Desk", shortcut: "Esc", action: leave }, "separator" as const]),
      { label: "Restart", action: restart },
      { label: "Shut Down", action: shutDown },
    ],
  };

  const menus: Menu[] = [
    {
      id: "file",
      label: "File",
      items: [
        { label: "Open", shortcut: "Enter", disabled: !selected, action: () => selected && openIcon(selected) },
        {
          label: "Close Window",
          disabled: !topWin(),
          action: () => {
            const id = topWin();
            if (id) setWin(id, { open: false, min: false });
          },
        },
      ],
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { label: "Undo", shortcut: "Ctrl+Z", disabled: true },
        "separator",
        { label: "Cut", shortcut: "Ctrl+X", disabled: true },
        { label: "Copy", shortcut: "Ctrl+C", disabled: true },
        { label: "Paste", shortcut: "Ctrl+V", disabled: true },
        "separator",
        { label: "Copy Email Address", action: () => void copyEmail() },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        { label: "CRT Effects", checked: crt, action: toggleCrt },
        { label: "Large Icons", checked: large, action: toggleLarge },
        { label: "Show Hidden Files", checked: hidden, action: toggleHidden },
      ],
    },
    {
      id: "window",
      label: "Window",
      items: [
        { label: "Profile.doc", checked: wins.profile.open, action: () => openWin("profile") },
        { label: "Portfolio", checked: wins.portfolio.open, action: () => openWin("portfolio") },
        "separator",
        {
          label: "Minimise All",
          disabled: !topWin(),
          action: () => (Object.keys(wins) as WinId[]).forEach((id) => wins[id].open && setWin(id, { min: true })),
        },
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [
        { label: "Keyboard Shortcuts", action: () => setDialog("keys") },
      ],
    },
  ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave]);

  return (
    <div className="fixed inset-0 z-40 bg-black" role="dialog" aria-modal="true" aria-label="Terminal desktop">
      <div ref={tube} className={`tube ${crt ? "" : "crt-off"}`}>
        <div className="display">
          {stage === "fail" ? (
            <DiskFailScreen onReboot={restart} onBack={shutDown} />
          ) : stage === "loading" ? (
            <LoadingScreen
              onDone={() => {
                setPoweredOn(true);
                setStage("login");
              }}
            />
          ) : stage === "login" && MOBILE ? (
            <PhoneLock
              preview={eggs.pendingReward() ?? HOLIDAY_NOTE ?? "lunch"}
              onDone={(openNote) => {
                setNote(eggs.pendingReward() ?? (openNote ? (HOLIDAY_NOTE ?? "lunch") : null));
                setStage("desk");
              }}
            />
          ) : stage === "login" ? (
            <LoginScreen
              onDone={() => {
                setNote(lockout.consumeReset() ? "reset" : (consumeHolidayNote() ?? eggs.pendingReward()));
                setStage("desk");
              }}
            />
          ) : stage === "post" ? (
            <pre className="whitespace-pre-wrap p-6 text-lg leading-snug sm:p-10 sm:text-2xl" aria-live="polite">
              {lines.join("\n")}
              <span className="blink">█</span>
            </pre>
          ) : (
            <div ref={desk} className={`desktop ${large ? "large-icons" : ""} ${MOBILE ? "mobile" : ""}`}>
              {MOBILE ? (
                <StatusBar onOpen={() => (sfx.tap(), setSheet((s) => (s === "quick" ? null : "quick")))} />
              ) : (
                <Menubar
                  app={docActive ? "DOC.EXE" : "APRDTH"}
                  system={systemMenu}
                  menus={docActive ? docMenus : menus}
                  right={
                    <>
                      <span className="hidden gap-1 sm:flex">
                        {(Object.keys(wins) as WinId[])
                          .filter((id) => wins[id].open)
                          .map((id) => (
                            <button
                              key={id}
                              ref={(el) => void (taskEls.current[id] = el)}
                              type="button"
                              className="task-tab"
                              data-min={wins[id].min}
                              onClick={() => onTask(id)}
                            >
                              ▪ {winTask[id]}
                            </button>
                          ))}
                      </span>
                      {!MOBILE && (
                        <button type="button" onClick={leave} className="menu-title">
                          &lt; DESK
                        </button>
                      )}
                      <Clock />
                    </>
                  }
                />
              )}
              <div ref={area} className="desk-area" onClick={() => (setSelected(null), setStatus(READY))}>
                {MOBILE && <HomeClock />}
                <nav className="desk-icons" aria-label="Desktop">
                  {ICONS.map((icon) => (
                    <DesktopIcon
                      key={icon.id}
                      glyph={icon.glyph}
                      label={icon.label}
                      shortcut={icon.shortcut}
                      selected={selected === icon.id}
                      iconRef={(el) => void (iconEls.current[icon.id] = el)}
                      onSelect={() => {
                        setSelected(icon.id);
                        setStatus(icon.status);
                      }}
                      onOpen={() => openIcon(icon.id)}
                    />
                  ))}
                </nav>

                {WIN_IDS.map((id) => (
                  <Window
                    key={id}
                    title={winTitle[id]}
                    state={wins[id]}
                    area={area}
                    geometry={WIN_GEOMETRY[id]}
                    iconRect={() => (id === "viewer" ? null : (iconEls.current[id]?.getBoundingClientRect() ?? null))}
                    taskRect={() => taskEls.current[id]?.getBoundingClientRect() ?? null}
                    onFocus={focusWin[id]}
                    onMinimize={() => setWin(id, { min: true })}
                    onClose={() => setWin(id, { open: false, min: false })}
                    onBack={id === "portfolio" ? () => explorerBack.current?.() ?? false : undefined}
                  >
                    {id === "profile" ? (
                      <DocApp docId="profile" zoom={docZoom}>
                        <ProfileDoc />
                      </DocApp>
                    ) : id === "viewer" ? (
                      <DocApp docId="viewer" zoom={docZoom}>
                        <article className="doc-text">
                          <h1>{viewer?.name.toUpperCase()}</h1>
                          <pre className="whitespace-pre-wrap font-[inherit]">{viewer?.lines.join("\n")}</pre>
                        </article>
                      </DocApp>
                    ) : (
                      <FolderApp
                        key={String(wins.portfolio.open)}
                        path={`${HOME}/portfolio`}
                        count={PORTFOLIO.length}
                        showHidden={hidden}
                        onStatus={setStatus}
                        onOpenFile={openFile}
                        backRef={explorerBack}
                      >
                        {PORTFOLIO.length === 0 ? (
                          <div className="w-full p-2 leading-tight">
                            <p>NO RECORDS ON FILE.</p>
                            <p className="mt-2 opacity-70">
                              THE RECORDS & ADMINISTRATION DEPARTMENT WAS UNABLE TO SUPPLY THE REQUESTED DOCUMENTS BY THE TARGET DATE.
                              A REQUEST HAS BEEN RE-SUBMITTED. PLEASE CHECK BACK LATER.
                            </p>
                            <p className="mt-2 opacity-50">REF: {FILE_NO}/PORTFOLIO | STATUS: PENDING</p>
                          </div>
                        ) : (
                          PORTFOLIO.map((p) => (
                            <PortfolioIcon key={p.title} title={p.title} url={p.url} status={[p.title.toUpperCase(), p.year, p.description].filter(Boolean).join(" | ")} onStatus={setStatus} />
                          ))
                        )}
                      </FolderApp>
                    )}
                  </Window>
                ))}
              </div>

              {MOBILE ? (
                status !== READY && <Toast key={toastId} text={status} />
              ) : (
                <p className="statusline" aria-live="polite">
                  {status}
                </p>
              )}

              {MOBILE && (
                <>
                  {sheet === "quick" && (
                    <QuickSettings
                      toggles={[
                        { label: muted ? "MUTED" : "SOUND", icon: muted ? "muted" : "sound", on: !muted, toggle: toggleMuted },
                        { label: "CRT FX", icon: "crt", on: crt, toggle: toggleCrt },
                        { label: "BIG ICONS", icon: "large", on: large, toggle: toggleLarge },
                      ]}
                      onAbout={() => (setSheet(null), setDialog("about"))}
                      onRestart={restart}
                      onPowerOff={shutDown}
                      onClose={() => setSheet(null)}
                    />
                  )}
                  {sheet === "recents" && (
                    <Recents
                      apps={openWins().map((id) => ({ id, label: winTask[id] }))}
                      onPick={(id) => {
                        setSheet(null);
                        setWin(id as WinId, { open: true, min: false });
                      }}
                      onClearAll={() => {
                        setSheet(null);
                        openWins().forEach((id) => setWin(id, { open: false, min: false }));
                      }}
                    />
                  )}
                  <NavBar onBack={navBack} onHome={navHome} onRecents={() => (sfx.tap(), setSheet((s) => (s === "recents" ? null : "recents")))} />
                </>
              )}

              {note && <CoworkerNote key={note} kind={note} onClose={closeNote} />}

              {egg && (
                <Dialog title={egg.title} locked={egg.locked} onClose={closeEgg}>
                  {egg.body}
                </Dialog>
              )}
              {dialog === "about" && (
                <Dialog title="ABOUT APRDTH-14" onClose={() => setDialog(null)}>
                  <p>APRDTH-14 {MOBILE ? "SECURE MOBILE TERMINAL" : "SECURE TERMINAL"}</p>
                  <p>BIOS v1.07 | 640K OK</p>
                  <p className="mt-3">REGISTERED TO: AGENT A113 ████</p>
                  <p>FIELD OFFICE: GROVE STREET, LOS SANTOS, SAN ANDREAS</p>
                  <p className="mt-3 opacity-70">(C) {YEAR} LOS SANTOS INTELLIGENCE BUREAU</p>
                </Dialog>
              )}
              {dialog === "aboutDoc" && (
                <Dialog title="ABOUT DOC.EXE" onClose={() => setDialog(null)}>
                  <p>DOC.EXE WORD PROCESSOR v2.1</p>
                  <p>FOR APRDTH SECURE DESKTOP</p>
                  <p className="mt-3 opacity-70">(C) {YEAR} LOS SANTOS INTELLIGENCE BUREAU</p>
                </Dialog>
              )}
              {dialog === "keys" && (
                <Dialog title="KEYBOARD SHORTCUTS" onClose={() => setDialog(null)}>
                  <p>ESC ........ BACK TO DESK</p>
                  <p>CLICK ...... SELECT ICON</p>
                  <p>DBL-CLICK .. OPEN ICON</p>
                  <p>TAB/ENTER .. FOCUS / OPEN ICON</p>
                  <p>ARROWS ..... NAVIGATE MENUS / FILES</p>
                  <p>BACKSPACE .. UP ONE FOLDER</p>
                  <p>ALT+ARROWS . BACK / FORWARD</p>
                </Dialog>
              )}
            </div>
          )}
        </div>
        <div className="scanlines" aria-hidden="true" />
        <div className="refresh" aria-hidden="true" />
        <div className="glass" aria-hidden="true" />
      </div>
    </div>
  );
}
