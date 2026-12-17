import { animate } from "animejs";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { lockout } from "../lib/lockout";
import { DESKTOP_FPS } from "../lib/anim";
import { sfx } from "../lib/sfx";
import { MOBILE } from "../lib/viewport";
import { YEAR } from "../lib/year";
import { SecretInput } from "./SecretInput";

function useScript(run: (wait: (ms: number) => Promise<void>, alive: () => boolean) => Promise<void>) {
  const ref = useRef(run);
  useEffect(() => {
    let alive = true;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)));
    void ref.current(wait, () => alive);
    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);
}

export function LoadingScreen({ onDone }: { onDone: () => void }) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!track.current) return;
    const a = animate(track.current.querySelectorAll(".xp-block"), {
      x: ["-4.5rem", "15rem"],
      duration: 1100,
      frameRate: DESKTOP_FPS,
      loop: true,
      ease: "linear",
    });
    return () => void a.pause();
  }, []);

  useScript(async (wait, alive) => {
    const end = performance.now() + 1700;
    while (performance.now() < end) {
      await wait(350 + Math.random() * 400);
      if (!alive()) return;
      sfx.seek();
    }
    if (alive()) onDone();
  });

  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 p-6 text-center">
      <div>
        <p className="text-6xl tracking-[0.25em] sm:text-8xl">APRDTH</p>
        <p className={`mt-1 text-xl opacity-80 sm:text-2xl ${MOBILE ? "tracking-[0.2em]" : "tracking-[0.5em]"}`}>{MOBILE ? "SECURE MOBILE TERMINAL" : "SECURE DESKTOP"}</p>
      </div>
      <div ref={track} className="xp-track" role="progressbar" aria-label="Loading">
        <span className="xp-block" />
        <span className="xp-block" />
        <span className="xp-block" />
      </div>
      <p className="absolute bottom-8 inset-x-0 text-lg opacity-60">(C) {YEAR} LOS SANTOS INTELLIGENCE BUREAU</p>
    </div>
  );
}

const SPINNER = "|/-\\";

export function DiskFailScreen({ onReboot, onBack }: { onReboot: () => void; onBack: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const [waiting, setWaiting] = useState(false);

  useScript(async (wait, alive) => {
    const put = (line: string) => setLines((l) => [...l, line]);
    const swap = (line: string) => setLines((l) => [...l.slice(0, -1), line]);
    const say = async (line: string, ms: number) => {
      await wait(ms);
      if (!alive()) return false;
      put(line);
      return true;
    };

    if (!(await say(`APRDTH-14 TERMINAL  BIOS v1.07  (C) ${YEAR}`, 120))) return;
    sfx.seek();
    if (!(await say("MEMORY TEST ............ 640K OK", 160))) return;
    if (!(await say("DETECTING PRIMARY MASTER ...", 300))) return;
    await wait(3000);
    if (!alive()) return;
    swap("DETECTING PRIMARY MASTER ... NONE");
    sfx.deny();
    if (!(await say("", 300))) return;
    if (!(await say("PRIMARY MASTER HARD DISK FAIL", 0))) return;
    if (!(await say("S.M.A.R.T. STATUS BAD, BACKUP AND REPLACE", 350))) return;
    if (!(await say("DISK BOOT FAILURE. TRYING NETWORK BOOT ...", 600))) return;
    if (!(await say("", 0))) return;
    if (!(await say("Future Gadget Lab(R) Boot Agent FG-204 v1.048596", 900))) return;
    if (!(await say(`Copyright (C) 1984-${YEAR}, Future Gadget Laboratory, Akihabara`, 0))) return;
    if (!(await say("", 0))) return;
    if (!(await say("CLIENT MAC ADDR: 00 1A 4B 3C 2D 9E  GUID: 01048596-1130-2050-0571-024A0000F6A1", 500))) return;
    if (!(await say("DHCP.", 300))) return;
    for (let i = 0; i < 28; i++) {
      await wait(140);
      if (!alive()) return;
      swap(`DHCP.${".".repeat(Math.floor(i / 4))}${SPINNER[i % 4]}`);
    }
    swap(`DHCP.${".".repeat(7)}`);
    if (!(await say("FGL-E51: No DHCP or proxyDHCP offers were received.", 200))) return;
    if (!(await say("", 0))) return;
    if (!(await say("FGL-M0F: Exiting Future Gadget Lab Boot Agent. El Psy Kongroo.", 700))) return;
    if (!(await say("", 0))) return;
    if (!(await say("Reboot and Select proper Boot device", 900))) return;
    if (!(await say("or Insert Boot Media in selected Boot device and press a key", 0))) return;
    sfx.deny();
    setWaiting(true);
  });

  const reboot = useRef(onReboot);
  reboot.current = onReboot;
  useEffect(() => {
    if (!waiting) return;
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key === "Escape") return;
      reboot.current();
    };
    window.addEventListener("keydown", go);
    window.addEventListener("pointerdown", go);
    return () => {
      window.removeEventListener("keydown", go);
      window.removeEventListener("pointerdown", go);
    };
  }, [waiting]);

  return (
    <pre className={`whitespace-pre-wrap leading-snug ${MOBILE ? "p-4 text-sm" : "p-6 text-lg sm:p-10 sm:text-2xl"}`} aria-live="polite">
      {lines.join("\n")}
      {waiting ? <span className="blink">_</span> : <span className="blink">█</span>}
      {waiting && (
        <>
          {"\n\n"}
          <span className="flex flex-wrap gap-x-8">
            <button type="button" className="fail-option" onClick={onReboot}>
              {MOBILE ? "[TAP] REBOOT" : "[ANY KEY] REBOOT"}
            </button>
            <button type="button" className="fail-option" onPointerDown={(e) => e.stopPropagation()} onClick={onBack}>
              {MOBILE ? "POWER OFF" : "[ESC] RETURN TO DESK"}
            </button>
          </span>
        </>
      )}
    </pre>
  );
}

const USER = "a113";
const PASSWORD = "hesoyam";

export function LoginScreen({ onDone }: { onDone: () => void }) {
  const [locked, setLocked] = useState(lockout.locked);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [focus, setFocus] = useState<"user" | "pass" | null>(locked ? null : "user");
  const [pressed, setPressed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const failures = useRef(0);
  const run = useRef(0);
  const timers = useRef<number[]>([]);
  const userInput = useRef<HTMLInputElement>(null);
  const passInput = useRef<HTMLInputElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  const wait = (ms: number) => new Promise<void>((resolve) => timers.current.push(window.setTimeout(resolve, ms)));

  const verify = async (u: string, p: string, manual: boolean) => {
    const gen = ++run.current;
    const alive = () => run.current === gen;
    setBusy(true);
    setFocus(null);
    setPressed(true);
    sfx.key();
    await wait(120);
    if (!alive()) return;
    setPressed(false);
    setMessage("VERIFYING CREDENTIALS…");
    sfx.seek();
    await wait(450);
    if (!alive()) return;
    if (u.trim().toLowerCase() === USER && p === PASSWORD) {
      if (manual) lockout.unlock();
      sfx.seek();
      setMessage("ACCESS GRANTED. WELCOME, AGENT.");
      await wait(450);
      if (alive()) done.current();
      return;
    }
    failures.current++;
    sfx.deny();
    setMessage(failures.current >= 3 ? "ACCESS DENIED. CONTACT IT DEPARTMENT." : "ACCESS DENIED. INVALID CREDENTIALS.");
    setPass("");
    setBusy(false);
  };

  const autofill = async () => {
    const gen = ++run.current;
    const alive = () => run.current === gen;
    await wait(250);
    for (const ch of USER) {
      if (!alive()) return;
      setUser((u) => u + ch);
      sfx.key();
      await wait(45 + Math.random() * 45);
    }
    await wait(120);
    if (!alive()) return;
    sfx.key();
    setFocus("pass");
    await wait(120);
    for (const ch of PASSWORD) {
      if (!alive()) return;
      setPass((p) => p + ch);
      sfx.key();
      await wait(40 + Math.random() * 40);
    }
    await wait(150);
    if (alive()) void verify(USER, PASSWORD, false);
  };

  const lockOut = () => {
    if (busy || locked) return;
    run.current++;
    lockout.lock();
    setLocked(true);
    setPass("");
    sfx.deny();
    setMessage("ERROR: COMPLETE ALL FIELDS FIRST.");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!locked) return lockOut();
    if (busy) return;
    if (!user.trim() || !pass) {
      sfx.deny();
      setMessage("ERROR: COMPLETE ALL FIELDS FIRST.");
      return;
    }
    void verify(user, pass, true);
  };

  useEffect(() => {
    if (!lockout.locked()) void autofill();
    return () => {
      run.current++;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  const lockOutRef = useRef(lockOut);
  lockOutRef.current = lockOut;
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => e.key === "Enter" && !(e.target instanceof HTMLButtonElement) && lockOutRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked]);

  useEffect(() => {
    if (!locked || busy) return;
    (user.trim().toLowerCase() === USER ? passInput : userInput).current?.focus();
  }, [locked, busy]);

  const caret = <span className="blink">▌</span>;
  const field = {
    className: "login-field login-input",
    autoComplete: "off",
    autoCapitalize: "none",
    spellCheck: false,
    readOnly: busy,
    "data-1p-ignore": "",
    "data-lpignore": "true",
    "data-bwignore": "",
    "data-form-type": "other",
  };

  return (
    <div className="grid h-full place-items-center p-4">
      <form className="dialog w-[min(32rem,100%)]" aria-label="Log on" autoComplete="off" data-bwignore="" data-form-type="other" onSubmit={onSubmit}>
        <p className="dialog-bar">■ LOG ON TO APRDTH</p>
        <div className="space-y-3 p-5 text-[1.45rem] leading-tight">
          <p className="opacity-80">ENTER CREDENTIALS TO ACCESS SECURE FILES.</p>
          <label className="login-row">
            <span>USER NAME:</span>
            {locked ? (
              <input ref={userInput} {...field} value={user} onChange={(e) => (sfx.key(), setUser(e.target.value))} />
            ) : (
              <span className="login-field">
                {user}
                {focus === "user" && caret}
              </span>
            )}
          </label>
          <label className="login-row">
            <span>PASSWORD:</span>
            {locked ? (
              <SecretInput ref={passInput} {...field} value={pass} onValue={(v) => (sfx.key(), setPass(v))} />
            ) : (
              <span className="login-field">
                {"*".repeat(pass.length)}
                {focus === "pass" && caret}
              </span>
            )}
          </label>
          <p className="h-6 opacity-90" aria-live="polite">
            {message}
          </p>
        </div>
        <div className="flex justify-end gap-3 px-5 pb-5">
          <button type="submit" className="task-btn" data-pressed={pressed}>
            [ SUBMIT ]
          </button>
          <span className="task-btn opacity-60">[ CANCEL ]</span>
        </div>
      </form>
    </div>
  );
}
