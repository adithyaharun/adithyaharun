import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { FILE_NO } from "../data/profile";
import { GLYPHS, SHORTCUT, type GlyphName } from "../ui/glyphs";
import { TIME_ZONE } from "../lib/zone";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, repeat = false) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, alpha: number, seed: number) {
  const r = rand(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? "60,40,20" : "255,250,235"},${alpha * r()})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

export function woodTexture() {
  const [c, ctx] = canvas(1024, 1024);
  const r = rand(7);
  const planks = 4;
  const ph = 1024 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const tone = 0.85 + r() * 0.3;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + ph);
    g.addColorStop(0, `rgb(${74 * tone},${44 * tone},${26 * tone})`);
    g.addColorStop(0.5, `rgb(${92 * tone},${56 * tone},${32 * tone})`);
    g.addColorStop(1, `rgb(${68 * tone},${40 * tone},${23 * tone})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, 1024, ph);

    for (let i = 0; i < 70; i++) {
      const y = y0 + r() * ph;
      const amp = 2 + r() * 7;
      const f = 0.002 + r() * 0.006;
      const phase = r() * Math.PI * 2;
      const dark = r() > 0.35;
      ctx.strokeStyle = dark ? `rgba(30,15,6,${0.08 + r() * 0.22})` : `rgba(150,100,60,${0.05 + r() * 0.1})`;
      ctx.lineWidth = 0.6 + r() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const yy = y + Math.sin(x * f * Math.PI * 2 + phase) * amp + Math.sin(x * 0.03 + i) * 0.8;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    const kx = r() * 1024;
    const ky = y0 + ph * (0.3 + r() * 0.4);
    for (let k = 0; k < 9; k++) {
      ctx.strokeStyle = `rgba(35,18,8,${0.25 - k * 0.022})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 8 + k * 9, 3 + k * 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(10,5,2,0.85)";
    ctx.fillRect(0, y0, 1024, 3);
  }
  speckle(ctx, 1024, 1024, 5000, 0.15, 3);
  const t = toTexture(c, true);
  t.repeat.set(3, 2);
  return t;
}

export function reportTexture(photo: HTMLImageElement) {
  const W = 768;
  const H = 1086;
  const [c, ctx] = canvas(W, H);
  const g = ctx.createRadialGradient(W * 0.45, H * 0.4, 100, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, "#efe6cf");
  g.addColorStop(1, "#cdbf9c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, W, H, 4000, 0.25, 11);

  ctx.fillStyle = "#1c1814";
  ctx.font = "22px 'Special Elite'";
  ctx.textAlign = "center";
  ctx.fillText("INTELLIGENCE BUREAU", W / 2, 70);
  ctx.font = "16px 'Courier Prime'";
  ctx.fillText(`FILE NO. ${FILE_NO}  |  TOP SECRET // EYES ONLY`, W / 2, 98);
  ctx.fillRect(60, 116, W - 120, 2);

  ctx.textAlign = "left";
  ctx.font = "34px 'Special Elite'";
  ctx.fillText("PERSONNEL ASSESSMENT", 60, 170);

  ctx.save();
  ctx.translate(560, 150);
  ctx.rotate(0.05);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-8, -8, 166, 216);
  ctx.filter = "grayscale(1) sepia(0.35) contrast(1.15) brightness(0.95)";
  if (photo.complete && photo.naturalWidth > 0) {
    const sw = photo.naturalWidth;
    ctx.drawImage(photo, 0, 0, sw, sw * (200 / 150), 0, 0, 150, 200);
  }
  ctx.filter = "none";
  ctx.restore();

  const rows: [string, string | null][] = [
    ["SUBJECT", "ADITHYA ■■■■■"],
    ["CODENAME", null],
    ["OCCUPATION", "Software Engineer"],
    ["BASE", "Denpasar, Bali, ID"],
    ["ASSIGNMENT", "Fintech, Australia"],
    ["SPECIALTY", "Backend engineering"],
    ["D.O.B.", null],
  ];
  ctx.font = "18px 'Courier Prime'";
  rows.forEach(([k, v], i) => {
    const y = 230 + i * 36;
    ctx.fillStyle = "#5a4e40";
    ctx.fillText(k, 60, y);
    if (v) {
      ctx.fillStyle = "#1c1814";
      ctx.fillText(v.replace(/■+/, ""), 220, y);
      if (v.includes("■")) ctx.fillRect(220 + ctx.measureText(v.replace(/■+/, "")).width, y - 16, 90, 22);
    } else {
      ctx.fillStyle = "#0b0a09";
      ctx.fillRect(220, y - 16, 120 + i * 9, 22);
    }
  });

  ctx.fillStyle = "#1c1814";
  ctx.font = "20px 'Special Elite'";
  ctx.fillText("1. SUMMARY OF ASSESSMENT", 60, 520);
  const r = rand(5);
  ctx.font = "15px 'Courier Prime'";
  for (let i = 0; i < 16; i++) {
    const y = 556 + i * 26;
    if (i === 7) {
      ctx.font = "20px 'Special Elite'";
      ctx.fillText("2. NOTED CAPABILITIES", 60, y + 6);
      ctx.font = "15px 'Courier Prime'";
      continue;
    }
    let x = 60;
    const end = i % 7 === 6 ? 380 : W - 60;
    while (x < end) {
      const w = 30 + r() * 70;
      if (r() < 0.12) {
        ctx.fillStyle = "#0b0a09";
        ctx.fillRect(x, y - 13, Math.min(w * 1.8, end - x), 17);
        x += w * 1.8 + 10;
      } else {
        ctx.fillStyle = "rgba(28,24,20,0.75)";
        ctx.fillRect(x, y - 6, Math.min(w, end - x), 3);
        x += w + 9;
      }
    }
  }

  ctx.save();
  ctx.translate(420, 980);
  ctx.rotate(-0.16);
  ctx.strokeStyle = "rgba(170,24,24,0.8)";
  ctx.fillStyle = "rgba(170,24,24,0.8)";
  ctx.lineWidth = 6;
  ctx.strokeRect(-170, -42, 340, 84);
  ctx.font = "54px 'Special Elite'";
  ctx.textAlign = "center";
  ctx.fillText("TOP SECRET", 0, 18);
  ctx.restore();

  ctx.strokeStyle = "rgba(90,55,25,0.35)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(150, 900, 70, 0.3, Math.PI * 1.85);
  ctx.stroke();

  return toTexture(c);
}

export function spineTexture(label: string, bg: string, fg: string, seed: number) {
  const [c, ctx] = canvas(1024, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(255,255,255,0.12)");
  g.addColorStop(0.5, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 128);
  speckle(ctx, 1024, 128, 2500, 0.35, seed);
  ctx.fillStyle = "#d9cfb4";
  ctx.fillRect(330, 30, 364, 68);
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.strokeRect(336, 36, 352, 56);
  ctx.fillStyle = fg;
  ctx.font = "30px 'Special Elite'";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 512, 66);
  return toTexture(c);
}

export function pageEdgeTexture() {
  const [c, ctx] = canvas(512, 64);
  for (let y = 0; y < 64; y++) {
    const v = 190 + Math.random() * 50;
    ctx.fillStyle = `rgb(${v},${v - 12},${v - 40})`;
    ctx.fillRect(0, y, 512, 1);
  }
  return toTexture(c);
}

export function textLabelTexture(text: string, font: string, color: string, w = 512, h = 64) {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  const t = toTexture(c);
  return t;
}

export function stickyTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = "#e8d36a";
  ctx.fillRect(0, 0, 256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,255,255,0.15)");
  g.addColorStop(1, "rgba(120,90,0,0.25)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#2a2340";
  ctx.font = "56px Caveat";
  ctx.textAlign = "center";
  ctx.fillText("pw:", 128, 96);
  ctx.font = "60px Caveat";
  ctx.fillText("hesoyam", 128, 170);
  return toTexture(c);
}

export function screenTexture(blink: boolean) {
  const [c, ctx] = canvas(512, 384);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 512, 384);
  for (let y = 0; y < 384; y += 3) {
    ctx.fillStyle = "rgba(60,255,120,0.05)";
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.fillStyle = "#3dff7f";
  ctx.font = "34px VT323";
  ctx.textAlign = "center";
  ctx.fillText("APRDTH-14  STANDBY", 256, 170);
  ctx.font = "26px VT323";
  ctx.fillStyle = "rgba(61,255,127,0.7)";
  ctx.fillText(`▶ PRESS TO POWER ON${blink ? "_" : " "}`, 256, 214);
  tubeShade(ctx, 512, 384);
  return toTexture(c);
}

type DesktopState = { time: string; large: boolean };

const DESK_ICONS: [GlyphName, string, boolean][] = [
  ["doc", "PROFILE.DOC", false],
  ["folder", "PORTFOLIO", false],
  ["doc", "CV.PDF", true],
  ["mail", "MAIL.EXE", true],
  ["web", "GITHUB.URL", true],
  ["web", "LINKEDIN.URL", true],
];

export function desktopScreenTexture({ time, large }: DesktopState) {
  const W = 1024;
  const H = 768;
  const k = W / 1280;
  const [c, ctx] = canvas(W, H);
  const green = "#3dff7f";

  const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
  bg.addColorStop(0, "#03140a");
  bg.addColorStop(0.75, "#010603");
  bg.addColorStop(1, "#000");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.shadowColor = "rgba(61,255,127,0.55)";
  ctx.shadowBlur = 8;
  const font = (px: number) => (ctx.font = `${px * k}px VT323`);
  const text = (t: string, x: number, y: number, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = green;
    ctx.fillText(t, x * k, y * k);
    ctx.globalAlpha = 1;
  };
  const pixels = (rows: readonly string[], x0: number, y0: number, px: number) =>
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        ctx.globalAlpha = ch === "#" ? 1 : 0.22;
        ctx.fillStyle = green;
        ctx.fillRect(x0 + x * px, y0 + y * px, Math.ceil(px), Math.ceil(px));
      }),
    );

  ctx.fillStyle = "#010603";
  ctx.fillRect(0, 0, W, 40 * k);
  ctx.fillStyle = green;
  ctx.fillRect(0, 40 * k, W, 2 * k);
  font(22);
  let mx = 14;
  for (const label of ["◆ APRDTH", "File", "Edit", "View", "Window", "Help"]) {
    text(label, mx, 27, label.startsWith("◆") ? 0.85 : 1);
    mx += ctx.measureText(label).width / k + (label.startsWith("◆") ? 26 : 16);
  }
  const right = `< DESK   ${TIME_ZONE} ${time}`;
  text(right, 1280 - 14 - ctx.measureText(right).width / k, 27);

  const iconH = large ? 72 : 48;
  const iconW = large ? 136 : 104;
  let y = 42 + 20 + 6;
  for (const [glyph, label, shortcut] of DESK_ICONS) {
    const rows = GLYPHS[glyph];
    const px = (iconH / rows.length) * k;
    const cx = (16 + iconW / 2) * k;
    const x0 = cx - (rows[0].length * px) / 2;
    const y0 = y * k;
    pixels(rows, x0, y0, px);
    if (shortcut) {
      const b = iconH * 0.36 * k;
      const bx = x0 + rows[0].length * px - b + 6 * k;
      const byy = y0 + rows.length * px - b + 4 * k;
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#010a04";
      ctx.fillRect(bx, byy, b, b);
      pixels(SHORTCUT, bx, byy, b / 7);
    }
    font(19);
    text(label, (cx / k) - ctx.measureText(label).width / k / 2, y + iconH + 22);
    y += iconH + 48;
  }

  font(28);
  text("READY.", 32, 960 - 26, 0.9);
  ctx.shadowBlur = 0;

  for (let yy = 0; yy < H; yy += 3) {
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(0, yy, W, 1);
  }
  tubeShade(ctx, W, H);
  return toTexture(c);
}

export function caseFrontTexture() {
  const [c, ctx] = canvas(1000, 200);
  ctx.fillStyle = "#bdb49c";
  ctx.fillRect(0, 0, 1000, 200);
  speckle(ctx, 1000, 200, 1500, 0.2, 9);

  const bay = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = "#a59c85";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  };
  bay(50, 24, 380, 72);
  ctx.fillStyle = "#1c1a16";
  ctx.fillRect(90, 54, 290, 10);
  ctx.fillStyle = "#8a826d";
  ctx.fillRect(390, 40, 22, 40);
  bay(50, 112, 250, 62);
  ctx.fillStyle = "#1c1a16";
  ctx.fillRect(80, 138, 160, 7);
  ctx.fillStyle = "#8a826d";
  ctx.fillRect(250, 150, 30, 14);

  for (let x = 470; x < 650; x += 14) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(x, 40, 6, 120);
  }

  ctx.fillStyle = "#2a2722";
  ctx.fillRect(700, 30, 250, 52);
  ctx.fillStyle = "#c9a54e";
  ctx.font = "24px 'Special Elite'";
  ctx.textAlign = "center";
  ctx.fillText("APRDTH IBN-5100", 825, 64);
  ctx.fillStyle = "#3b362d";
  ctx.font = "14px 'Courier Prime'";
  ctx.fillText("POWER", 760, 128);
  ctx.fillText("TURBO", 820, 128);
  ctx.fillText("HDD", 880, 128);
  return toTexture(c);
}

const TAB_W = 384;
const TAB_H = 480;
const PHOS = "#3dff7f";

function lcd(target?: readonly [HTMLCanvasElement, CanvasRenderingContext2D]) {
  const [c, ctx] = target ?? canvas(TAB_W, TAB_H);
  const bg = ctx.createRadialGradient(TAB_W / 2, TAB_H / 2, 30, TAB_W / 2, TAB_H / 2, TAB_H * 0.7);
  bg.addColorStop(0, "#03140a");
  bg.addColorStop(1, "#000");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, TAB_W, TAB_H);
  ctx.textAlign = "center";
  ctx.fillStyle = PHOS;
  ctx.shadowColor = "rgba(61,255,127,0.55)";
  ctx.shadowBlur = 6;
  return [c, ctx] as const;
}

function scanlines(ctx: CanvasRenderingContext2D) {
  ctx.shadowBlur = 0;
  for (let y = 0; y < TAB_H; y += 3) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, y, TAB_W, 1);
  }
}

function lcdFinish(c: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  scanlines(ctx);
  return toTexture(c);
}

export function tabletStandbyTexture(blink: boolean) {
  const [c, ctx] = lcd();
  ctx.strokeStyle = PHOS;
  ctx.lineWidth = 7;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(TAB_W / 2, 150);
  ctx.lineTo(TAB_W / 2, 200);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(TAB_W / 2, 205, 42, -Math.PI * 0.3, Math.PI * 1.3);
  ctx.stroke();
  ctx.font = "30px VT323";
  ctx.fillText("APRDTH-14  STANDBY", TAB_W / 2, 310);
  ctx.globalAlpha = 0.7;
  ctx.font = "24px VT323";
  ctx.fillText(`TAP TO POWER ON${blink ? "_" : " "}`, TAB_W / 2, 345);
  ctx.globalAlpha = 1;
  return lcdFinish(c, ctx);
}

function drawTabletHome(target: readonly [HTMLCanvasElement, CanvasRenderingContext2D], time: string, date: string, locked: boolean) {
  const [, ctx] = lcd(target);
  ctx.font = "20px VT323";
  ctx.textAlign = "left";
  ctx.fillText(time, 14, 24);
  ctx.textAlign = "right";
  ctx.fillText("87% ▮", TAB_W - 14, 24);
  ctx.textAlign = "center";
  ctx.fillText("APRDTH", TAB_W / 2, 24);
  ctx.fillRect(0, 34, TAB_W, 2);
  ctx.font = "104px VT323";
  ctx.fillText(time, TAB_W / 2, 150);
  ctx.globalAlpha = 0.75;
  ctx.font = "22px VT323";
  ctx.fillText(date, TAB_W / 2, 182);
  ctx.globalAlpha = 1;
  if (locked) {
    ctx.fillRect(TAB_W / 2 - 18, 330, 36, 28);
    ctx.strokeStyle = PHOS;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(TAB_W / 2, 330, 12, Math.PI, 0);
    ctx.stroke();
    ctx.font = "24px VT323";
    ctx.fillText("TAP TO UNLOCK", TAB_W / 2, 400);
    scanlines(ctx);
    return;
  }
  const icons: GlyphName[] = ["doc", "folder", "doc", "mail", "web", "web"];
  icons.forEach((glyph, i) => {
    const rows = GLYPHS[glyph];
    const px = 40 / rows.length;
    const cx = 72 + (i % 3) * 120;
    const y0 = 240 + Math.floor(i / 3) * 90;
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        ctx.globalAlpha = ch === "#" ? 1 : 0.22;
        ctx.fillRect(cx - (rows[0].length * px) / 2 + x * px, y0 + y * px, Math.ceil(px), Math.ceil(px));
      }),
    );
  });
  ctx.globalAlpha = 1;
  ctx.fillRect(0, TAB_H - 44, TAB_W, 2);
  ctx.font = "26px VT323";
  ["◄", "●", "■"].forEach((g, i) => ctx.fillText(g, TAB_W / 2 + (i - 1) * 100, TAB_H - 14));
  scanlines(ctx);
}

export function tabletHomeScreen() {
  const target = canvas(TAB_W, TAB_H);
  const texture = toTexture(target[0]);
  return {
    texture,
    draw(time: string, date: string, locked: boolean) {
      drawTabletHome(target, time, date, locked);
      texture.needsUpdate = true;
    },
  };
}

function tubeShade(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.75)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function glassTexture() {
  const [c, ctx] = canvas(512, 384);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 512, 384);
  const g = ctx.createRadialGradient(150, 95, 0, 150, 95, 210);
  g.addColorStop(0, "rgba(255,255,255,0.32)");
  g.addColorStop(0.4, "rgba(255,255,255,0.1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(256, 192, 240, 176, 0, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  const rim = ctx.createRadialGradient(256, 192, 150, 256, 192, 330);
  rim.addColorStop(0, "rgba(255,255,255,0)");
  rim.addColorStop(1, "rgba(255,255,255,0.08)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 512, 384);
  return toTexture(c);
}

export function ringTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.strokeStyle = "rgba(40,20,8,0.55)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 100, 0, Math.PI * 1.7);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(40,20,8,0.3)";
  ctx.beginPath();
  ctx.arc(131, 126, 92, 0.6, Math.PI * 2);
  ctx.stroke();
  return toTexture(c);
}

export function steamTexture() {
  const [c, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,240,220,0.5)");
  g.addColorStop(1, "rgba(255,240,220,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

export function loosePaperTexture(seed: number) {
  const [c, ctx] = canvas(384, 543);
  ctx.fillStyle = "#d9cdb0";
  ctx.fillRect(0, 0, 384, 543);
  speckle(ctx, 384, 543, 1500, 0.3, seed);
  const r = rand(seed);
  ctx.fillStyle = "rgba(28,24,20,0.6)";
  ctx.fillRect(30, 40, 180, 6);
  for (let y = 80; y < 500; y += 16) {
    if (r() < 0.15) continue;
    ctx.fillStyle = r() < 0.1 ? "#0b0a09" : "rgba(28,24,20,0.45)";
    ctx.fillRect(30, y, 200 + r() * 120, r() < 0.1 ? 10 : 2.5);
  }
  return toTexture(c);
}

export function hornTexture() {
  const [c, ctx] = canvas(256, 64);
  ctx.fillStyle = "#c8302a";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = "#e9c05a";
  for (let x = -64; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 64);
    ctx.lineTo(x + 78, 0);
    ctx.lineTo(x + 64, 0);
    ctx.fill();
  }
  return toTexture(c, true);
}

export function newYearCardTexture(year: number) {
  const [c, ctx] = canvas(512, 272);
  ctx.fillStyle = "#efe6cf";
  ctx.fillRect(0, 0, 512, 272);
  speckle(ctx, 512, 272, 600, 0.25, 7);
  ctx.strokeStyle = "#b8923a";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 484, 244);
  ctx.fillStyle = "#1c1814";
  ctx.textAlign = "center";
  ctx.font = "44px 'Special Elite'";
  ctx.fillText("HAPPY NEW YEAR", 256, 110);
  ctx.fillStyle = "#9a2a22";
  ctx.font = "84px 'Special Elite'";
  ctx.fillText(String(year), 256, 210);
  return toTexture(c);
}

export function hornShadowTexture() {
  const [c, ctx] = canvas(256, 64);
  ctx.filter = "blur(6px)";
  ctx.fillStyle = "rgba(0,0,0,0.9)";
  ctx.beginPath();
  ctx.moveTo(14, 12);
  ctx.lineTo(242, 29);
  ctx.lineTo(242, 35);
  ctx.lineTo(14, 52);
  ctx.closePath();
  ctx.fill();
  return toTexture(c);
}

export type SockPattern = "zigzag" | "snowflake" | "dots" | "stripes" | "stars" | "checks";

const SOCK_X = -0.07;
const SOCK_Y = -0.105;
const SOCK_SPAN = 0.11;

function drawPattern(ctx: CanvasRenderingContext2D, S: number, pattern: SockPattern, base: string, accent: string, snowAt: [number, number]) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  const r = rand(pattern.length * 97);
  if (pattern === "stripes") for (let y = 4; y < S; y += 18) ctx.fillRect(0, y, S, 8);
  if (pattern === "dots")
    for (let y = 6, row = 0; y < S; y += 15, row++)
      for (let x = row % 2 ? 14 : 6; x < S; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
  if (pattern === "zigzag") {
    ctx.lineWidth = 3;
    for (const y of [30, 58]) {
      ctx.beginPath();
      for (let x = 0; x <= S; x += 8) ctx.lineTo(x, y + (x % 16 ? -5 : 5));
      ctx.stroke();
      for (let x = 4; x < S; x += 16) ctx.fillRect(x, y + 11, 4, 4);
    }
  }
  if (pattern === "stars")
    for (let i = 0; i < 26; i++) {
      const x = r() * S;
      const y = r() * S;
      ctx.fillRect(x - 3.5, y - 1, 7, 2);
      ctx.fillRect(x - 1, y - 3.5, 2, 7);
    }
  if (pattern === "checks") {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < S; i += 24) {
      ctx.fillRect(i, 0, 12, S);
      ctx.fillRect(0, i, S, 12);
    }
    ctx.globalAlpha = 1;
  }
  if (pattern === "snowflake") {
    ctx.lineWidth = 2.5;
    const [cx, cy] = snowAt;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const ex = cx + Math.cos(a) * 20;
      const ey = cy + Math.sin(a) * 20;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      for (const s of [-1, 1]) {
        ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
        ctx.lineTo(cx + Math.cos(a) * 12 + Math.cos(a + s * 0.8) * 7, cy + Math.sin(a) * 12 + Math.sin(a + s * 0.8) * 7);
      }
      ctx.stroke();
    }
  }
}

export function patternTexture(pattern: SockPattern, base: string, accent: string) {
  const [c, ctx] = canvas(128, 128);
  drawPattern(ctx, 128, pattern, base, accent, [64, 64]);
  return toTexture(c, true);
}

// Extrude caps use raw shape coordinates as UVs, so the texture is mapped onto the stocking's bounds.
export function sockTexture(pattern: SockPattern, base: string, accent: string) {
  const S = 128;
  const [c, ctx] = canvas(S, S);
  const px = (x: number) => ((x - SOCK_X) / SOCK_SPAN) * S;
  const py = (y: number) => (1 - (y - SOCK_Y) / SOCK_SPAN) * S;
  drawPattern(ctx, S, pattern, base, accent, [px(-0.012), py(-0.045)]);
  ctx.fillStyle = "#f3efe6";
  ctx.beginPath();
  ctx.ellipse(px(-0.06), py(-0.088), 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(px(0.022), py(-0.09), 14, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const t = toTexture(c);
  t.repeat.set(1 / SOCK_SPAN, 1 / SOCK_SPAN);
  t.offset.set(-SOCK_X / SOCK_SPAN, -SOCK_Y / SOCK_SPAN);
  return t;
}

export function hongbaoTexture() {
  const [c, ctx] = canvas(128, 192);
  ctx.fillStyle = "#b5161b";
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = "#e7b54a";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 176);
  ctx.beginPath();
  ctx.arc(64, 92, 30, 0, Math.PI * 2);
  ctx.fillStyle = "#e7b54a";
  ctx.fill();
  ctx.fillStyle = "#b5161b";
  ctx.font = "bold 40px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("福", 64, 94);
  return toTexture(c);
}

// Sphere UVs put u = 0.25 on +z, so the face is centred there.
export function pumpkinTextures() {
  const W = 512;
  const H = 256;
  const [mc, m] = canvas(W, H);
  const [ec, e] = canvas(W, H);
  m.fillStyle = "#d9631b";
  m.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += W / 12) {
    m.fillStyle = "rgba(90,30,0,0.25)";
    m.fillRect(x - 3, 0, 6, H);
  }
  e.fillStyle = "#2e1404";
  e.fillRect(0, 0, W, H);
  const cx = W * 0.25;
  const face = (ctx: CanvasRenderingContext2D, fill: string) => {
    ctx.fillStyle = fill;
    for (const dx of [-26, 26]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 14, 118);
      ctx.lineTo(cx + dx + 14, 118);
      ctx.lineTo(cx + dx, 92);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 6, 136);
    ctx.lineTo(cx + 6, 136);
    ctx.lineTo(cx, 126);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 44, 146);
    for (let i = 0; i <= 8; i++) ctx.lineTo(cx - 44 + i * 11, i % 2 ? 156 : 146);
    ctx.lineTo(cx + 40, 166);
    for (let i = 8; i >= 0; i--) ctx.lineTo(cx - 44 + i * 11, i % 2 ? 176 : 168);
    ctx.closePath();
    ctx.fill();
  };
  face(m, "#2a1205");
  face(e, "#ffb347");
  return { map: toTexture(mc), emissive: toTexture(ec) };
}

export function cobwebTexture() {
  const S = 256;
  const [c, ctx] = canvas(S, S);
  ctx.strokeStyle = "rgba(235,235,230,0.75)";
  ctx.lineWidth = 1.4;
  const spokes = 7;
  for (let i = 0; i <= spokes; i++) {
    const a = (i / spokes) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * S * 1.1, Math.sin(a) * S * 1.1);
    ctx.stroke();
  }
  for (let r = 22; r < S; r += 26) {
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * (Math.PI / 2);
      const rr = r * (i % 2 ? 0.93 : 1);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.quadraticCurveTo(Math.cos(a - Math.PI / 4 / spokes) * rr * 0.9, Math.sin(a - Math.PI / 4 / spokes) * rr * 0.9, Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
  }
  return toTexture(c);
}

export function ketupatTexture() {
  const S = 128;
  const [c, ctx] = canvas(S, S);
  ctx.fillStyle = "#7da23a";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 16) {
    ctx.fillStyle = (i / 16) % 2 ? "rgba(230,220,120,0.55)" : "rgba(40,70,10,0.35)";
    ctx.fillRect(i, 0, 8, S);
    ctx.fillStyle = (i / 16) % 2 ? "rgba(40,70,10,0.3)" : "rgba(230,220,120,0.45)";
    ctx.fillRect(0, i + 8, S, 8);
  }
  const t = toTexture(c, true);
  t.repeat.set(3, 2);
  return t;
}

export function wickerTexture() {
  const W = 256;
  const H = 64;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = "#7a5228";
  ctx.fillRect(0, 0, W, H);
  for (let row = 0; row < H; row += 8)
    for (let col = 0; col < W; col += 16) {
      const shift = (row / 8) % 2 ? 8 : 0;
      ctx.fillStyle = "#b8874a";
      ctx.fillRect(col + shift, row + 1, 12, 6);
      ctx.fillStyle = "rgba(255,230,180,0.25)";
      ctx.fillRect(col + shift + 1, row + 2, 10, 1);
    }
  const t = toTexture(c, true);
  t.repeat.set(3, 1);
  return t;
}

export function softDotTexture() {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.6)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return toTexture(c);
}
