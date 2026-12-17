import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, Group, MeshStandardMaterial } from "three";
import { eggs } from "../../lib/holiday";
import type { Layout } from "../layout";
import { MOUNT } from "../mount";
import { markShadows, redraw } from "../frame";
import { patternTexture, wickerTexture, type SockPattern } from "../textures";
import { Garland, Pickable } from "./shared";

const EGG_STYLES: { pattern: SockPattern; base: string; accent: string }[] = [
  { pattern: "stripes", base: "#f4b6c2", accent: "#fff4d6" },
  { pattern: "dots", base: "#a9d8f0", accent: "#ffffff" },
  { pattern: "zigzag", base: "#c9e7a0", accent: "#6d8f3a" },
  { pattern: "stars", base: "#d9c2f0", accent: "#f2cf63" },
  { pattern: "checks", base: "#ffe08a", accent: "#e88a5a" },
  { pattern: "dots", base: "#f6c9a8", accent: "#c0504a" },
  { pattern: "stripes", base: "#b8e6d6", accent: "#4a9a8a" },
  { pattern: "zigzag", base: "#ffd1dc", accent: "#c04f7a" },
];

const EGG_R = 0.042;

function Egg({ style, tilt = 0 }: { style: number; tilt?: number }) {
  const tex = useMemo(() => {
    const s = EGG_STYLES[style % EGG_STYLES.length];
    return patternTexture(s.pattern, s.base, s.accent);
  }, [style]);
  return (
    <mesh position={[0, EGG_R * 1.3, 0]} rotation={[0, 0, tilt]} scale={[1, 1.3, 1]} castShadow receiveShadow>
      <sphereGeometry args={[EGG_R, 24, 16]} />
      <meshStandardMaterial map={tex} roughness={0.4} />
    </mesh>
  );
}

const FOUND_WOBBLE = 0.9;

function HiddenEgg({ index, position }: { index: number; position: Layout["eggs"][number] }) {
  const body = useRef<Group>(null);
  const shown = useRef(0);
  const glow = useMemo(() => new MeshStandardMaterial({ color: "#fff6c8", emissive: "#ffe08a", emissiveIntensity: 0, transparent: true, opacity: 0 }), []);

  useFrame((_, dt) => {
    if (!eggs.found.has(index) || shown.current >= 1) return;
    const k = (shown.current = Math.min(1, shown.current + Math.min(dt, 0.1) / FOUND_WOBBLE));
    if (body.current) body.current.rotation.z = Math.sin(k * Math.PI * 6) * 0.25 * (1 - k);
    glow.opacity = 0.5 * Math.sin(k * Math.PI);
    glow.emissiveIntensity = 3 * Math.sin(k * Math.PI);
    markShadows();
    redraw();
  });

  return (
    <Pickable
      onPick={() => {
        eggs.find(index);
        redraw();
      }}
      position={position}
      rotation={[0, index * 1.3, 0]}
      scale={1.5}
    >
      {() => (
        <group ref={body}>
          <Egg style={index} tilt={0.5 - (index % 3) * 0.35} />
          <mesh position={[0, EGG_R * 1.3, 0]} material={glow} scale={[1.5, 1.9, 1.5]}>
            <sphereGeometry args={[EGG_R, 16, 12]} />
          </mesh>
        </group>
      )}
    </Pickable>
  );
}

function Basket() {
  const wicker = useMemo(() => wickerTexture(), []);
  return (
    <group rotation={[0, 0.4, 0]}>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.12, 0.12, 32, 1, true]} />
        <meshStandardMaterial map={wicker} roughness={0.9} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.12, 32]} />
        <meshStandardMaterial color="#6a4520" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.012, 8, 40]} />
        <meshStandardMaterial color="#9a6a34" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <torusGeometry args={[0.15, 0.011, 8, 32, Math.PI]} />
        <meshStandardMaterial color="#9a6a34" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.142, 32]} />
        <meshStandardMaterial color="#8fc45a" roughness={1} />
      </mesh>
      {[
        [-0.06, 0.07, 0.03, 0.4],
        [0.05, 0.075, -0.03, -0.3],
        [0.01, 0.07, 0.07, 0.1],
        [-0.02, 0.07, -0.07, -0.5],
      ].map(([x, y, z, t], i) => (
        <group key={i} position={[x, y, z]}>
          <Egg style={i + 5} tilt={t} />
        </group>
      ))}
    </group>
  );
}

const BUNTING = [-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48].map((x, i) => ({ x, swing: (i % 2 ? 1 : -1) * 0.08 }));

function EggBunting() {
  return (
    <Garland items={BUNTING}>
      {(i) => (
        <group position={[0, -0.006, -0.004]}>
          <mesh position={[0, -0.012, 0]}>
            <cylinderGeometry args={[0.0012, 0.0012, 0.024, 4]} />
            <meshStandardMaterial color="#f3efe6" />
          </mesh>
          <group position={[0, -0.075, 0]} scale={0.75}>
            <Egg style={i + 1} />
          </group>
        </group>
      )}
    </Garland>
  );
}

function BunnyEars() {
  const pink = { color: "#f4b6c2", roughness: 0.8 } as const;
  const fur = { color: "#f3efe6", roughness: 1 } as const;
  return (
    <group rotation={[0.12, 0.3, 0.1]}>
      <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.07, 0.008, 8, 32, Math.PI]} />
        <meshStandardMaterial color="#f4b6c2" roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.035, 0.02, 0]} rotation={[0, 0, s * -0.18 + (s > 0 ? -0.35 : 0)]}>
          <mesh position={[0, 0.09, 0]} scale={[0.32, 1, 0.12]} castShadow>
            <sphereGeometry args={[0.09, 16, 12]} />
            <meshStandardMaterial {...fur} />
          </mesh>
          <mesh position={[0, 0.09, 0.009]} scale={[0.18, 0.75, 0.05]}>
            <sphereGeometry args={[0.09, 16, 12]} />
            <meshStandardMaterial {...pink} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const TULIPS: { at: [number, number, number]; color: string; lean: number }[] = [
  { at: [0, 0, 0], color: "#e8506a", lean: 0 },
  { at: [-0.03, 0, 0.02], color: "#f2c230", lean: -0.25 },
  { at: [0.03, 0, -0.01], color: "#b78ae0", lean: 0.22 },
];

function Tulips() {
  return (
    <group>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.07, 0.05, 0.1, 20]} />
        <meshStandardMaterial color="#c8784a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.064, 20]} />
        <meshStandardMaterial color="#3a2414" roughness={1} />
      </mesh>
      {TULIPS.map((t) => (
        <group key={t.color} position={[t.at[0], 0.095, t.at[2]]} rotation={[0, 0, t.lean]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.004, 0.005, 0.2, 6]} />
            <meshStandardMaterial color="#4f8a3a" />
          </mesh>
          <mesh position={[0.012, 0.06, 0]} rotation={[0, 0, -0.5]} scale={[0.25, 1, 0.08]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color="#4f8a3a" side={DoubleSide} />
          </mesh>
          <mesh position={[0, 0.215, 0]} scale={[1, 1.3, 1]} castShadow>
            <sphereGeometry args={[0.024, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color={t.color} roughness={0.5} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Chick() {
  return (
    <group rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.035, 0]} scale={[1, 0.9, 1.1]} castShadow>
        <sphereGeometry args={[0.04, 16, 12]} />
        <meshStandardMaterial color="#f7d64a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.085, 0.01]} castShadow>
        <sphereGeometry args={[0.027, 16, 12]} />
        <meshStandardMaterial color="#f7d64a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.083, 0.038]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.007, 0.016, 6]} />
        <meshStandardMaterial color="#ef8a1a" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.011, 0.092, 0.03]}>
          <sphereGeometry args={[0.0035, 6, 4]} />
          <meshStandardMaterial color="#141210" />
        </mesh>
      ))}
    </group>
  );
}

function ChocolateBunny() {
  const choc = { color: "#4a2a16", roughness: 0.3, metalness: 0.15 } as const;
  return (
    <group rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.1, 0]} scale={[1, 1.25, 0.85]} castShadow receiveShadow>
        <sphereGeometry args={[0.08, 24, 18]} />
        <meshStandardMaterial {...choc} />
      </mesh>
      <mesh position={[0, 0.235, 0.01]} castShadow>
        <sphereGeometry args={[0.055, 24, 18]} />
        <meshStandardMaterial {...choc} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.025, 0.32, 0]} rotation={[0, 0, s * -0.18]} scale={[0.35, 1.3, 0.25]} castShadow>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial {...choc} />
        </mesh>
      ))}
      <mesh position={[0, 0.18, 0.02]} rotation={[Math.PI / 2 - 0.2, 0, 0]}>
        <torusGeometry args={[0.052, 0.008, 8, 24]} />
        <meshStandardMaterial color="#d9b048" metalness={0.7} roughness={0.3} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.02, 0.245, 0.058]}>
          <sphereGeometry args={[0.006, 8, 6]} />
          <meshStandardMaterial color="#f3efe6" />
        </mesh>
      ))}
    </group>
  );
}

export function Easter({ layout }: { layout: Layout }) {
  return (
    <>
      <group position={layout.computer}>
        <EggBunting />
      </group>
      <group position={layout.computer}>
        <group position={MOUNT.corner}>
          <BunnyEars />
        </group>
      </group>
      <group position={layout.deskFront}>
        <Basket />
        <group position={[0.22, 0, 0.05]}>
          <Chick />
        </group>
      </group>
      <group position={layout.deskSpot}>
        <Tulips />
      </group>
      <group position={layout.deskRight}>
        <ChocolateBunny />
      </group>
      {layout.eggs.map((p, i) => (
        <HiddenEgg key={i} index={i} position={p} />
      ))}
    </>
  );
}
