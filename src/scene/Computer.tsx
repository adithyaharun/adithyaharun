import { RoundedBox, useCursor } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AdditiveBlending, BackSide, MathUtils, MeshStandardMaterial, PointLight, Vector3 } from "three";
import { useGame } from "../lib/game";
import { HOLIDAY } from "../lib/holiday";
import { prefs } from "../lib/prefs";
import { sfx } from "../lib/sfx";
import type { V3 } from "./layout";
import type { Mount } from "./mount";
import { bulgedPlane, frustumGeometry } from "./parts";
import { BEIGE, BEIGE_DARK, CASE, Cable, DesktopCase, Keyboard, Mouse } from "./Peripherals";
import { desktopScreenTexture, glassTexture, screenTexture, stickyTexture, textLabelTexture } from "./textures";

const MON_Y = CASE.h + 0.06;
const MON_Z = 0.5;
const SCREEN_LOCAL_Y = 0.66;
const BULGE = 0.09;
const SCREEN_LOCAL_Z = 0.058 + BULGE;

// The right ketupat hangs over the usual top-right spot, so the note drops down the bezel.
const STICKY =
  HOLIDAY === "ramadan"
    ? { position: [0.555, 0.52, 0.073] as V3, tilt: 0.08 }
    : { position: [0.56, 1.05, 0.073] as V3, tilt: -0.14 };

const SCREEN = { w: 1.0, h: 0.75, center: [0, MON_Y + SCREEN_LOCAL_Y, MON_Z + SCREEN_LOCAL_Z] as V3 };

export const MONITOR_MOUNT: Mount = {
  screen: SCREEN,
  topCorners: [
    [-0.58, MON_Y + 1.16, MON_Z + 0.08],
    [0.58, MON_Y + 1.16, MON_Z + 0.08],
  ],
  topLeftFront: [-0.65, MON_Y + 1.15, MON_Z + 0.072],
  garlandEnds: [
    [-0.58, MON_Y + 0.268, MON_Z + 0.112],
    [0.58, MON_Y + 0.268, MON_Z + 0.112],
  ],
  corner: [-0.585, MON_Y + 1.1445, MON_Z],
};

const MOUSE_POS = new Vector3(1.05, 0, 1.3);
const MOUSE_ROT = Math.PI - 0.15;
const MOUSE_CABLE: [number, number, number][] = [
  [1.075, 0.028, 1.13],
  [1.09, 0.011, 1.02],
  [1.03, 0.009, 0.86],
  [0.97, 0.009, 0.74],
  [0.84, 0.012, 0.69],
  [0.66, 0.05, 0.66],
  [0.62, 0.06, 0.645],
];

function Monitor({ screenMat, initialMap }: { screenMat: RefObject<MeshStandardMaterial | null>; initialMap: MeshStandardMaterial["emissiveMap"] }) {
  const { phase } = useGame();
  const housing = useMemo(() => frustumGeometry(1.22, 1.08, 1.0, 0.55), []);
  const glass = useMemo(() => bulgedPlane(SCREEN.w, SCREEN.h, BULGE), []);
  const sticky = useMemo(() => stickyTexture(), []);
  const glassTex = useMemo(() => glassTexture(), []);
  const brand = useMemo(() => textLabelTexture("APRDTH 14", "40px 'Special Elite'", "#3b362d"), []);
  const shell = { color: BEIGE, roughness: 0.55 } as const;

  return (
    <group position={[0, MON_Y, MON_Z]}>
      <RoundedBox args={[0.14, 1.15, 0.14]} radius={0.025} smoothness={3} position={[-0.58, 0.575, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      <RoundedBox args={[0.14, 1.15, 0.14]} radius={0.025} smoothness={3} position={[0.58, 0.575, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      <RoundedBox args={[1.06, 0.1, 0.14]} radius={0.02} smoothness={3} position={[0, 1.1, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      <RoundedBox args={[1.06, 0.27, 0.14]} radius={0.02} smoothness={3} position={[0, 0.135, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...shell} />
      </RoundedBox>
      <mesh position={[0, 0.66, 0.055]}>
        <boxGeometry args={[1.03, 0.79, 0.03]} />
        <meshStandardMaterial color="#2a2722" roughness={0.9} side={BackSide} />
      </mesh>
      <mesh geometry={housing} position={[0, 0.57, -0.57]} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.6} />
      </mesh>
      {[-0.3, -0.15, 0, 0.15, 0.3].map((x) => (
        <mesh key={x} position={[x, 1.035, -0.45]} rotation={[-Math.PI / 2 + 0.06, 0, 0]}>
          <planeGeometry args={[0.1, 0.008]} />
          <meshStandardMaterial color="#4a443a" />
        </mesh>
      ))}

      <mesh geometry={glass} position={[0, SCREEN_LOCAL_Y, SCREEN_LOCAL_Z - BULGE]}>
        <meshStandardMaterial
          ref={screenMat}
          color="#030504"
          roughness={0.85}
          metalness={0}
          emissive="#ffffff"
          emissiveMap={initialMap}
          emissiveIntensity={0}
        />
      </mesh>
      <mesh geometry={glass} position={[0, SCREEN_LOCAL_Y, SCREEN_LOCAL_Z - BULGE + 0.003]}>
        <meshBasicMaterial map={glassTex} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>

      <mesh position={[-0.3, 0.135, 0.071]}>
        <planeGeometry args={[0.3, 0.0375]} />
        <meshStandardMaterial map={brand} transparent roughness={0.6} />
      </mesh>
      {[0.2, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.13, 0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.03, 0.03, 20]} />
          <meshStandardMaterial color="#2c2823" roughness={0.4} />
        </mesh>
      ))}
      <RoundedBox args={[0.08, 0.05, 0.02]} radius={0.006} smoothness={2} position={[0.44, 0.13, 0.075]} castShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0.44, 0.19, 0.072]}>
        <boxGeometry args={[0.02, 0.01, 0.006]} />
        <meshStandardMaterial color="#1b3" emissive="#2f6" emissiveIntensity={phase === "title" ? 0.4 : 3} />
      </mesh>

      <mesh position={STICKY.position} rotation={[0, 0, STICKY.tilt]} castShadow>
        <planeGeometry args={[0.2, 0.2]} />
        <meshStandardMaterial map={sticky} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Computer({ position }: { position: V3 }) {
  const { phase, setPhase, booted, lampOn } = useGame();
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);

  const tex = useMemo(() => [screenTexture(false), screenTexture(true)], []);
  const desktopTex = useMemo(
    () =>
      booted
        ? desktopScreenTexture({
            time: new Date().toLocaleTimeString("en-GB"),
            large: prefs.large,
          })
        : null,
    [booted, phase === "screen"],
  );
  useEffect(() => () => desktopTex?.dispose(), [desktopTex]);
  const screenMat = useRef<MeshStandardMaterial>(null);
  const glow = useRef<PointLight>(null);
  const level = useRef(0);

  useFrame((state, dt) => {
    const m = screenMat.current;
    if (!m) return;
    const blink = Math.floor(state.clock.elapsedTime / 0.53) % 2 === 0;
    const map = booted && desktopTex ? desktopTex : tex[blink ? 1 : 0];
    if (m.emissiveMap !== map) {
      m.emissiveMap = map;
      m.needsUpdate = true;
    }
    const dim = lampOn ? 1 : 0.7;
    const target = phase === "screen" ? (booted ? 1 : 0) : (phase === "title" ? 0.5 : hovered && interactive ? 1.7 : 1) * dim;
    level.current = MathUtils.damp(level.current, target, phase === "screen" ? 10 : 5, dt);
    m.emissiveIntensity = level.current;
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
      <DesktopCase phase={phase} />
      <mesh position={[0, CASE.h + 0.03, MON_Z - 0.45]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.06, 40]} />
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.6} />
      </mesh>
      <Monitor screenMat={screenMat} initialMap={tex[0]} />
      <pointLight ref={glow} position={[0, MON_Y + 0.3, 1.3]} color="#3dff7f" intensity={0} distance={2.4} decay={2} />

      <group position={[0, 0, 1.0]}>
        <Keyboard />
      </group>
      <Cable points={MOUSE_CABLE} />
      <group position={MOUSE_POS} rotation={[0, MOUSE_ROT, 0]}>
        <Mouse />
      </group>
    </group>
  );
}
