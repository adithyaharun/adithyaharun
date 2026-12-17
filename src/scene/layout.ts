import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { MathUtils, Vector3 } from "three";
import { MOBILE } from "../lib/viewport";

export type V3 = [number, number, number];

export type Layout = {
  portrait: boolean;
  computer: V3;
  pile: V3;
  pileRot: number;
  mug: V3;
  magnifier: V3;
  pen: V3;
  speaker: V3;
  speakerRot: number;
  stain: V3;
  deskLeft: V3;
  deskSpot: V3;
  deskCenter: V3;
  deskRight: V3;
  deskFront: V3;
  deskFrontRot: number;
  confetti: [number, number, number, number];
  eggs: V3[];
  lampBase: V3;
  lampHead: V3;
  lightTarget: V3;
  camTarget: V3;
  camDir: V3;
  fit: [number, number];
  fov: number;
};

const LANDSCAPE: Layout = {
  portrait: false,
  computer: [-0.3, 0, -0.72],
  pile: [1.45, 0, -0.05],
  pileRot: -0.18,
  mug: [-1.55, 0, 0.45],
  magnifier: [0.95, 0, 0.95],
  pen: [0.15, 0, 1.08],
  speaker: [0.66, 0, -0.85],
  speakerRot: -0.18,
  stain: [-1.15, 0, 1.0],
  deskLeft: [-1.72, 0, -0.2],
  deskSpot: [-0.66, 0, 0.8],
  deskCenter: [-0.22, 0, 0.8],
  deskRight: [2.3, 0, 0.65],
  deskFront: [0.25, 0, 0.83],
  deskFrontRot: -0.2,
  confetti: [-2.1, 2.6, -0.3, 1.5],
  eggs: [
    [-0.98, 0.3, -0.12],
    [0.95, 0, 0.95],
    [1.0, 0, -0.62],
    [-1.28, 0, 0.7],
    [2.25, 0, 0.15],
  ],
  lampBase: [-2.15, 0, -0.75],
  lampHead: [-1.5, 1.5, 0.3],
  lightTarget: [0.7, 0, 0.15],
  camTarget: [0.3, 0.55, -0.05],
  camDir: [0.12, 0.95, 1.7],
  fit: [2.4, 1.5],
  fov: 34,
};

const PORTRAIT: Layout = {
  portrait: true,
  computer: [0, 0, -1.0],
  pile: [0.2, 0, 0.95],
  pileRot: -0.1,
  mug: [-0.95, 0, 0.6],
  magnifier: [-0.7, 0, 1.3],
  pen: [0.95, 0, 0.35],
  speaker: [0.95, 0, -1.02],
  speakerRot: -0.3,
  stain: [-1.0, 0, 1.05],
  deskLeft: [-1.12, 0, -0.32],
  deskSpot: [-0.98, 0, 0.12],
  deskCenter: [-0.98, 0, 0.12],
  deskRight: [1.0, 0, -0.3],
  deskFront: [-0.45, 0, 0.4],
  deskFrontRot: 0.1,
  confetti: [-1.3, 1.3, -0.4, 1.8],
  eggs: [
    [-0.68, 0.3, -0.4],
    [-0.7, 0, 1.3],
    [1.25, 0, -0.75],
    [-0.72, 0, 0.82],
    [1.15, 0, 0.75],
  ],
  lampBase: [-1.5, 0, -0.6],
  lampHead: [-1.05, 2.05, 0.2],
  lightTarget: [0.1, 0, 0.25],
  camTarget: [0.05, 0.5, 0.2],
  camDir: [0.05, 1.35, 1.0],
  fit: [1.2, 1.85],
  fov: 38,
};

const PHONE: Layout = {
  ...PORTRAIT,
  computer: [0, 0, -0.95],
  pile: [0.12, 0, 0.92],
  speaker: [0.78, 0, -1.02],
  deskLeft: [-0.6, 0, -0.12],
  deskSpot: [0, 0, -0.12],
  deskCenter: [0.05, 0, -0.1],
  deskRight: [0.66, 0, -0.48],
  deskFront: [-0.5, 0, 0.02],
  deskFrontRot: 0.1,
  mug: [-0.78, 0, 0.45],
  eggs: [
    [-0.55, 0, -0.62],
    [-0.62, 0, 1.25],
    [0.52, 0, -0.85],
    [-0.62, 0, 0.75],
    [0.82, 0, 0.75],
  ],
  lampBase: [-1.15, 0, -0.7],
  lampHead: [-0.8, 1.85, 0.1],
  camTarget: [0.0, 0.4, 0.05],
  camDir: [0.05, 1.3, 1.0],
  fit: [1.02, 1.8],
};

export function useLayout(): Layout {
  const aspect = useThree((s) => s.size.width / s.size.height);
  if (MOBILE) return PHONE;
  return aspect < 0.9 ? PORTRAIT : LANDSCAPE;
}

export function deskPose(layout: Layout, aspect: number) {
  const half = MathUtils.degToRad(layout.fov / 2);
  const t = Math.tan(half);
  const dist = Math.max(layout.fit[1] / t, layout.fit[0] / (t * aspect));
  const target = new Vector3(...layout.camTarget);
  const pos = new Vector3(...layout.camDir).normalize().multiplyScalar(dist).add(target);
  return { pos, target };
}

export function useAspect() {
  const { width, height } = useThree((s) => s.size);
  return useMemo(() => width / height, [width, height]);
}
