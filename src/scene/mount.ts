import { MOBILE } from "../lib/viewport";
import { MONITOR_MOUNT } from "./Computer";
import type { V3 } from "./layout";
import { TABLET_MOUNT } from "./Tablet";

export type Mount = {
  screen: { w: number; h: number; center: V3 };
  topCorners: [V3, V3];
  topLeftFront: V3;
  garlandEnds: [V3, V3];
  corner: V3;
};

export const MOUNT: Mount = MOBILE ? TABLET_MOUNT : MONITOR_MOUNT;
