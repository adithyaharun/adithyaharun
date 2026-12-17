import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Shape, SphereGeometry, Vector2 } from "three";
import { drum, glow } from "../../lib/holiday";
import { MOUNT } from "../mount";
import type { Layout } from "../layout";
import { ketupatTexture } from "../textures";
import { advance, Pickable, pulse, rand } from "./shared";

// A sphere pushed toward a cube gives the puffy, rounded-edge pillow shape of a woven ketupat.
function ketupatGeometry() {
  const g = new SphereGeometry(1, 40, 30);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const shape = (v: number) => Math.sign(v) * Math.abs(v) ** 0.45;
    pos.setXYZ(i, shape(pos.getX(i)), shape(pos.getY(i)), shape(pos.getZ(i)));
  }
  g.computeVertexNormals();
  return g;
}

const KETUPAT_SIZE = 0.085;

function Ketupat({ swing }: { swing: number }) {
  const tex = useMemo(() => ketupatTexture(), []);
  const geo = useMemo(() => ketupatGeometry(), []);
  const drop = 0.05 + KETUPAT_SIZE * Math.SQRT2;
  return (
    <group rotation={[0, 0, swing]}>
      <mesh position={[0, -0.025, 0]}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.05, 4]} />
        <meshStandardMaterial color="#5f7d2a" />
      </mesh>
      <mesh geometry={geo} position={[0, -drop, 0]} rotation={[0, 0, Math.PI / 4]} scale={[KETUPAT_SIZE, KETUPAT_SIZE, KETUPAT_SIZE * 0.6]} castShadow>
        <meshStandardMaterial map={tex} roughness={0.75} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.02, -drop * 2 + 0.02, KETUPAT_SIZE * 0.45]} rotation={[0, 0, s * 0.12]}>
          <planeGeometry args={[0.016, 0.13]} />
          <meshStandardMaterial color="#8fb04a" side={DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function crescentGeometry(R: number, r: number, d: number, depth: number) {
  const x = (R * R - r * r + d * d) / (2 * d);
  const y = Math.sqrt(R * R - x * x);
  const a = Math.atan2(y, x);
  const b = Math.atan2(y, x - d);
  const s = new Shape();
  s.absarc(0, 0, R, a, Math.PI * 2 - a, false);
  s.absarc(d, 0, r, -b, b, true);
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
  g.center();
  return g;
}

const GLOW_DURATION = 1.6;
const WALL = { color: "#e8dcc0", roughness: 0.75 } as const;

function Finial({ moon, size = 1 }: { moon: ExtrudeGeometry; size?: number }) {
  return (
    <group scale={size}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.06, 6]} />
        <meshStandardMaterial color="#d9b048" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh geometry={moon} position={[0, 0.075, 0]} rotation={[0, 0, Math.PI / 2]}>
        <meshStandardMaterial color="#f2cf63" emissive="#ffc04a" emissiveIntensity={1.4} metalness={0.4} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Mosque() {
  const moon = useMemo(() => crescentGeometry(0.03, 0.025, 0.014, 0.006), []);
  const dome = useMemo(
    () => new LatheGeometry(Array.from({ length: 12 }, (_, i) => new Vector2(0.1 * Math.sin((i / 11) * Math.PI * 0.55 + Math.PI * 0.45) * (1 - (i / 11) ** 3 * 0.9), (i / 11) * 0.13)), 32),
    [],
  );
  const windows = useMemo(() => new MeshStandardMaterial({ color: "#2a1a08", emissive: "#ffb347", emissiveIntensity: 1.1 }), []);
  const time = useRef(0);
  const p = useRef(pulse(glow)).current;

  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    const k = advance(p, glow, dt, GLOW_DURATION);
    windows.emissiveIntensity = k < 1 ? 1.1 + 3 * Math.sin(k * Math.PI) : 1.0 + 0.15 * Math.sin(t * 1.3);
  });

  return (
    <Pickable onPick={glow.fire} rotation={[0, 0.35, 0]}>
      {(hot) => (
        <>
          <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.14, 0.22]} />
            <meshStandardMaterial {...WALL} emissive={hot ? "#3a2a10" : "#000"} />
          </mesh>
          {[-0.09, 0, 0.09].map((x) => (
            <group key={x} position={[x, 0.065, 0.111]}>
              <mesh material={windows}>
                <planeGeometry args={[0.04, 0.06]} />
              </mesh>
              <mesh material={windows} position={[0, 0.03, 0]}>
                <circleGeometry args={[0.02, 12, 0, Math.PI]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.155, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 24]} />
            <meshStandardMaterial {...WALL} />
          </mesh>
          <mesh geometry={dome} position={[0, 0.17, 0]} castShadow>
            <meshStandardMaterial color="#2f7a4a" roughness={0.35} metalness={0.3} />
          </mesh>
          <group position={[0, 0.3, 0]}>
            <Finial moon={moon} />
          </group>
          <group position={[0.18, 0, -0.06]}>
            <mesh position={[0, 0.16, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.026, 0.32, 12]} />
              <meshStandardMaterial {...WALL} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <cylinderGeometry args={[0.034, 0.034, 0.012, 12]} />
              <meshStandardMaterial color="#2f7a4a" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.33, 0]} castShadow>
              <coneGeometry args={[0.026, 0.06, 12]} />
              <meshStandardMaterial color="#2f7a4a" roughness={0.35} metalness={0.3} />
            </mesh>
            <group position={[0, 0.36, 0]}>
              <Finial moon={moon} size={0.6} />
            </group>
          </group>
        </>
      )}
    </Pickable>
  );
}

const DRUM_DURATION = 1.25;
const BEATS = [0, 0.26, 0.51, 0.66, 0.8];
const DRUM_LEN = 0.3;
const DRUM_R = 0.11;
const WOOD = { color: "#5a3418", roughness: 0.7 } as const;

function Bedug() {
  const barrel = useMemo(
    () =>
      new LatheGeometry(
        [
          [DRUM_R, -DRUM_LEN / 2],
          [DRUM_R * 1.1, -DRUM_LEN / 4],
          [DRUM_R * 1.14, 0],
          [DRUM_R * 1.1, DRUM_LEN / 4],
          [DRUM_R, DRUM_LEN / 2],
        ].map(([x, y]) => new Vector2(x, y)),
        32,
      ),
    [],
  );
  const body = useRef<Group>(null);
  const skins = useRef<(Mesh | null)[]>([]);
  const p = useRef(pulse(drum)).current;
  const pegs = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);

  useFrame((_, dt) => {
    const k = advance(p, drum, dt, DRUM_DURATION);
    const since = k < 1 ? Math.min(...BEATS.map((b) => (k >= b ? k - b : 9))) : 9;
    const hit = Math.max(0, 1 - since / 0.12);
    if (body.current) body.current.position.y = 0.2 + hit * 0.006;
    skins.current.forEach((s) => s?.scale.setScalar(1 + hit * 0.05));
  });

  return (
    <Pickable onPick={drum.fire} rotation={[0, -0.45, 0]}>
      {(hot) => (
        <>
          {[-0.09, 0.09].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[0, 0.055, s * 0.07]} rotation={[s * 0.35, 0, 0]} castShadow>
                  <boxGeometry args={[0.02, 0.12, 0.02]} />
                  <meshStandardMaterial {...WOOD} />
                </mesh>
              ))}
              <mesh position={[0, 0.105, 0]} castShadow>
                <boxGeometry args={[0.024, 0.02, 0.15]} />
                <meshStandardMaterial {...WOOD} />
              </mesh>
            </group>
          ))}
          <group ref={body} position={[0, 0.2, 0]}>
            <mesh geometry={barrel} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
              <meshStandardMaterial color="#8a5428" emissive="#2a1206" emissiveIntensity={hot ? 1 : 0} roughness={0.5} side={DoubleSide} />
            </mesh>
            {[-1, 1].map((s, i) => (
              <group key={s} position={[(s * DRUM_LEN) / 2, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
                <mesh ref={(m) => void (skins.current[i] = m)} position={[0, 0, 0.002]}>
                  <circleGeometry args={[DRUM_R * 0.97, 32]} />
                  <meshStandardMaterial color="#e6d4b0" roughness={0.9} />
                </mesh>
                <mesh>
                  <torusGeometry args={[DRUM_R, 0.007, 6, 32]} />
                  <meshStandardMaterial {...WOOD} />
                </mesh>
                {pegs.map((a) => (
                  <mesh key={a} position={[Math.cos(a) * DRUM_R * 1.04, Math.sin(a) * DRUM_R * 1.04, -0.012]}>
                    <sphereGeometry args={[0.006, 6, 4]} />
                    <meshStandardMaterial color="#e8dcc0" roughness={0.6} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
          <group position={[0.21, 0.01, 0.06]} rotation={[0, 0.4, 1.25]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.2, 8]} />
              <meshStandardMaterial {...WOOD} />
            </mesh>
            <mesh position={[0, 0.105, 0]} castShadow>
              <sphereGeometry args={[0.02, 12, 10]} />
              <meshStandardMaterial color="#e6d4b0" roughness={0.8} />
            </mesh>
          </group>
        </>
      )}
    </Pickable>
  );
}

function Dates() {
  const dates = useMemo(() => {
    const r = rand(9);
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + r();
      const d = i === 0 ? 0 : 0.045 + r() * 0.03;
      return { pos: [Math.cos(a) * d, 0.03 + (i === 0 ? 0.012 : 0), Math.sin(a) * d] as [number, number, number], rot: r() * Math.PI };
    });
  }, []);
  return (
    <group>
      <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.1, 0.02, 32]} />
        <meshStandardMaterial color="#efe9dc" roughness={0.3} />
      </mesh>
      {dates.map((d, i) => (
        <mesh key={i} position={d.pos} rotation={[0, d.rot, 0]} scale={[1.6, 0.85, 0.85]} castShadow>
          <sphereGeometry args={[0.016, 12, 8]} />
          <meshStandardMaterial color="#3e1a0c" roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

export function Ramadan({ layout }: { layout: Layout }) {
  return (
    <>
      <group position={layout.computer}>
        {MOUNT.topCorners.map((p, i) => (
          <group key={i} position={p}>
            <Ketupat swing={i ? -0.06 : 0.06} />
          </group>
        ))}
      </group>
      <group position={layout.deskSpot}>
        <Mosque />
      </group>
      <group position={layout.deskFront}>
        <Bedug />
      </group>
      <group position={layout.deskRight}>
        <Dates />
      </group>
    </>
  );
}
