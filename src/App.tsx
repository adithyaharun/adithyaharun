import { animate, createTimeline, stagger } from "animejs";
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FILE_NO } from "./data/profile";
import { GameProvider, useGame } from "./lib/game";
import { cackle, drum, eggs, fireworks, glow, HOLIDAY, honk, jingle, stir } from "./lib/holiday";
import { sfx } from "./lib/sfx";
import { MOBILE } from "./lib/viewport";
import { Dossier } from "./ui/Dossier";
import { Terminal } from "./ui/Terminal";

const Scene = lazy(() => import("./scene/Scene").then((m) => ({ default: m.Scene })));

const FONTS = ["22px 'Special Elite'", "16px 'Courier Prime'", "34px VT323", "40px Caveat"];

function useAssets() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let alive = true;
    const image = new Image();
    image.src = "/portrait.webp";
    Promise.all([image.decode(), ...FONTS.map((f) => document.fonts.load(f))])
      .catch(() => undefined)
      .then(() => alive && setImg(image));
    return () => {
      alive = false;
    };
  }, []);
  return img;
}

function Loader({ ready }: { ready: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (ready && root.current) animate(root.current, { opacity: 0, duration: 400, ease: "outQuad", onComplete: () => setGone(true) });
  }, [ready]);

  if (gone) return null;
  return (
    <div ref={root} role="status" className="fixed inset-0 z-50 grid place-items-center bg-[#050403] font-courier text-xs tracking-[0.3em] text-paper/60 sm:text-sm">
      <p>
        LOADING<span className="blink">…</span>
      </p>
    </div>
  );
}

function TitleCard() {
  const { phase, setPhase } = useGame();
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!root.current) return;
    animate(root.current.querySelectorAll("[data-line]"), {
      opacity: [0, 1],
      x: [-8, 0],
      delay: stagger(450, { start: 300 }),
      duration: 500,
      ease: "outQuad",
    });
  }, []);

  const start = () => {
    if (phase !== "title" || !root.current) return;
    sfx.switch();
    setPhase("intro");
    animate(root.current, { opacity: 0, duration: 400, ease: "inQuad", onComplete: () => setGone(true) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && start();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (gone) return null;

  return (
    <div ref={root} className="fixed inset-0 z-20 grid place-items-center bg-black/55 px-6 text-center font-elite text-paper/90">
      <div className="max-w-xl">
        <p data-line className="text-xs tracking-[0.4em] text-paper/50 sm:text-sm">CASE FILE {FILE_NO}</p>
        <h1 data-line className="mt-4 text-3xl tracking-wider sm:text-5xl">ADITHYA</h1>
        <p data-line className="mt-2 font-courier text-sm tracking-widest text-paper/70 sm:text-base">SOFTWARE ENGINEER | DENPASAR, BALI | 23:47 WITA</p>
        <div data-line className="mt-12 h-6">
          <button type="button" onClick={start} className="title-start font-courier text-sm tracking-[0.3em] sm:text-base">
            [ OPEN THE CASE FILE ]
          </button>
        </div>
      </div>
    </div>
  );
}

const HOLIDAY_ACTIONS: Record<NonNullable<typeof HOLIDAY>, [string, () => void][]> = {
  christmas: [["Jingle the tree", jingle.fire]],
  newyear: [["Blow the trumpet", honk.fire]],
  lunar: [["Light the candle", fireworks.fire]],
  halloween: [
    ["Poke the pumpkin", cackle.fire],
    ["Stir the cauldron", stir.fire],
  ],
  ramadan: [
    ["Beat the bedug", drum.fire],
    ["Light the lantern", glow.fire],
  ],
  easter: [],
};

function EggTally() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer = 0;
    const off = eggs.on(() => {
      const n = eggs.found.size;
      setText(n === eggs.total ? `ALL ${n} EGGS FOUND. AGENT BS LEFT A MESSAGE ON YOUR ${MOBILE ? "TABLET" : "TERMINAL"}.` : `EGG ${n} OF ${eggs.total} FOUND. AGENT BS HID ${eggs.total - n} MORE.`);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setText(""), 3200);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <p role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-6 z-10 text-center font-courier text-[11px] tracking-[0.3em] text-paper/80 sm:text-xs">
      {text}
    </p>
  );
}

function Hud() {
  const { phase, muted, toggleMuted, setPhase, toggleLamp, lampOn } = useGame();
  const hint = useRef<HTMLParagraphElement>(null);
  const shown = phase === "desk";

  useEffect(() => {
    if (!hint.current) return;
    if (shown) createTimeline().add(hint.current, { opacity: [0, 1], y: [10, 0], duration: 600, delay: 400, ease: "outQuad" });
    else hint.current.style.opacity = "0";
  }, [shown]);

  return (
    <>
      <p ref={hint} className="pointer-events-none fixed inset-x-0 bottom-5 z-10 px-4 text-center font-courier text-[11px] tracking-[0.3em] text-paper/45 opacity-0 sm:text-xs">
        INSPECT | THE REPORT | THE {MOBILE ? "TABLET" : "TERMINAL"} | THE LAMP | THE SPEAKER
      </p>
      {shown && (
        <nav aria-label="Desk objects" className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:left-4 focus-within:top-4 focus-within:z-10 focus-within:flex focus-within:gap-6">
          <button type="button" className="hud-btn" onClick={() => (sfx.paperOpen(), setPhase("dossier"))}>Read the report</button>
          <button type="button" className="hud-btn" onClick={() => (sfx.tap(), setPhase("screen"))}>Use the {MOBILE ? "tablet" : "terminal"}</button>
          <button type="button" className="hud-btn" onClick={toggleLamp}>Lamp {lampOn ? "off" : "on"}</button>
          <button type="button" className="hud-btn" onClick={toggleMuted} aria-pressed={!muted}>Sound {muted ? "on" : "off"}</button>
          {HOLIDAY &&
            HOLIDAY_ACTIONS[HOLIDAY].map(([label, fire]) => (
              <button key={label} type="button" className="hud-btn" onClick={fire}>
                {label}
              </button>
            ))}
        </nav>
      )}
    </>
  );
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function NoScene() {
  const { phase, setPhase, setScreenOn } = useGame();
  if (phase !== "desk") return null;
  return (
    <div className="fixed inset-0 z-10 grid place-items-center">
      <nav aria-label="Case file" className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="hud-btn" onClick={() => (sfx.paperOpen(), setPhase("dossier"))}>Read the report</button>
        <button type="button" className="hud-btn" onClick={() => (sfx.tap(), setPhase("screen"), setScreenOn(true))}>Use the {MOBILE ? "tablet" : "terminal"}</button>
      </nav>
    </div>
  );
}

function DeskGame() {
  const img = useAssets();
  const { setPhase, screenOn } = useGame();
  const [sceneReady, setSceneReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => {
    setFailed(true);
    setPhase("desk");
  }, [setPhase]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#050403]">
      {img && (
        <SceneBoundary onError={onFail}>
          <Suspense fallback={null}>
            <Scene img={img} onReady={() => setSceneReady(true)} />
          </Suspense>
        </SceneBoundary>
      )}
      {failed ? <NoScene /> : sceneReady && <TitleCard />}
      {!failed && <Hud />}
      {HOLIDAY === "easter" && !failed && <EggTally />}
      <Dossier warm={!sceneReady && !failed} />
      <Loader ready={sceneReady || failed} />
      {screenOn && <Terminal />}
    </main>
  );
}

export default function App() {
  return (
    <GameProvider>
      <DeskGame />
    </GameProvider>
  );
}
