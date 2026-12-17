import { animate } from "animejs";
import { useEffect, useRef } from "react";
import { sfx } from "../lib/sfx";
import { DESKTOP_FPS } from "../lib/anim";
import type { HolidayNote } from "../lib/holiday";
import { YEAR } from "../lib/year";
import { MOBILE } from "../lib/viewport";

export type NoteKind = "reset" | "lunch" | "eggs" | HolidayNote;

const NOTES: Record<NoteKind, string[]> = {
  reset: [
    "Heard IT had to come down and reset your password. Locked out of your own terminal, agent? The Bureau's finest, LOL.",
    "IT says it was on the sticky note on your monitor the whole time.",
    "Lunch is on you. — BS.",
  ],
  lunch: [
    "Lunch run's on you, agent. I'll have two number 9s, a number 9 large, a number 6 with extra dip, a number 7, two number 45s, one with cheese, and a large soda.",
    "Full list is in /tmp/lunch_orders.txt. Don't forget the dip.",
    "— BS.",
  ],
  eggs: [
    "All six eggs, agent. I bet IT you'd give up at four. Now I owe them twenty bucks, and apparently I owe you lunch.",
    "Friday, my treat. Order whatever you want. Except the number 9 large.",
    "— BS.",
  ],
  christmas: [
    "Merry Christmas, agent. The Bureau's running a skeleton crew this week, which means you, me and the coffee machine. The coffee machine is the only one who looks happy about it.",
    "Put a tree on your desk. Facilities doesn't know. Keep it that way.",
    "Happy holidays. — BS.",
  ],
  newyear: [
    "Everyone's out watching fireworks and you're still logged in, reading case files. Dedication, or did nobody invite you? Don't answer that.",
    "There's a paper trumpet on your desk. Blow it at midnight so the building knows someone's alive in here.",
    `Happy ${YEAR}, workaholic. — BS.`,
  ],
  halloween: [
    "Someone carved a pumpkin and left it on your desk. Wasn't me. The cobweb on your monitor isn't a decoration either, by the way. Clean your desk.",
    "Whatever you do, don't poke the pumpkin.",
    "Happy Halloween. — BS.",
  ],
  easter: [
    "Happy Easter, agent. I hid five eggs around your desk. Consider it field training. The Bureau's finest should find them in under a minute.",
    "The chocolate bunny is mine. Touch it and you're on lunch duty until Christmas.",
    "— BS.",
  ],
  lunar: [
    "Gong xi fa cai, agent. Facilities hung lanterns on your monitor and left you oranges. I took the red envelope with money in it. Yours are empty.",
    "Don't light the firecrackers indoors. I mean it. You're going to light them anyway, aren't you.",
    "— BS.",
  ],
  ramadan: [
    "Selamat menunaikan ibadah puasa, agent. Half the floor breaks fast at maghrib, so don't book anything at six.",
    "There's a bedug on your desk. Hit it at maghrib, not at three in the morning. Someone did that last year. It was me.",
    "— BS.",
  ],
  eid: [
    "Minal aidin wal faizin, agent. Everyone else went home for mudik and you're still logged in. Again.",
    "I hung ketupat on your monitor. Mohon maaf lahir dan batin for eating your opor.",
    "— BS.",
  ],
};

export const NOTE_PREVIEW: Record<"lunch" | "eggs" | HolidayNote, string> = {
  eggs: "All six eggs, agent. I bet IT you'd give up at four…",
  lunch: "I'll have two number 9s, a number 9 large, a number 6 with extra dip…",
  christmas: "Merry Christmas, agent. The Bureau's running a skeleton crew…",
  newyear: "Everyone's out watching fireworks and you're still logged in…",
  halloween: "Someone carved a pumpkin and left it on your desk. Wasn't me…",
  easter: "Happy Easter, agent. I hid five eggs around your desk…",
  lunar: "Gong xi fa cai, agent. Facilities hung lanterns on your monitor…",
  ramadan: "Selamat menunaikan ibadah puasa, agent. Half the floor breaks fast…",
  eid: "Minal aidin wal faizin, agent. Everyone else went home for mudik…",
};

export function CoworkerNote({ kind, onClose }: { kind: NoteKind; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    const a = animate(root.current, {
      opacity: [0, 1],
      y: [24, 0],
      delay: 200,
      duration: 380,
      ease: "outQuad",
      ...(MOBILE && { frameRate: DESKTOP_FPS }),
      onBegin: () => {
        sfx.blip();
        window.setTimeout(() => sfx.blip(), 140);
      },
    });
    return () => void a.pause();
  }, []);

  return (
    <div ref={root} role="status" aria-live="polite" className="dialog coworker-note opacity-0">
      <p className="dialog-bar">■ NEW MESSAGE | AGENT BS</p>
      <div className="space-y-2 p-4 text-[1.3rem] leading-tight">
        {NOTES[kind].map((line, i, all) => (
          <p key={line} className={i === all.length - 1 ? "opacity-70" : undefined}>
            {line}
          </p>
        ))}
      </div>
      <div className="flex justify-end px-4 pb-4">
        <button type="button" onClick={onClose} className="task-btn">
          [ DISMISS ]
        </button>
      </div>
    </div>
  );
}
