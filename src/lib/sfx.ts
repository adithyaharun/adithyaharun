import { MOBILE } from "./viewport";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: master! };
}

export function setMuted(value: boolean) {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : 0.5, ctx.currentTime, 0.02);
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function noise(seconds: number, freq: number, q: number, gain: number, type: BiquadFilterType = "bandpass", delay = 0) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, seconds);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(filter).connect(g).connect(out);
  src.start(t);
}

function tone(freq: number, seconds: number, gain: number, type: OscillatorType = "sine", toFreq?: number, delay = 0) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (toFreq) osc.frequency.exponentialRampToValueAtTime(toFreq, t + seconds);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + seconds + 0.05);
}

function paperBuffer(c: AudioContext, seconds: number, ticksPerSecond: number) {
  const n = Math.ceil(c.sampleRate * seconds);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  const step = Math.floor(c.sampleRate * 0.028);
  let from = Math.random();
  let to = Math.random();
  let tick = 0;
  for (let i = 0; i < n; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    const pink = (b0 + b1 + b2 + white * 0.1848) * 0.2;

    if (i % step === 0) {
      from = to;
      to = Math.random();
    }
    const k = (i % step) / step;
    const grain = from + (to - from) * (k * k * (3 - 2 * k));

    const p = i / n;
    const swell = Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.15)), 0.7);

    if (tick <= 0.001 && Math.random() < ticksPerSecond / c.sampleRate) tick = 0.5 + Math.random() * 0.5;
    tick *= 0.9965;

    data[i] = pink * swell * (0.75 + 0.25 * grain) + white * tick * 0.12 * swell;
  }
  return buf;
}

function paperSlide(seconds: number, gain: number, ticks: number, delay = 0) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = paperBuffer(c, seconds, ticks);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 300;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1700;
  lp.Q.value = 0.4;
  const body = c.createBiquadFilter();
  body.type = "peaking";
  body.frequency.value = 1100;
  body.Q.value = 0.7;
  body.gain.value = 2;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(hp).connect(body).connect(lp).connect(g).connect(out);
  src.start(t);
}

function flap(gain: number, delay = 0) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = paperBuffer(c, 0.09, 0);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 520;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  src.connect(lp).connect(g).connect(out);
  src.start(t);
}

type Whine = { from: number; to: number; tau: number; start: number; peak: number; settle: number; end?: number };

const PARTIALS: [number, number][] = [
  [4, 0.5],
  [8, 1],
  [12, 0.45],
  [16, 0.3],
  [24, 0.12],
];

function driveWhine(c: AudioContext, out: AudioNode, w: Whine) {
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, w.start);
  bus.gain.exponentialRampToValueAtTime(0.012 * w.peak, w.start + w.tau * 2);
  bus.gain.setTargetAtTime(0.012 * w.settle, w.start + w.tau * 3, 0.6);
  bus.connect(out);

  const wobble = c.createOscillator();
  wobble.frequency.value = 5.5;
  const wobbleDepth = c.createGain();
  wobbleDepth.gain.value = 0.004;
  wobble.connect(wobbleDepth);

  const oscs = PARTIALS.map(([mult, gain]) => {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(w.from * mult, w.start);
    o.frequency.setTargetAtTime(w.to * mult, w.start, w.tau);
    const depth = c.createGain();
    depth.gain.value = w.to * mult;
    wobbleDepth.connect(depth).connect(o.frequency);
    const g = c.createGain();
    g.gain.value = gain;
    o.connect(g).connect(bus);
    return o;
  });

  const hiss = c.createBufferSource();
  hiss.buffer = noiseBuffer(c, 2);
  hiss.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 3200;
  bp.Q.value = 0.7;
  const air = c.createGain();
  air.gain.value = 0;
  hiss.connect(bp).connect(air).connect(out);

  const all = [...oscs, wobble, hiss];
  all.forEach((n) => n.start(w.start));
  const stop = (when: number) => all.forEach((n) => n.stop(when));
  if (w.end) {
    bus.gain.setTargetAtTime(0.0001, w.end - 0.6, 0.2);
    air.gain.setTargetAtTime(0.0001, w.end - 0.6, 0.2);
    stop(w.end);
  }
  const spinDown = (when: number) => {
    oscs.forEach((o, i) => {
      o.frequency.cancelScheduledValues(when);
      o.frequency.setTargetAtTime(w.to * PARTIALS[i][0] * 0.05, when, 0.9);
    });
    bus.gain.cancelScheduledValues(when);
    bus.gain.setTargetAtTime(0.0001, when + 0.4, 0.6);
    air.gain.cancelScheduledValues(when);
    air.gain.setTargetAtTime(0.0001, when, 0.4);
    stop(when + 3.5);
  };
  return { air, stop, spinDown };
}

let hum: {
  ctx: AudioContext;
  gain: GainNode;
  fanGain: GainNode;
  fan: AudioBufferSourceNode;
  spin: ReturnType<typeof driveWhine>;
  readyAt: number;
} | null = null;

const HORN_URL = "/sfx/horn.mp3";
const samples = new Map<string, Promise<ArrayBuffer>>();
const decoded = new Map<string, Promise<AudioBuffer>>();

function fetchSample(url: string) {
  let data = samples.get(url);
  if (!data) {
    data = fetch(url).then((r) => r.arrayBuffer());
    samples.set(url, data);
  }
  return data;
}

function playSample(url: string, gain: number) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  let buffer = decoded.get(url);
  if (!buffer) {
    buffer = fetchSample(url).then((d) => c.decodeAudioData(d.slice(0)));
    decoded.set(url, buffer);
  }
  void buffer
    .then((b) => {
      const src = c.createBufferSource();
      src.buffer = b;
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(g).connect(out);
      src.start();
    })
    .catch(() => decoded.delete(url));
}

export function preloadHorn() {
  void fetchSample(HORN_URL).catch(() => samples.delete(HORN_URL));
}

export const sfx = {
  switch() {
    noise(0.05, 2400, 1.2, 0.5, "bandpass");
    tone(140, 0.06, 0.25, "square", 60);
  },
  paperOpen() {
    paperSlide(0.4, 0.28, 0);
    flap(1, 0.36);
  },
  paperClose() {
    paperSlide(0.32, 0.25, 0);
    flap(1.2, 0.3);
  },
  boot(warm = false) {
    if (MOBILE) {
      [660, 880, 1320].forEach((f, i) => tone(f, 0.22, 0.05, "sine", undefined, 0.25 + i * 0.13));
      return;
    }
    if (warm) {
      noise(0.03, 2200, 1.4, 0.2, "bandpass");
      tone(1000, 0.11, 0.05, "square", undefined, 0.7);
      return;
    }
    const a = audio();
    if (!a) return;
    const { ctx: c, out } = a;
    const t = c.currentTime;
    noise(0.08, 260, 0.8, 0.5, "lowpass");
    noise(0.03, 2200, 1.4, 0.25, "bandpass");
    noise(0.5, 140, 0.7, 0.18, "lowpass", 0.15);

    const spin = driveWhine(c, out, { from: 12, to: 240, tau: 0.75, start: t + 0.15, peak: 0.5, settle: 0.3, end: t + 4.5 });
    spin.air.gain.setValueAtTime(0.0001, t + 0.15);
    spin.air.gain.exponentialRampToValueAtTime(0.014, t + 2.2);
    spin.air.gain.setTargetAtTime(0.008, t + 2.6, 0.5);

    [2.15, 2.24].forEach((d) => noise(0.012, 1700, 1.4, 0.22, "bandpass", d));
    noise(0.05, 300, 0.8, 0.25, "lowpass", 2.32);
    tone(1000, 0.11, 0.05, "square", undefined, 0.7);
  },
  humStart(delay = 0) {
    if (hum || MOBILE) return;
    const a = audio();
    if (!a) return;
    const { ctx: c, out } = a;
    const t = c.currentTime;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1, t + 1.2);
    g.connect(out);
    const spin = driveWhine(c, g, { from: 240, to: 240, tau: 0.5, start: t + delay, peak: 0.35, settle: 0.35 });
    spin.air.gain.setValueAtTime(0, t);
    spin.air.gain.setValueAtTime(0.012, t + delay);
    const fan = c.createBufferSource();
    fan.buffer = noiseBuffer(c, 2);
    fan.loop = true;
    const fanLp = c.createBiquadFilter();
    fanLp.type = "lowpass";
    fanLp.frequency.value = 650;
    const fanGain = c.createGain();
    fanGain.gain.value = 0.03;
    fan.connect(fanLp).connect(fanGain).connect(g);
    fan.start(t);
    hum = { ctx: c, gain: g, fanGain, fan, spin, readyAt: t + delay };
  },
  humLevel(level: number) {
    if (!hum) return;
    hum.gain.gain.cancelScheduledValues(hum.ctx.currentTime);
    hum.gain.gain.setTargetAtTime(Math.max(level, 0.0001), hum.ctx.currentTime, 0.35);
  },
  humStop() {
    if (!hum) return;
    const { ctx: c, fanGain, fan, spin, readyAt } = hum;
    const now = Math.max(c.currentTime, readyAt);
    spin.spinDown(now);
    fanGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.7);
    fan.stop(c.currentTime + 3.5);
    hum = null;
  },
  seek() {
    if (MOBILE) return;
    const n = 2 + Math.floor(Math.random() * 4);
    let d = 0;
    for (let i = 0; i < n; i++) {
      noise(0.012, 1300 + Math.random() * 900, 1.2, 0.08, "bandpass", d);
      tone(130, 0.02, 0.025, "sine", 90, d);
      d += 0.025 + Math.random() * 0.05;
    }
  },
  key() {
    noise(0.025, 2600 + Math.random() * 600, 0.8, 0.2, "bandpass");
    noise(0.04, 420, 0.7, 0.28, "lowpass", 0.008);
    tone(1900 + Math.random() * 200, 0.03, 0.012, "sine", undefined, 0.004);
  },
  crtOff() {
    tone(900, 0.35, 0.12, "sine", 40);
    noise(0.08, 700, 0.8, 0.3, "lowpass", 0.28);
  },
  speaker(on: boolean) {
    noise(0.04, 1800, 1.5, 0.4, "bandpass");
    if (on) {
      tone(80, 0.12, 0.35, "sine", 45, 0.03);
      noise(0.25, 4000, 0.4, 0.05, "highpass", 0.05);
    } else {
      tone(70, 0.08, 0.25, "sine", 40, 0.02);
    }
  },
  blip() {
    tone(1180, 0.04, 0.05, "square");
  },
  deny() {
    tone(160, 0.18, 0.18, "sawtooth", 110);
    tone(120, 0.2, 0.14, "sawtooth", 90, 0.16);
  },
  tap() {
    noise(0.03, 3000, 2, 0.25, "bandpass");
  },
  fireworks(launches: number[], rise: number) {
    launches.forEach((at) => {
      tone(600, rise, 0.025, "sine", 2200, at);
      noise(rise, 3000, 0.6, 0.03, "highpass", at);
      noise(0.25, 300, 0.6, 0.5, "lowpass", at + rise);
      tone(70, 0.3, 0.3, "sine", 35, at + rise);
      for (let i = 0; i < 10; i++) noise(0.02, 3000 + Math.random() * 3000, 1, 0.08, "bandpass", at + rise + 0.15 + Math.random() * 0.7);
    });
  },
  cackle() {
    for (let i = 0; i < 6; i++) {
      const f = 520 - i * 38;
      tone(f, 0.11, 0.07, "sawtooth", f * 0.7, i * 0.14);
      noise(0.08, 2200, 1.2, 0.05, "bandpass", i * 0.14);
    }
    tone(180, 0.6, 0.05, "sine", 70, 0.9);
  },
  drum() {
    [0, 0.32, 0.64, 0.82, 1.0].forEach((d, i) => {
      tone(i % 2 ? 82 : 66, 0.45, 0.4, "sine", 40, d);
      noise(0.06, 260, 0.8, 0.25, "lowpass", d);
    });
  },
  bubbles(seconds = 1.6) {
    for (let i = 0; i < 26; i++) {
      const d = Math.random() * seconds;
      const f = 180 + Math.random() * 260;
      tone(f, 0.07, 0.06, "sine", f * (2.2 + Math.random()), d);
    }
    noise(seconds, 500, 0.7, 0.05, "lowpass");
  },
  chime() {
    [1568, 2349].forEach((f, i) => tone(f, 0.7, 0.05, "triangle", undefined, i * 0.07));
  },
  jingle() {
    [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, 0.05, "triangle", undefined, i * 0.09));
    for (let i = 0; i < 10; i++) {
      const d = 0.02 + i * 0.07 + Math.random() * 0.03;
      tone(3200 + Math.random() * 1400, 0.09, 0.018, "sine", undefined, d);
      noise(0.05, 7000, 1.5, 0.05, "bandpass", d);
    }
  },
  horn() {
    playSample(HORN_URL, 0.9);
  },
};
