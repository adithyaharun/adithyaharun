import { ICONS, type IconId } from "../data/desktop";
import { PORTFOLIO, type PortfolioEntry } from "../data/portfolio";
import { FILE_NO } from "../data/profile";
import type { GlyphName } from "../ui/PixelIcon";
import { eggs, HOLIDAY } from "./holiday";
import { session } from "./session";

export type EggId = "passwd" | "devnull" | "deleteme" | "iexplore" | "pagefile" | "explorer" | "doc" | "easter";

export type FsAction =
  | { type: "text"; body: string[] | (() => string[]) }
  | { type: "link"; url: string }
  | { type: "icon"; id: IconId }
  | { type: "egg"; id: EggId };

export type FsFile = { kind: "file"; name: string; glyph: GlyphName; status: string; shortcut?: boolean; action?: FsAction };
export type FsDir = { kind: "dir"; name: string; children: FsNode[]; status?: string; password?: string; hint?: string; gate?: "code" };
export type FsNode = FsFile | FsDir;

const dir = (name: string, children: FsNode[] = [], extra: Partial<FsDir> = {}): FsDir => ({ kind: "dir", name, children, ...extra });
const file = (name: string, status: string, extra: Partial<FsFile> = {}): FsFile => ({ kind: "file", name, glyph: "doc", status, ...extra });
const bin = (name: string, status: string, extra: Partial<FsFile> = {}) => file(name, status, { glyph: "app", ...extra });
const txt = (name: string, status: string, body: string[] | (() => string[])) => file(name, status, { action: { type: "text", body } });
const egg = (name: string, status: string, id: EggId, glyph: GlyphName = "doc") => file(name, status, { glyph, action: { type: "egg", id } });

const portfolioFile = (p: PortfolioEntry): FsFile => {
  const status = [p.title.toUpperCase(), p.year, p.description].filter(Boolean).join(" | ");
  return p.url ? file(p.title, status, { glyph: "app", shortcut: true, action: { type: "link", url: p.url } }) : bin(p.title, status);
};

const home = ICONS.map((icon): FsNode =>
  icon.id === "portfolio"
    ? dir("portfolio", PORTFOLIO.map(portfolioFile))
    : file(icon.label, icon.status, { glyph: icon.glyph, shortcut: icon.shortcut, action: { type: "icon", id: icon.id } }),
);

export const ROOT = dir("", [
  dir("bin", [bin("sh", "SH | EXECUTABLE | 112 KB"), bin("ls", "LS | EXECUTABLE | 34 KB"), bin("cat", "CAT | EXECUTABLE | 18 KB")]),
  dir("boot", [bin("aprdth.krn", "APRDTH.KRN | KERNEL IMAGE | 1.2 MB")]),
  dir("dev", [
    egg("null", "NULL | CHARACTER DEVICE | 0 B", "devnull"),
    file("tty0", "TTY0 | CHARACTER DEVICE"),
    file("sda", "SDA | BLOCK DEVICE | 20 MB | HEALTH: QUESTIONABLE"),
  ]),
  dir("etc", [
    egg("passwd", "a113:x:1000:1000:REDACTED", "passwd"),
    txt("hosts", "HOSTS | TEXT | 1 KB", [
      "127.0.0.1    localhost",
      "10.0.0.7     grove-street.lsib.local",
      "10.0.0.13    nerv-hq.tokyo-3.local",
      "10.0.0.42    deep-thought.magrathea.local",
      "10.0.0.48    future-gadget-lab.akiba.local",
      "0.0.0.0      sern.local               # DO NOT CONNECT. THEY ARE WATCHING.",
      "0.0.0.0      skynet.cyberdyne.local   # BLOCKED, JUST IN CASE",
    ]),
    txt("motd", "MOTD | TEXT | AUTHORISED PERSONNEL ONLY", [
      "APRDTH-14 SECURE TERMINAL",
      "AUTHORISED PERSONNEL ONLY.",
      "",
      "ALL ACTIVITY IS MONITORED AND LOGGED TO /var/log/syslog.",
      "THE CAKE IS A LIE.",
    ]),
  ]),
  dir("home", [
    dir("a113", [
      txt(".bashrc", ".BASHRC | TEXT | 2 KB", [
        "alias please='sudo'",
        "alias yolo='deploy --on-a-friday'",
        "alias hack='echo HACK THE PLANET'",
        "export PS1='agent@aprdth-14:\\w$ '",
        "export WINTER=coming",
      ]),
      dir(".secrets", [
        txt("README", "README | TEXT | 1 KB", ["IF YOU FOUND THIS, YOU TURNED ON HIDDEN FILES. RESPECT.", "", "SIDE PROJECTS LIVE HERE."]),
        file("WALLETTE.URL", "WALLETTE.URL | SHORTCUT TO WALLETTE.ID", { glyph: "web", shortcut: true, action: { type: "link", url: "https://wallette.id" } }),
        file("WYVPN.URL", "WYVPN.URL | SHORTCUT TO GITHUB.COM/ADITHYAHARUN/WYVPN", { glyph: "web", shortcut: true, action: { type: "link", url: "https://github.com/adithyaharun/wyvpn" } }),
      ]),
      txt("todo.txt", "TODO.TXT | TEXT | 1 KB", [
        "TODO - Q3",
        "",
        "[X] FIX PROD",
        "[ ] FIX PROD (AGAIN)",
        "[ ] TOUCH GRASS",
        "[ ] HIDE /mnt/classified FROM THE FILE EXPLORER",
        "[ ] STOP NAMING SERVERS AFTER DIREWOLVES",
        "[ ] RETURN SOME VIDEOTAPES",
      ]),
    ]),
  ]),
  dir("mnt", [
    dir("classified", [
      dir(FILE_NO, home),
      dir(
        "AH-0000-X",
        [
          txt("dossier.txt", "DOSSIER.TXT | CLASSIFIED | 2 KB", [
            "DOSSIER AH-0000-X",
            "",
            "NAME ....... NO ONE",
            "ROLE ....... FIELD AGENT (UNCONFIRMED)",
            "STATUS ..... ACTIVE. PROBABLY. NOBODY HAS SEEN THE SAME FACE TWICE.",
            "",
            "NOTES",
            `- FILES ${FILE_NO}'S BUG REPORTS BEFORE THE BUGS EXIST.`,
            "- KEEPS A LIST. YOU DO NOT WANT TO BE ON IT.",
            "- LAST SEEN: TOKYO-3. OR THE BREAK ROOM.",
            "",
            "CLEARANCE .. 30 LIVES (UP UP DOWN DOWN LEFT RIGHT LEFT RIGHT B A)",
          ]),
          file("photo.bmp", "PHOTO.BMP | 0 KB | FACE NOT FOUND"),
        ],
        { gate: "code", status: "AH-0000-X | FILE FOLDER | CLEARANCE: 30 LIVES" },
      ),
    ]),
  ]),
  dir("proc", [
    txt("cpuinfo", "CPUINFO | VIRTUAL FILE", ["MACHINE .... IBN-5100", "PROCESSOR .. FG-204 DIVERGENCE CORE @ 1.048596 MHZ", "FPU ........ NO", "BOGOMIPS ... 0.33", "FLAGS ...... READING_STEINER D_MAIL"]),
    txt("uptime", "UPTIME | VIRTUAL FILE", () => [`UP ${session.uptime()}`, "LOAD AVERAGE: 0.00 0.00 0.00"]),
  ]),
  dir("tmp", [
    txt("coffee_orders.txt", "COFFEE_ORDERS.TXT | TEXT | 1 KB", [
      "COFFEE RUN - DO NOT LOSE THIS",
      "",
      "A113: LONG BLACK. NO SUGAR. NO QUESTIONS.",
      "ME: OAT FLAT WHITE, EXTRA SHOT, 3/4 FULL, 62 DEGREES,",
      "    STIRRED COUNTER-CLOCKWISE. IT IS NOT HARD.",
      "",
      "P.S. WHOEVER KEEPS TAKING MY MUG FROM THE BREAK ROOM: I KNOW.",
    ]),
    txt("lunch_orders.txt", "LUNCH_ORDERS.TXT | TEXT | 1 KB", [
      "LUNCH RUN - CLUCKIN' BELL, GANTON",
      "ORDER FOR: AGENT BS",
      "",
      "2x  NUMBER 9",
      "1x  NUMBER 9 LARGE",
      "1x  NUMBER 6, EXTRA DIP",
      "1x  NUMBER 7",
      "2x  NUMBER 45 (ONE WITH CHEESE)",
      "1x  SODA, LARGE",
      "",
      "A113: JUST A NUMBER 9, APPARENTLY.",
      "",
      "P.S. ALL OF THE ABOVE IS FOR ONE PERSON. DO NOT ASK.",
    ]),
  ]),
  dir("usr", [dir("bin"), dir("lib"), dir("share")]),
  dir("var", [dir("log", [txt("syslog", "SYSLOG | TEXT | LIVE", () => session.syslog())])]),
  dir("SYSTEM32", [
    bin("CMD.EXE", "CMD.EXE | COMMAND INTERPRETER | 380 KB"),
    egg("EXPLORER.EXE", "EXPLORER.EXE | FILE EXPLORER | 240 KB", "explorer", "folder"),
    bin("KERNEL32.DLL", "KERNEL32.DLL | APPLICATION EXTENSION | 960 KB"),
    egg("DELETE_ME.BAT", "DELETE_ME.BAT | BATCH FILE | DO NOT RUN", "deleteme", "app"),
    dir("DRIVERS", [dir("ETC", [file("HOSTS", "HOSTS | FILE | 1 KB")])]),
  ]),
  txt("WIN.INI", "WIN.INI | CONFIGURATION SETTINGS | 1 KB", ["[desktop]", "load=", "run=", "", "[extensions]", "rvn=RAVEN.EXE ^.rvn", "hal=HAL9000.EXE ^.pod"]),
  file("SYSTEM.INI", "SYSTEM.INI | CONFIGURATION SETTINGS | 1 KB"),
  dir("Program Files", [
    dir("Doc", [
      egg("DOC.EXE", "DOC.EXE | WORD PROCESSOR | 180 KB", "doc", "app"),
      txt("DOC.INI", "DOC.INI | CONFIGURATION SETTINGS | 1 KB", [
        "[Settings]",
        "DefaultFont=Special Elite",
        "AutoSave=0        ; SAVING IS FOR PEOPLE WHO PLAN TO FAIL",
        "Redaction=ALWAYS",
        "",
        "[Recent]",
        "File1=PROFILE.DOC",
        "File2=RESIGNATION_LETTER_DRAFT_v14.DOC",
      ]),
      bin("SPELL.DLL", "SPELL.DLL | APPLICATION EXTENSION | 64 KB | DICTIONARY: 12 WORDS"),
      bin("REDACT.DLL", "REDACT.DLL | APPLICATION EXTENSION | 48 KB | ████████"),
    ]),
    dir("Internet Explorer", [
      egg("IEXPLORE.EXE", "IEXPLORE.EXE | APPLICATION | 92 KB", "iexplore", "web"),
      txt("IEXPLORE.INI", "IEXPLORE.INI | CONFIGURATION SETTINGS | 1 KB", [
        "[Main]",
        "Start Page=http://grove-street.lsib.local",
        "Check_Default=NEVER",
        "Connection=DIAL-UP",
        "",
        "[Security]",
        "Cookies=EAT_THEM",
      ]),
      bin("HTMLVIEW.DLL", "HTMLVIEW.DLL | APPLICATION EXTENSION | 210 KB"),
      bin("DIALUP.DLL", "DIALUP.DLL | APPLICATION EXTENSION | 56 KBPS | STATUS: SCREECHING"),
    ]),
    ...(HOLIDAY === "easter"
      ? [
          dir("Egg", [
            egg("EGG.EXE", "EGG.EXE | APPLICATION | 6 KB | SEASONAL", "easter", "egg"),
            txt("EGG.INI", "EGG.INI | CONFIGURATION SETTINGS | 1 KB", [
              "[Hunt]",
              `Eggs=${eggs.total}`,
              "HiddenBy=AGENT BS",
              "Hint=LOOK UNDER THINGS. AND ON THINGS. AND IN HERE.",
              "",
              "[Bunny]",
              "Owner=AGENT BS",
              "Edible=NO   ; SEE NOTE ABOUT LUNCH DUTY",
            ]),
            bin("BUNNY.DLL", "BUNNY.DLL | APPLICATION EXTENSION | 12 KB | HOPS: ENABLED"),
            bin("CHOCOLATE.DLL", "CHOCOLATE.DLL | APPLICATION EXTENSION | 0 KB | EATEN BY AGENT BS"),
          ]),
        ]
      : []),
  ]),
  dir("Documents and Settings", [
    dir(
      "Administrator",
      [
        txt("night_watch_roster.txt", "NIGHT_WATCH_ROSTER.TXT | TEXT | 1 KB", [
          "NIGHT WATCH ROSTER - WALL SECTOR 7",
          "",
          "00:00 - 04:00  A113 (ON-CALL, PAGER ATTACHED)",
          "04:00 - 08:00  A113 (STILL ON-CALL, PROD IS DOWN)",
          "08:00 - 12:00  COFFEE",
          "12:00 - 00:00  REDACTED",
          "",
          "AND NOW MY WATCH BEGINS.",
        ]),
        txt("passwords.txt", "PASSWORDS.TXT | TEXT | 1 KB", ["winter", "", "(YES, REALLY.)", "SECURITY AUDIT SCHEDULED FOR: NEVER."]),
      ],
      { password: "winter", hint: "IT IS COMING", status: "ADMINISTRATOR | LOCKED FOLDER | HINT: IT IS COMING" },
    ),
    dir("All Users"),
  ]),
  txt("AUTOEXEC.BAT", "AUTOEXEC.BAT | BATCH FILE | 1 KB", [
    "@ECHO OFF",
    "PROMPT $P$G",
    "PATH C:\\;C:\\SYSTEM32",
    "REM IF YOU ARE READING THIS, YOU ARE IN TOO DEEP.",
  ]),
  txt("CONFIG.SYS", "CONFIG.SYS | SYSTEM FILE | 1 KB", ["FILES=40", "BUFFERS=20", "DEVICE=HIMEM.SYS", "REM DEVICE=MCP.SYS  (END OF LINE)"]),
  egg("pagefile.sys", "PAGEFILE.SYS | SYSTEM FILE | 640 KB", "pagefile"),
]);

export const vault = { code: false, unlocked: new Set<string>() };

export const toSegments = (path: string) => path.split("/").filter(Boolean);
export const toPath = (segments: string[]) => "/" + segments.join("/");

export const isVisible = (node: FsNode, showHidden: boolean) =>
  (showHidden || !node.name.startsWith(".")) && (node.kind === "file" || node.gate !== "code" || vault.code);

const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export const dirsFirst = (a: FsNode, b: FsNode) =>
  a.kind === b.kind ? byName.compare(a.name.replace(/^\./, ""), b.name.replace(/^\./, "")) : a.kind === "dir" ? -1 : 1;

export function resolve(segments: string[]): FsDir | null {
  let node: FsDir = ROOT;
  for (const s of segments) {
    const next = node.children.find((c) => c.name === s);
    if (!next || next.kind !== "dir") return null;
    node = next;
  }
  return node;
}
