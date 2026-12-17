import { preloadHorn, sfx } from "./sfx";

export type Holiday = "christmas" | "newyear" | "halloween" | "easter" | "lunar" | "ramadan";

const ALL: Holiday[] = ["christmas", "newyear", "halloween", "easter", "lunar", "ramadan"];
const DAY = 86_400_000;
const INDONESIA_ZONES = ["Asia/Jakarta", "Asia/Pontianak", "Asia/Makassar", "Asia/Jayapura"];

// Imlek is a one-day holiday in Indonesia, so Ramadan takes the rest of any overlap there.
export const INDONESIA =
  INDONESIA_ZONES.includes(Intl.DateTimeFormat().resolvedOptions().timeZone) || navigator.languages.some((l) => l.toLowerCase().startsWith("id"));
const LUNAR_DAYS = INDONESIA ? 1 : 15;

const ALIASES: Record<string, Holiday> = { cny: "lunar", imlek: "lunar", eid: "ramadan", lebaran: "ramadan" };

function calendarDate(date: Date, calendar: string) {
  try {
    const parts = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { month: "numeric", day: "numeric" }).formatToParts(date);
    return { month: parts.find((p) => p.type === "month")?.value, day: Number(parts.find((p) => p.type === "day")?.value) };
  } catch {
    return null;
  }
}

function easterSunday(y: number) {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

function isEid(date: Date) {
  const hijri = calendarDate(date, "islamic-umalqura");
  return hijri?.month === "10" && hijri.day <= 3;
}

function detect(now: Date): Holiday | null {
  const param = new URLSearchParams(window.location.search).get("holiday");
  const forced = param && (ALIASES[param] ?? param);
  if (ALL.includes(forced as Holiday)) return forced as Holiday;
  const month = now.getMonth();
  const day = now.getDate();
  if (month === 11 && day >= 24 && day <= 30) return "christmas";
  if ((month === 11 && day === 31) || (month === 0 && day <= 2)) return "newyear";
  if (month === 9 && day >= 24) return "halloween";
  const midnight = new Date(now.getFullYear(), month, day).getTime();
  const fromEaster = Math.round((midnight - easterSunday(now.getFullYear()).getTime()) / DAY);
  if (fromEaster >= -2 && fromEaster <= 1) return "easter";
  const lunar = calendarDate(now, "chinese");
  const tomorrow = calendarDate(new Date(now.getFullYear(), month, day + 1), "chinese");
  const eve = tomorrow?.month === "1" && tomorrow.day === 1;
  if (eve || (lunar?.month === "1" && lunar.day <= LUNAR_DAYS)) return "lunar";
  const hijri = calendarDate(now, "islamic-umalqura");
  if (hijri?.month === "9" || isEid(now)) return "ramadan";
  return null;
}

const now = new Date();

export const HOLIDAY = detect(now);
const param = new URLSearchParams(window.location.search).get("holiday");
export const EID = HOLIDAY === "ramadan" && (param === "eid" || param === "lebaran" || isEid(now));
export type HolidayNote = Holiday | "eid";
export const HOLIDAY_NOTE: HolidayNote | null = EID ? "eid" : HOLIDAY;

if (HOLIDAY === "newyear") preloadHorn();

let noteShown = false;

export function consumeHolidayNote() {
  if (!HOLIDAY_NOTE || noteShown) return null;
  noteShown = true;
  return HOLIDAY_NOTE;
}

export type Trigger = ReturnType<typeof trigger>;

// Scene objects compare `count` in useFrame instead of subscribing, so no effect is needed.
function trigger(play: () => void) {
  const t = {
    count: 0,
    fire: () => {
      play();
      t.count++;
    },
  };
  return t;
}

export const honk = trigger(() => sfx.horn());
export const jingle = trigger(() => sfx.jingle());
export const FIREWORK_LAUNCHES = [0, 0.5, 1.0];
export const FIREWORK_RISE = 0.55;
export const fireworks = trigger(() => sfx.fireworks(FIREWORK_LAUNCHES, FIREWORK_RISE));
export const cackle = trigger(() => sfx.cackle());
export const drum = trigger(() => sfx.drum());
export const glow = trigger(() => sfx.chime());
export const stir = trigger(() => sfx.bubbles());

export const TERMINAL_EGG = 5;

const EGG_LISTENERS = new Set<() => void>();

export const eggs = {
  total: 6,
  found: new Set<number>(),
  rewardPending: false,
  find(i: number) {
    if (eggs.found.has(i)) return;
    eggs.found.add(i);
    if (eggs.found.size === eggs.total) eggs.rewardPending = true;
    sfx.chime();
    EGG_LISTENERS.forEach((fn) => fn());
  },
  pendingReward() {
    return eggs.rewardPending ? ("eggs" as const) : null;
  },
  on(fn: () => void) {
    EGG_LISTENERS.add(fn);
    return () => void EGG_LISTENERS.delete(fn);
  },
};
