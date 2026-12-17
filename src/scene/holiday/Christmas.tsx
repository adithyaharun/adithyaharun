import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CatmullRomCurve3, ConeGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, TubeGeometry, Vector3 } from "three";
import { jingle } from "../../lib/holiday";
import type { Layout } from "../layout";
import { MOUNT } from "../mount";
import { sockTexture, type SockPattern } from "../textures";
import { advance, FUR, Garland, Pickable, pulse } from "./shared";

const TIERS = [
  { y: 0.27, h: 0.3, r: 0.24, n: 7 },
  { y: 0.43, h: 0.26, r: 0.18, n: 5 },
  { y: 0.57, h: 0.22, r: 0.12, n: 3 },
];
const BAUBLES = ["#c8302a", "#e0b040", "#3a6fd0"];

function starGeometry(outer: number, inner: number, depth: number) {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  g.center();
  return g;
}

const JINGLE_DURATION = 1.4;

function Tree() {
  const mats = useMemo(
    () => BAUBLES.map((c) => new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: 0.3, metalness: 0.4 })),
    [],
  );
  const star = useMemo(() => starGeometry(0.06, 0.026, 0.014), []);
  const baubles = useMemo(
    () =>
      TIERS.flatMap((t, k) =>
        Array.from({ length: t.n }, (_, i) => {
          const a = (i / t.n) * Math.PI * 2 + k;
          const r = t.r * 0.82;
          return { pos: [Math.cos(a) * r, t.y - t.h / 2 + 0.05, Math.sin(a) * r] as [number, number, number], mat: (i + k) % BAUBLES.length };
        }),
      ),
    [],
  );
  const body = useRef<Group>(null);
  const starMesh = useRef<Mesh>(null);
  const hot = useRef(false);
  const time = useRef(0);
  const p = useRef(pulse(jingle)).current;

  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    const k = advance(p, jingle, dt, JINGLE_DURATION);
    const active = k < 1;
    mats.forEach((m, i) => {
      m.emissiveIntensity = active ? (Math.floor(k * 14) % BAUBLES.length === i ? 3 : 0.3) : 0.5 + 0.9 * Math.max(0, Math.sin(t * 1.4 + i * 2.1));
    });
    if (body.current) body.current.rotation.z = active ? Math.sin(k * Math.PI * 6) * 0.06 * (1 - k) : 0;
    if (starMesh.current) {
      starMesh.current.rotation.y = (active ? 1 - (1 - k) ** 3 : 1) * Math.PI * 4;
      (starMesh.current.material as MeshStandardMaterial).emissiveIntensity = active ? 2.2 + 3 * (1 - k) : hot.current ? 3.2 : 2.2;
    }
  });

  return (
    <Pickable onPick={jingle.fire}>
      {(isHot) => {
        hot.current = isHot;
        return (
          <group ref={body}>
            <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.1, 0.08, 0.08, 20]} />
              <meshStandardMaterial color="#6b3a22" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <cylinderGeometry args={[0.025, 0.03, 0.08, 10]} />
              <meshStandardMaterial color="#3b2414" roughness={0.9} />
            </mesh>
            {TIERS.map((t) => (
              <mesh key={t.y} position={[0, t.y, 0]} castShadow receiveShadow>
                <coneGeometry args={[t.r, t.h, 10]} />
                <meshStandardMaterial color="#2a6338" emissive="#0c2a14" emissiveIntensity={0.8} roughness={0.85} flatShading />
              </mesh>
            ))}
            {baubles.map((b, i) => (
              <mesh key={i} position={b.pos} material={mats[b.mat]}>
                <sphereGeometry args={[0.02, 10, 10]} />
              </mesh>
            ))}
            <mesh ref={starMesh} geometry={star} position={[0, 0.735, 0]}>
              <meshStandardMaterial color="#f2cf63" emissive="#ffc84a" emissiveIntensity={2.2} metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        );
      }}
    </Pickable>
  );
}

const HAT_H = 0.3;

function SantaHat() {
  const { geo, tip } = useMemo(() => {
    const g = new ConeGeometry(0.12, HAT_H, 24, 12, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + HAT_H / 2) / HAT_H;
      pos.setX(i, pos.getX(i) - 0.2 * t * t);
      pos.setY(i, pos.getY(i) - 0.15 * t * t * t);
    }
    g.computeVertexNormals();
    return { geo: g, tip: [-0.2, HAT_H / 2 - 0.15, 0] as [number, number, number] };
  }, []);
  return (
    <group rotation={[0.18, 0.3, 0.2]}>
      <mesh geometry={geo} position={[0, HAT_H / 2 + 0.02, 0]} castShadow>
        <meshStandardMaterial color="#b3201c" emissive="#2a0504" roughness={0.9} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.12, 0.032, 10, 32]} />
        <meshStandardMaterial {...FUR} />
      </mesh>
      <mesh position={[tip[0], tip[1] + HAT_H / 2 + 0.02, tip[2]]} castShadow>
        <sphereGeometry args={[0.04, 14, 14]} />
        <meshStandardMaterial {...FUR} />
      </mesh>
    </group>
  );
}

function stockingGeometry() {
  const s = new Shape();
  s.moveTo(-0.024, 0);
  s.lineTo(0.024, 0);
  s.lineTo(0.024, -0.07);
  s.quadraticCurveTo(0.026, -0.1, 0, -0.1);
  s.lineTo(-0.045, -0.1);
  s.quadraticCurveTo(-0.066, -0.1, -0.066, -0.083);
  s.quadraticCurveTo(-0.066, -0.068, -0.045, -0.066);
  s.lineTo(-0.024, -0.062);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
}

const SOCKS: { x: number; pattern: SockPattern; base: string; accent: string; loop: string; swing: number }[] = [
  { x: -0.49, pattern: "zigzag", base: "#a51f1b", accent: "#f3efe6", loop: "#7d1612", swing: 0.06 },
  { x: -0.29, pattern: "snowflake", base: "#2d5fa8", accent: "#f3efe6", loop: "#203a6a", swing: -0.04 },
  { x: -0.09, pattern: "dots", base: "#2a9a8a", accent: "#f2cf63", loop: "#1d6b60", swing: 0.05 },
  { x: 0.11, pattern: "stripes", base: "#2f7a3a", accent: "#c8302a", loop: "#1a3f22", swing: -0.06 },
  { x: 0.31, pattern: "stars", base: "#3a4466", accent: "#f2cf63", loop: "#262d45", swing: 0.04 },
  { x: 0.51, pattern: "checks", base: "#b3201c", accent: "#1c1814", loop: "#7d1612", swing: -0.05 },
];

function Stockings() {
  const sock = useMemo(() => stockingGeometry(), []);
  const patterns = useMemo(() => SOCKS.map((s) => sockTexture(s.pattern, s.base, s.accent)), []);
  return (
    <Garland items={SOCKS}>
      {(i) => (
        <>
          <mesh position={[0, -0.01, -0.004]}>
            <torusGeometry args={[0.011, 0.0025, 6, 16]} />
            <meshStandardMaterial color={SOCKS[i].loop} roughness={0.8} />
          </mesh>
          <group position={[0, -0.026, -0.006]} scale={0.95}>
            <mesh position={[0, -0.006, 0]}>
              <boxGeometry args={[0.058, 0.022, 0.024]} />
              <meshStandardMaterial {...FUR} />
            </mesh>
            <mesh geometry={sock} position={[0, -0.014, -0.006]}>
              <meshStandardMaterial map={patterns[i]} roughness={0.85} />
            </mesh>
          </group>
        </>
      )}
    </Garland>
  );
}

function Gift() {
  const gold = { color: "#d9b048", metalness: 0.5, roughness: 0.35 } as const;
  return (
    <group rotation={[0, 0.45, 0]}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.2, 0.22]} />
        <meshStandardMaterial color="#8e1f1b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.04, 0.204, 0.224]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.284, 0.204, 0.04]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      {[-0.6, 0.6].map((r) => (
        <mesh key={r} position={[0, 0.225, 0]} rotation={[0, r, 0]} castShadow>
          <torusGeometry args={[0.035, 0.009, 8, 20]} />
          <meshStandardMaterial {...gold} />
        </mesh>
      ))}
    </group>
  );
}

function sleighBody() {
  const s = new Shape();
  s.moveTo(-0.15, 0.04);
  s.lineTo(0.1, 0.04);
  s.quadraticCurveTo(0.17, 0.04, 0.17, 0.11);
  s.quadraticCurveTo(0.17, 0.16, 0.13, 0.15);
  s.lineTo(0.05, 0.1);
  s.lineTo(-0.1, 0.1);
  s.lineTo(-0.12, 0.18);
  s.quadraticCurveTo(-0.16, 0.19, -0.16, 0.14);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
  g.translate(0, 0, -0.075);
  return g;
}

const RUNNER = new CatmullRomCurve3(
  [
    [-0.18, 0.012],
    [0.1, 0.006],
    [0.19, 0.03],
    [0.21, 0.09],
    [0.18, 0.13],
    [0.15, 0.11],
  ].map(([x, y]) => new Vector3(x, y, 0)),
);

function Sleigh() {
  const body = useMemo(() => sleighBody(), []);
  const runner = useMemo(() => new TubeGeometry(RUNNER, 40, 0.007, 8, false), []);
  const gold = { color: "#d9b048", metalness: 0.75, roughness: 0.3 } as const;
  return (
    <group rotation={[0, 0.2, 0]}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color="#a51f1b" roughness={0.45} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 0.085]}>
          <mesh geometry={runner} castShadow>
            <meshStandardMaterial {...gold} />
          </mesh>
          {[-0.11, 0.07].map((x) => (
            <mesh key={x} position={[x, 0.026, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.032, 6]} />
              <meshStandardMaterial {...gold} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0.02, 0.1, 0]} scale={[1, 0.25, 1]}>
        <boxGeometry args={[0.13, 0.04, 0.14]} />
        <meshStandardMaterial color="#2f5a34" roughness={0.9} />
      </mesh>
      <mesh position={[-0.06, 0.15, 0]} scale={[1, 1.1, 0.9]} castShadow>
        <sphereGeometry args={[0.055, 18, 14]} />
        <meshStandardMaterial color="#8a6a42" roughness={0.95} />
      </mesh>
      {[
        [-0.04, 0.2, 0.02, "#2d5fa8", 0.3],
        [-0.08, 0.21, -0.02, "#2f7a3a", -0.4],
        [-0.03, 0.22, -0.03, "#e8e2d0", 0.1],
      ].map(([x, y, z, c, r]) => (
        <mesh key={c as string} position={[x as number, y as number, z as number]} rotation={[0.2, r as number, 0.15]} castShadow>
          <boxGeometry args={[0.04, 0.04, 0.04]} />
          <meshStandardMaterial color={c as string} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function Christmas({ layout }: { layout: Layout }) {
  return (
    <>
      <group position={layout.deskLeft}>
        <Tree />
      </group>
      <group position={layout.deskRight}>
        <Gift />
      </group>
      <group position={layout.computer}>
        <group position={MOUNT.corner}>
          <SantaHat />
        </group>
      </group>
      <group position={layout.computer}>
        <Stockings />
      </group>
      <group position={layout.deskCenter} scale={1.25}>
        <Sleigh />
      </group>
    </>
  );
}
