import { useCursor } from "@react-three/drei";
import { type ThreeEvent } from "@react-three/fiber";
import { animate } from "animejs";
import { markShadows, redraw } from "./frame";
import { useMemo, useRef, useState } from "react";
import { Group } from "three";
import { useGame } from "../lib/game";
import type { V3 } from "./layout";
import { profileGeometry } from "./Peripherals";

const W = 0.22;
const FRONT_BOTTOM: [number, number] = [0.13, 0.07];
const FRONT_TOP: [number, number] = [0.06, 0.5];
const LEAN = Math.atan((FRONT_BOTTOM[0] - FRONT_TOP[0]) / (FRONT_TOP[1] - FRONT_BOTTOM[1]));
const BEVEL = 0.012;

const frontAt = (y: number) =>
  FRONT_BOTTOM[0] - ((y - FRONT_BOTTOM[1]) / (FRONT_TOP[1] - FRONT_BOTTOM[1])) * (FRONT_BOTTOM[0] - FRONT_TOP[0]) + BEVEL;

export function Speaker({ position, rotY }: { position: V3; rotY: number }) {
  const { phase, muted, toggleMuted } = useGame();
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);
  const body = useRef<Group>(null);
  const shell = useMemo(
    () =>
      profileGeometry(
        [
          [0.13, 0],
          FRONT_BOTTOM,
          FRONT_TOP,
          [-0.13, 0.5],
          [-0.13, 0],
        ],
        W,
        BEVEL,
      ),
    [],
  );
  const slots = useMemo(() => Array.from({ length: 15 }, (_, i) => 0.2 + i * 0.019), []);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    toggleMuted();
    if (body.current) animate(body.current.scale, { y: [0.95, 1], x: [1.03, 1], z: [1.03, 1], duration: 380, ease: "outElastic(1, .5)", onUpdate: () => (markShadows(), redraw()) });
  };

  return (
    <group
      position={position}
      rotation={[0, rotY, 0]}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <group ref={body}>
        <mesh geometry={shell} castShadow>
          <meshStandardMaterial color={hovered && interactive ? "#ddd5bf" : "#cbc2aa"} roughness={0.55} />
        </mesh>
        {slots.map((y) => (
          <mesh key={y} position={[0, y, frontAt(y) + 0.001]} rotation={[-LEAN, 0, 0]}>
            <planeGeometry args={[W - 0.06, 0.007]} />
            <meshStandardMaterial color="#1e1b17" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0.04, 0.12, frontAt(0.12) + 0.012]} rotation={[Math.PI / 2 - LEAN, 0, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.034, 0.025, 24]} />
          <meshStandardMaterial color={hovered && interactive ? "#3a352d" : "#2a2620"} roughness={0.45} />
        </mesh>
        <mesh position={[0.04, 0.12, frontAt(0.12) + 0.026]} rotation={[-LEAN, 0, 0]}>
          <boxGeometry args={[0.006, 0.026, 0.004]} />
          <meshStandardMaterial color="#cbc2aa" />
        </mesh>
        <mesh position={[-0.05, 0.12, frontAt(0.12) + 0.003]} rotation={[-LEAN, 0, 0]}>
          <boxGeometry args={[0.02, 0.012, 0.006]} />
          <meshStandardMaterial
            color={muted ? "#401010" : "#1b3"}
            emissive={muted ? "#ff2a1a" : "#2f6"}
            emissiveIntensity={muted ? 0.8 : hovered && interactive ? 4 : 2.5}
          />
        </mesh>
      </group>
    </group>
  );
}
