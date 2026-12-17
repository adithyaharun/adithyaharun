import { RoundedBox, useCursor } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { MathUtils, MeshStandardMaterial, PointLight } from "three";
import { useGame } from "../lib/game";
import { sfx } from "../lib/sfx";
import { fullDate } from "../ui/MobileShell";
import type { V3 } from "./layout";
import type { Mount } from "./mount";
import { BEIGE, BEIGE_DARK, Cable } from "./Peripherals";
import { tabletHomeScreen, tabletStandbyTexture, textLabelTexture } from "./textures";

const W = 0.92;
const H = 1.28;
const D = 0.07;
const LIFT = 0.08;
const Z = 0.45;
const FRONT = Z + D / 2;
const TOP = LIFT + H;
const SCREEN_W = 0.76;
const SCREEN_H = 0.95;
const SCREEN_Y = TOP - 0.08 - SCREEN_H / 2;
const BEZEL_Y = LIFT + (SCREEN_Y - SCREEN_H / 2 - LIFT) / 2;

export const TABLET_MOUNT: Mount = {
  screen: { w: SCREEN_W, h: SCREEN_H, center: [0, SCREEN_Y, FRONT + 0.002] },
  topCorners: [
    [-0.42, TOP, FRONT + 0.01],
    [0.42, TOP, FRONT + 0.01],
  ],
  topLeftFront: [-W / 2, TOP - 0.005, FRONT + 0.001],
  garlandEnds: [
    [-0.4, SCREEN_Y - SCREEN_H / 2 - 0.022, FRONT + 0.012],
    [0.4, SCREEN_Y - SCREEN_H / 2 - 0.022, FRONT + 0.012],
  ],
  corner: [-0.3, TOP, Z],
};

const DOCK_CABLE: V3[] = [
  [0.3, 0.04, Z - 0.22],
  [0.36, 0.012, Z - 0.4],
  [0.55, 0.009, Z - 0.55],
  [0.9, 0.009, Z - 0.6],
];

const hhmm = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Dock() {
  return (
    <group>
      <RoundedBox args={[0.8, LIFT, 0.46]} radius={0.02} smoothness={3} position={[0, LIFT / 2, Z - 0.03]} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.74, 0.05, 0.05]} radius={0.012} smoothness={2} position={[0, LIFT + 0.02, FRONT + 0.02]} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.5, 0.62, 0.04]} radius={0.015} smoothness={2} position={[0, 0.36, Z - D / 2 - 0.05]} rotation={[-0.16, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.6} />
      </RoundedBox>
      <Cable points={DOCK_CABLE} />
    </group>
  );
}

function Stylus() {
  return (
    <group position={[0.05, LIFT + 0.011, FRONT + 0.1]} rotation={[0, 0.05, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.011, 0.011, 0.34, 12]} />
        <meshStandardMaterial color={BEIGE} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.185, 0]}>
        <coneGeometry args={[0.011, 0.03, 12]} />
        <meshStandardMaterial color="#2c2823" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function Tablet({ position }: { position: V3 }) {
  const { phase, setPhase, booted, poweredOn, lampOn } = useGame();
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);

  const standby = useMemo(() => [tabletStandbyTexture(false), tabletStandbyTexture(true)], []);
  const home = useMemo(() => tabletHomeScreen(), []);
  const homeKey = useRef("");
  const brand = useMemo(() => textLabelTexture("APRDTH 14", "40px 'Special Elite'", "#3b362d"), []);
  const screenMat = useRef<MeshStandardMaterial>(null);
  const led = useRef<MeshStandardMaterial>(null);
  const glow = useRef<PointLight>(null);
  const level = useRef(0);

  useFrame((state, dt) => {
    const m = screenMat.current;
    if (!m) return;
    const blink = Math.floor(state.clock.elapsedTime / 0.53) % 2 === 0;
    const awake = booted || poweredOn;
    const key = `${Math.floor(Date.now() / 60_000)}|${booted}`;
    if (awake && homeKey.current !== key) {
      homeKey.current = key;
      home.draw(hhmm(), fullDate(new Date()), !booted);
    }
    const map = awake ? home.texture : standby[blink ? 1 : 0];
    if (m.emissiveMap !== map) {
      m.emissiveMap = map;
      m.needsUpdate = true;
    }
    const dim = lampOn ? 1 : 0.7;
    const target = phase === "screen" ? (booted ? 1 : 0) : (phase === "title" ? 0.5 : hovered && interactive ? 1.7 : 1) * dim;
    level.current = MathUtils.damp(level.current, target, phase === "screen" ? 10 : 5, dt);
    m.emissiveIntensity = level.current;
    if (led.current) led.current.emissiveIntensity = phase === "title" ? 0.4 : 3;
    if (glow.current) glow.current.intensity = level.current * (lampOn ? 0.22 : 0.05);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    sfx.tap();
    setHovered(false);
    setPhase("screen");
  };

  return (
    <group
      position={position}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <Dock />
      <RoundedBox args={[W, H, D]} radius={0.035} smoothness={3} position={[0, LIFT + H / 2, Z]} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE} roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, SCREEN_Y, FRONT + 0.0005]}>
        <planeGeometry args={[SCREEN_W + 0.03, SCREEN_H + 0.03]} />
        <meshStandardMaterial color="#2a2722" roughness={0.9} />
      </mesh>
      <mesh position={[0, SCREEN_Y, FRONT + 0.002]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshStandardMaterial ref={screenMat} color="#030504" roughness={0.4} emissive="#ffffff" emissiveMap={standby[0]} emissiveIntensity={0} />
      </mesh>
      <mesh position={[-0.24, BEZEL_Y, FRONT + 0.001]}>
        <planeGeometry args={[0.3, 0.0375]} />
        <meshStandardMaterial map={brand} transparent roughness={0.6} />
      </mesh>
      <mesh position={[0, BEZEL_Y, FRONT + 0.006]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.034, 0.012, 24]} />
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.5} />
      </mesh>
      <mesh position={[0.34, BEZEL_Y, FRONT + 0.003]}>
        <boxGeometry args={[0.02, 0.01, 0.006]} />
        <meshStandardMaterial ref={led} color="#1b3" emissive="#2f6" emissiveIntensity={0.4} />
      </mesh>
      <pointLight ref={glow} position={[0, SCREEN_Y, FRONT + 0.6]} color="#3dff7f" intensity={0} distance={2.2} decay={2} />
      <Stylus />
    </group>
  );
}
