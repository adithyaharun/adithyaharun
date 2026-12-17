import { useCursor } from "@react-three/drei";
import type { ThreeElements, ThreeEvent } from "@react-three/fiber";
import { useMemo, useState, type ReactNode } from "react";
import { QuadraticBezierCurve3, TubeGeometry, Vector3 } from "three";
import { useGame } from "../../lib/game";
import type { Trigger } from "../../lib/holiday";
import { MONITOR_MOUNT } from "../Computer";
import { MOUNT } from "../mount";
import { markShadows, redraw } from "../frame";

export function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export type Pulse = { seen: number; k: number };

export const pulse = (trigger: Trigger): Pulse => ({ seen: trigger.count, k: 1 });

// Restarts at 0 whenever the trigger fires; 1 means idle. Runs at full frame rate while active.
export function advance(p: Pulse, trigger: Trigger, dt: number, duration: number) {
  if (p.seen !== trigger.count) {
    p.seen = trigger.count;
    p.k = 0;
  }
  p.k = Math.min(1, p.k + Math.min(dt, 0.1) / duration);
  if (p.k < 1) {
    markShadows();
    redraw();
  }
  return p.k;
}

export function Pickable({ onPick, children, ...props }: { onPick: () => void; children: (hot: boolean) => ReactNode } & Omit<ThreeElements["group"], "children">) {
  const { phase } = useGame();
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);
  return (
    <group
      {...props}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (interactive) onPick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {children(hovered && interactive)}
    </group>
  );
}

const ROPE = "#c9a56a";
// Item x offsets are authored for the monitor span and stretch to the active device.
const ITEM_SPAN = MONITOR_MOUNT.garlandEnds[1][0];

export function Garland({ items, children }: { items: { x: number; swing: number }[]; children: (i: number) => ReactNode }) {
  const { rope, hooks } = useMemo(() => {
    const [a, b] = MOUNT.garlandEnds.map((p) => new Vector3(...p));
    const mid = a.clone().lerp(b, 0.5).add(new Vector3(0, -0.09, 0));
    const curve = new QuadraticBezierCurve3(a, mid, b);
    return {
      rope: new TubeGeometry(curve, 48, 0.0045, 6, false),
      hooks: items.map((s) => curve.getPoint(0.5 + s.x / (2 * ITEM_SPAN))),
    };
  }, [items]);
  return (
    <group>
      <mesh geometry={rope}>
        <meshStandardMaterial color={ROPE} roughness={0.9} />
      </mesh>
      {MOUNT.garlandEnds.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0, -0.021]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.042, 8]} />
            <meshStandardMaterial color="#8a8a86" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.009, 8, 8]} />
            <meshStandardMaterial color={ROPE} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {items.map((s, i) => (
        <group key={s.x} position={hooks[i]} rotation={[0, 0, s.swing]}>
          {children(i)}
        </group>
      ))}
    </group>
  );
}

export const FUR = { color: "#f3efe6", emissive: "#3a3833", roughness: 1 } as const;
