import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type Ref } from "react";
import { AdditiveBlending, BufferGeometry, ConeGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, Shape, SphereGeometry, Vector2 } from "three";
import { cackle, stir } from "../../lib/holiday";
import { MOUNT } from "../mount";
import type { Layout } from "../layout";
import { cobwebTexture, pumpkinTextures, softDotTexture } from "../textures";
import { advance, Garland, Pickable, pulse, rand } from "./shared";

function pumpkinGeometry() {
  const g = new SphereGeometry(0.16, 48, 32);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ridge = 1 - 0.06 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 4)), 0.7);
    pos.setXYZ(i, x * ridge, pos.getY(i) * 0.78, z * ridge);
  }
  g.computeVertexNormals();
  return g;
}

const CACKLE_DURATION = 1.3;

function PumpkinBody({ skinRef, hot = false }: { skinRef?: Ref<MeshStandardMaterial>; hot?: boolean }) {
  const geo = useMemo(() => pumpkinGeometry(), []);
  const tex = useMemo(() => pumpkinTextures(), []);
  return (
    <>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial ref={skinRef} map={tex.map} emissive="#ffffff" emissiveMap={tex.emissive} emissiveIntensity={1.1} roughness={0.6} color={hot ? "#ffd2a8" : "#ffffff"} />
      </mesh>
      <mesh position={[0.01, 0.135, 0]} rotation={[0, 0, -0.25]} castShadow>
        <cylinderGeometry args={[0.014, 0.022, 0.07, 8]} />
        <meshStandardMaterial color="#4b3a18" roughness={0.9} />
      </mesh>
    </>
  );
}

function Pumpkin() {
  const body = useRef<Group>(null);
  const skin = useRef<MeshStandardMaterial>(null);
  const time = useRef(0);
  const p = useRef(pulse(cackle)).current;

  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    const k = advance(p, cackle, dt, CACKLE_DURATION);
    const active = k < 1;
    const flicker = 1.1 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 29);
    if (skin.current) skin.current.emissiveIntensity = active ? flicker + 3 * Math.sin(k * Math.PI) : flicker;
    if (body.current) {
      body.current.rotation.z = active ? Math.sin(k * Math.PI * 10) * 0.07 * (1 - k) : 0;
      body.current.position.y = 0.125 + (active ? Math.abs(Math.sin(k * Math.PI * 5)) * 0.02 * (1 - k) : 0);
    }
  });

  return (
    <Pickable onPick={cackle.fire} rotation={[0, 0.35, 0]}>
      {(hot) => (
        <group ref={body} position={[0, 0.125, 0]}>
          <PumpkinBody skinRef={skin} hot={hot} />
        </group>
      )}
    </Pickable>
  );
}

const LITTLE_PUMPKINS: { at: [number, number, number]; size: number; yaw: number }[] = [
  { at: [0.22, 0, 0.2], size: 0.55, yaw: 0.1 },
  { at: [-0.2, 0, 0.2], size: 0.45, yaw: 0.8 },
];

const HAT_H = 0.34;

function WitchHat() {
  const geo = useMemo(() => {
    const g = new ConeGeometry(0.085, HAT_H, 24, 12, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + HAT_H / 2) / HAT_H;
      pos.setX(i, pos.getX(i) - 0.1 * t * t * t);
      pos.setY(i, pos.getY(i) - 0.05 * t * t * t);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const cloth = { color: "#1c1622", roughness: 0.85 } as const;
  return (
    <group rotation={[0.12, 0.3, 0.14]}>
      <mesh position={[0, 0.006, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.008, 32]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      <mesh geometry={geo} position={[0, HAT_H / 2 + 0.008, 0]} castShadow>
        <meshStandardMaterial {...cloth} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.083, 0.086, 0.035, 24, 1, true]} />
        <meshStandardMaterial color="#6a2c8a" roughness={0.6} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0.086]}>
        <boxGeometry args={[0.03, 0.026, 0.006]} />
        <meshStandardMaterial color="#d9b048" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

const STIR_DURATION = 1.8;
const BUBBLES = 12;
const IDLE_BUBBLES = 4;
const VAPOR = 14;
const SURFACE = 0.19;
const BREW_R = 0.09;
const POP = 0.82;

const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function Cauldron() {
  const pot = useMemo(
    () =>
      new LatheGeometry(
        [
          [0, 0.02],
          [0.08, 0.025],
          [0.13, 0.08],
          [0.14, 0.13],
          [0.12, 0.185],
          [0.11, 0.2],
          [0.125, 0.205],
        ].map(([x, y]) => new Vector2(x, y)),
        32,
      ),
    [],
  );
  const domes = useRef<(Mesh | null)[]>([]);
  const rings = useRef<(Mesh | null)[]>([]);
  const brew = useRef<MeshStandardMaterial>(null);
  const spoon = useRef<Group>(null);
  const vapor = useRef<Points>(null);
  const time = useRef(0);
  const p = useRef(pulse(stir)).current;
  const seeds = useMemo(() => {
    const r = rand(31);
    return Array.from({ length: BUBBLES }, () => ({ phase: r(), speed: 0.45 + r() * 0.4, size: 0.6 + r() * 0.6 }));
  }, []);
  const domeMats = useMemo(
    () => seeds.map(() => new MeshStandardMaterial({ color: "#7dff6a", emissive: "#3fdc3a", emissiveIntensity: 0.6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false })),
    [seeds],
  );
  const ringMats = useMemo(() => seeds.map(() => new MeshBasicMaterial({ color: "#b8ff9a", transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })), [seeds]);
  const puff = useMemo(() => softDotTexture(), []);
  const vaporGeo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(VAPOR * 3), 3));
    g.setAttribute("color", new Float32BufferAttribute(new Float32Array(VAPOR * 3), 3));
    return g;
  }, []);

  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    const k = advance(p, stir, dt, STIR_DURATION);
    const boil = k < 1 ? Math.sin(k * Math.PI) : 0;
    seeds.forEach((b, i) => {
      const dome = domes.current[i];
      const ring = rings.current[i];
      if (!dome || !ring) return;
      const on = i < IDLE_BUBBLES || boil > 0.05;
      dome.visible = ring.visible = on;
      if (!on) return;
      const cycle = t * b.speed * (1 + 2 * boil) + b.phase;
      const u = cycle % 1;
      const n = Math.floor(cycle) * 31 + i;
      const a = hash(n) * Math.PI * 2;
      const d = Math.sqrt(hash(n + 7)) * BREW_R;
      const size = 0.016 * b.size * (1 + 0.8 * boil);
      dome.position.set(Math.cos(a) * d, SURFACE, Math.sin(a) * d);
      ring.position.set(dome.position.x, SURFACE + 0.001, dome.position.z);
      if (u < POP) {
        dome.scale.setScalar(size * Math.sqrt(u / POP));
        domeMats[i].opacity = 0.55;
        ringMats[i].opacity = 0;
      } else {
        const v = (u - POP) / (1 - POP);
        dome.scale.setScalar(size * (1 + v * 0.35));
        domeMats[i].opacity = 0.55 * (1 - v) ** 2;
        ring.scale.setScalar(size * (1 + v * 2.2));
        ringMats[i].opacity = 0.6 * (1 - v);
      }
    });
    if (brew.current) brew.current.emissiveIntensity = 1.4 + 0.3 * Math.sin(t * 3.1) + 3 * boil;
    if (spoon.current) spoon.current.rotation.y = k < 1 ? (1 - (1 - k) ** 2) * Math.PI * 4 : 0;
    const v = vapor.current;
    if (v) {
      v.visible = boil > 0.02;
      if (v.visible) {
        const pos = vaporGeo.getAttribute("position") as Float32BufferAttribute;
        const col = vaporGeo.getAttribute("color") as Float32BufferAttribute;
        for (let i = 0; i < VAPOR; i++) {
          const u = (t * 0.7 + i / VAPOR) % 1;
          const a = hash(i * 3.3) * Math.PI * 2;
          const r = hash(i * 5.1) * BREW_R * 0.8;
          pos.setXYZ(i, Math.cos(a) * r + Math.sin(t * 2 + i) * 0.015 * u, SURFACE + u * 0.22, Math.sin(a) * r);
          const f = Math.sin(u * Math.PI) * boil * 0.5;
          col.setXYZ(i, 0.35 * f, 1.0 * f, 0.3 * f);
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }
    }
  });

  return (
    <Pickable onPick={stir.fire} rotation={[0, -0.3, 0]}>
      {(hot) => (
        <>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.09, 0.015, Math.sin(a) * 0.09]}>
                <cylinderGeometry args={[0.012, 0.016, 0.03, 8]} />
                <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.6} />
              </mesh>
            );
          })}
          <mesh geometry={pot} castShadow receiveShadow>
            <meshStandardMaterial color="#1e1e20" emissive={hot ? "#0c2a0a" : "#000"} roughness={0.45} metalness={0.6} side={DoubleSide} />
          </mesh>
          <mesh position={[0, SURFACE, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.112, 32]} />
            <meshStandardMaterial ref={brew} color="#3fbf3a" emissive="#5cff4a" emissiveIntensity={1.4} roughness={0.2} />
          </mesh>
          {seeds.map((_, i) => (
            <group key={i}>
              <mesh ref={(m) => void (domes.current[i] = m)} material={domeMats[i]}>
                <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
              <mesh ref={(m) => void (rings.current[i] = m)} material={ringMats[i]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.8, 1, 20]} />
              </mesh>
            </group>
          ))}
          <points ref={vapor} geometry={vaporGeo} visible={false} frustumCulled={false}>
            <pointsMaterial map={puff} size={0.12} vertexColors transparent blending={AdditiveBlending} depthWrite={false} />
          </points>
          <group ref={spoon}>
            <group position={[0.045, SURFACE, 0]} rotation={[0, 0, -0.42]}>
              <mesh position={[0, 0.11, 0]} castShadow>
                <cylinderGeometry args={[0.007, 0.009, 0.24, 8]} />
                <meshStandardMaterial color="#8a5a2c" roughness={0.75} />
              </mesh>
              <mesh position={[0, -0.01, 0]} scale={[1, 0.45, 1.4]}>
                <sphereGeometry args={[0.022, 12, 8]} />
                <meshStandardMaterial color="#8a5a2c" roughness={0.75} />
              </mesh>
            </group>
          </group>
        </>
      )}
    </Pickable>
  );
}

function Cobweb() {
  const tex = useMemo(() => cobwebTexture(), []);
  const [x, y, z] = MOUNT.topLeftFront;
  return (
    <mesh position={[x + 0.14, y - 0.14, z + 0.006]}>
      <planeGeometry args={[0.28, 0.28]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0.85} toneMapped={false} />
    </mesh>
  );
}

function batGeometry() {
  const s = new Shape();
  s.moveTo(0, 0.012);
  s.quadraticCurveTo(0.02, 0.02, 0.045, 0.016);
  s.quadraticCurveTo(0.04, 0.0, 0.034, -0.006);
  s.quadraticCurveTo(0.028, 0.0, 0.022, -0.008);
  s.quadraticCurveTo(0.016, -0.002, 0.008, -0.012);
  s.lineTo(0, -0.006);
  s.lineTo(-0.008, -0.012);
  s.quadraticCurveTo(-0.016, -0.002, -0.022, -0.008);
  s.quadraticCurveTo(-0.028, 0.0, -0.034, -0.006);
  s.quadraticCurveTo(-0.04, 0.0, -0.045, 0.016);
  s.quadraticCurveTo(-0.02, 0.02, 0, 0.012);
  return new ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
}

const BATS = [-0.47, -0.24, -0.02, 0.2, 0.44].map((x, i) => ({ x, swing: (i % 2 ? 1 : -1) * 0.12 }));

function Bats() {
  const geo = useMemo(() => batGeometry(), []);
  return (
    <Garland items={BATS}>
      {(i) => (
        <group position={[0, 0, -0.004]}>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.0008, 0.0008, 0.04, 4]} />
            <meshStandardMaterial color="#d8d4c8" />
          </mesh>
          <mesh geometry={geo} position={[0, -0.05, 0]} rotation={[0, 0, (i % 2 ? -1 : 1) * 0.15]} scale={1.3}>
            <meshStandardMaterial color="#141210" roughness={0.6} />
          </mesh>
        </group>
      )}
    </Garland>
  );
}

function CandyCorn() {
  const pieces = useMemo(() => {
    const r = rand(13);
    return Array.from({ length: 7 }, () => ({ x: (r() - 0.5) * 0.3, z: (r() - 0.5) * 0.18, yaw: r() * Math.PI * 2 }));
  }, []);
  return (
    <group>
      {pieces.map((c, i) => (
        <group key={i} position={[c.x, 0.014, c.z]} rotation={[0, c.yaw, Math.PI / 2]}>
          <mesh position={[0, -0.015, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.017, 0.015, 3]} />
            <meshStandardMaterial color="#f2c230" roughness={0.45} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.008, 0.013, 0.015, 3]} />
            <meshStandardMaterial color="#ef7d1a" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.0145, 0]}>
            <coneGeometry args={[0.008, 0.014, 3]} />
            <meshStandardMaterial color="#f6f1e4" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Halloween({ layout }: { layout: Layout }) {
  return (
    <>
      <group position={layout.computer}>
        <Bats />
        <Cobweb />
      </group>
      <group position={layout.deskSpot}>
        <Pumpkin />
        {LITTLE_PUMPKINS.map((p) => (
          <group key={p.size} position={p.at} rotation={[0, p.yaw, 0]} scale={p.size}>
            <group position={[0, 0.125, 0]}>
              <PumpkinBody />
            </group>
          </group>
        ))}
      </group>
      <group position={layout.deskRight}>
        <Cauldron />
      </group>
      <group position={layout.computer}>
        <group position={MOUNT.corner}>
          <WitchHat />
        </group>
      </group>
      <group position={layout.deskFront} scale={1.5}>
        <CandyCorn />
      </group>
    </>
  );
}
