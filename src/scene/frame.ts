import { invalidate } from "@react-three/fiber";

const IDLE_FPS = 30;

// The canvas runs on demand: idle motion ticks at IDLE_FPS, animations call redraw() for full rate.
export const ticker = { paused: false };
export const shadows = { dirty: true };

export const markShadows = () => void (shadows.dirty = true);
export const redraw = () => invalidate();

window.setInterval(() => ticker.paused || invalidate(), 1000 / IDLE_FPS);
