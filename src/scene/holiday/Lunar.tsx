import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Mesh, Points, Vector3 } from "three";
import { FIREWORK_LAUNCHES, FIREWORK_RISE, fireworks } from "../../lib/holiday";
import { MOBILE } from "../../lib/viewport";
import type { Layout } from "../layout";
import { softDotTexture, hongbaoTexture } from "../textures";
import { advance, Garland, Pickable, pulse, rand } from "./shared";

const GOLD = { color: "#d9b048", metalness: 0.6, roughness: 0.35 } as const;
const LANTERNS = [-0.48, -0.29, -0.1, 0.1, 0.29, 0.48].map((x, i) => ({ x, swing: (i % 2 ? -1 : 1) * 0.05 }));

function Lanterns() {
  return (
    <Garland items={LANTERNS}>
      {() => (
        <group position={[0, -0.012, -0.004]}>
          <mesh position={[0, -0.006, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, -0.04, 0]} scale={[1, 0.85, 1]}>
            <sphereGeometry args={[0.036, 16, 12]} />
            <meshStandardMaterial color="#c8201c" emissive="#a01010" emissiveIntensity={0.7} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.074, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, -0.095, 0]}>
            <cylinderGeometry args={[0.004, 0.008, 0.032, 8]} />
            <meshStandardMaterial color="#e0b040" roughness={0.8} />
          </mesh>
        </group>
      )}
    </Garland>
  );
}

const SPARKS = 80;
const EXPLODE = 1.2;
const DURATION = FIREWORK_LAUNCHES[FIREWORK_LAUNCHES.length - 1] + FIREWORK_RISE + EXPLODE;
const TIP = new Vector3(0, 0.3, 0);
const BURST_AT = MOBILE
  ? [new Vector3(-0.1, 1.0, 0.05), new Vector3(0.12, 1.3, 0), new Vector3(0, 1.6, -0.05)]
  : [new Vector3(0.45, 1.05, 0.25), new Vector3(0.75, 1.35, 0.15), new Vector3(0.5, 1.65, 0.05)];
const BURSTS = [
  { at: BURST_AT[0], color: new Color("#ff5a3a"), radius: 0.3 },
  { at: BURST_AT[1], color: new Color("#ffd34a"), radius: 0.36 },
  { at: BURST_AT[2], color: new Color("#ff8ad0"), radius: 0.3 },
];

function Fireworks({ time }: { time: { t: number; on: boolean } }) {
  const points = useRef<Points>(null);
  const { geo, dirs } = useMemo(() => {
    const n = BURSTS.length * (SPARKS + 1);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new Float32BufferAttribute(new Float32Array(n * 3), 3));
    const r = rand(77);
    const d = Array.from({ length: SPARKS }, () => {
      const v = new Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
      return v.normalize().multiplyScalar(0.7 + r() * 0.3);
    });
    return { geo: g, dirs: d };
  }, []);
  const tmp = useMemo(() => new Vector3(), []);
  const spark = useMemo(() => softDotTexture(), []);

  useFrame(() => {
    const pts = points.current;
    if (!pts) return;
    pts.visible = time.on;
    if (!time.on) return;
    const pos = geo.getAttribute("position") as Float32BufferAttribute;
    const col = geo.getAttribute("color") as Float32BufferAttribute;
    BURSTS.forEach((b, bi) => {
      const base = bi * (SPARKS + 1);
      const local = time.t - FIREWORK_LAUNCHES[bi];
      const rising = local >= 0 && local < FIREWORK_RISE;
      const rise = local / FIREWORK_RISE;
      tmp.lerpVectors(TIP, b.at, 1 - (1 - Math.min(Math.max(rise, 0), 1)) ** 2);
      pos.setXYZ(base, tmp.x, tmp.y, tmp.z);
      const glow = rising ? 1.6 : 0;
      col.setXYZ(base, glow, glow * 0.85, glow * 0.6);
      const s = (local - FIREWORK_RISE) / EXPLODE;
      const live = s >= 0 && s < 1;
      const spread = b.radius * (1 - (1 - Math.max(s, 0)) ** 3);
      const fade = live ? 1.8 * (1 - s) ** 1.5 : 0;
      dirs.forEach((d, i) => {
        pos.setXYZ(base + 1 + i, b.at.x + d.x * spread, b.at.y + d.y * spread - 0.3 * Math.max(s, 0) ** 2, b.at.z + d.z * spread);
        const twinkle = fade * (0.75 + 0.25 * Math.sin(i * 12.9 + s * 40));
        col.setXYZ(base + 1 + i, b.color.r * twinkle, b.color.g * twinkle, b.color.b * twinkle);
      });
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <points ref={points} geometry={geo} visible={false} frustumCulled={false}>
      <pointsMaterial map={spark} size={0.06} vertexColors transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </points>
  );
}

function FireworkCandle() {
  const flame = useRef<Mesh>(null);
  const time = useRef(0);
  const show = useRef({ t: 0, on: false }).current;
  const p = useRef(pulse(fireworks)).current;

  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    const k = advance(p, fireworks, dt, DURATION);
    show.on = k < 1;
    show.t = k * DURATION;
    if (flame.current) {
      const flare = show.on && show.t < 0.4 ? 1.8 : 1;
      flame.current.scale.set(1, (0.9 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7)) * flare, 1);
    }
  });

  return (
    <>
      <Pickable onPick={fireworks.fire}>
        {(hot) => (
          <>
            <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.075, 0.085, 0.024, 24]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.24, 20]} />
              <meshStandardMaterial color="#c8201c" emissive="#5a0808" emissiveIntensity={hot ? 1.2 : 0.4} roughness={0.5} />
            </mesh>
            {[0.06, 0.14, 0.22].map((y) => (
              <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.037, 0.004, 6, 24]} />
                <meshStandardMaterial {...GOLD} />
              </mesh>
            ))}
            <mesh position={[0, 0.27, 0]}>
              <cylinderGeometry args={[0.002, 0.002, 0.02, 4]} />
              <meshStandardMaterial color="#1a1410" />
            </mesh>
            <mesh ref={flame} position={[0, 0.295, 0]}>
              <coneGeometry args={[0.012, 0.04, 10]} />
              <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={3} toneMapped={false} />
            </mesh>
          </>
        )}
      </Pickable>
      <Fireworks time={show} />
    </>
  );
}

function Envelopes() {
  const tex = useMemo(() => hongbaoTexture(), []);
  return (
    <group rotation={[0, 0.3, 0]}>
      {[
        [-0.08, 0.004, 0.02, 0.35],
        [0.02, 0.009, -0.02, -0.1],
        [0.1, 0.014, 0.04, 0.2],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, r]} castShadow receiveShadow>
          <boxGeometry args={[0.11, 0.17, 0.004]} />
          <meshStandardMaterial attach="material-4" map={tex} roughness={0.6} />
          <meshStandardMaterial attach="material-0" color="#9a1216" />
          <meshStandardMaterial attach="material-1" color="#9a1216" />
          <meshStandardMaterial attach="material-2" color="#9a1216" />
          <meshStandardMaterial attach="material-3" color="#9a1216" />
          <meshStandardMaterial attach="material-5" color="#9a1216" />
        </mesh>
      ))}
    </group>
  );
}

function Oranges() {
  return (
    <group>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.024, 32]} />
        <meshStandardMaterial color="#c8201c" roughness={0.4} metalness={0.1} />
      </mesh>
      {[
        [-0.06, 0.07, 0.02],
        [0.06, 0.07, -0.03],
        [0.0, 0.07, 0.07],
        [0.0, 0.14, 0.01],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh scale={[1, 0.9, 1]} castShadow>
            <sphereGeometry args={[0.055, 20, 16]} />
            <meshStandardMaterial color="#f08a1c" roughness={0.55} />
          </mesh>
          <mesh position={[0.012, 0.05, 0]} rotation={[0, 0, -0.6]} scale={[1, 0.3, 0.6]}>
            <sphereGeometry args={[0.02, 8, 6]} />
            <meshStandardMaterial color="#2f6b2a" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Lunar({ layout }: { layout: Layout }) {
  return (
    <>
      <group position={layout.computer}>
        <Lanterns />
      </group>
      <group position={layout.deskFront}>
        <Envelopes />
      </group>
      <group position={layout.deskRight}>
        <Oranges />
      </group>
      <group position={layout.deskSpot}>
        <FireworkCandle />
      </group>
    </>
  );
}
