import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, LatheGeometry, Mesh, MeshBasicMaterial, Vector2 } from "three";
import type { Layout } from "./layout";
import { ringTexture, steamTexture, woodTexture } from "./textures";

export function Desk() {
  const wood = useMemo(() => woodTexture(), []);
  return (
    <mesh position={[0, -0.1, 0]} receiveShadow>
      <boxGeometry args={[10, 0.2, 6]} />
      <meshStandardMaterial map={wood} roughness={0.62} metalness={0.05} color="#d8c2a8" />
    </mesh>
  );
}

function Steam() {
  const tex = useMemo(() => steamTexture(), []);
  const puffs = useRef<(Mesh | null)[]>([]);
  const time = useRef(0);
  useFrame((_, dt) => {
    const t = (time.current += Math.min(dt, 0.1));
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const p = (t * 0.22 + i / 3) % 1;
      m.position.set(Math.sin(t * 0.9 + i * 2) * 0.03 * p, 0.3 + p * 0.45, 0);
      m.scale.set(0.05 + p * 0.1, 0.12 + p * 0.22, 1);
      (m.material as MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.07;
    });
  });
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Billboard key={i}>
          <mesh ref={(m) => void (puffs.current[i] = m)}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0} />
          </mesh>
        </Billboard>
      ))}
    </>
  );
}

function Mug() {
  const body = useMemo(
    () =>
      new LatheGeometry(
        [
          [0, 0],
          [0.13, 0],
          [0.14, 0.015],
          [0.14, 0.27],
          [0.128, 0.27],
          [0.128, 0.03],
          [0, 0.03],
        ].map(([x, y]) => new Vector2(x, y)),
        40,
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color="#e2dccd" roughness={0.35} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.23, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.128, 32]} />
        <meshStandardMaterial color="#1a0d06" roughness={0.12} />
      </mesh>
      <mesh position={[-0.14, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <torusGeometry args={[0.07, 0.018, 12, 24, Math.PI]} />
        <meshStandardMaterial color="#e2dccd" roughness={0.35} />
      </mesh>
      <Steam />
    </group>
  );
}

function Magnifier() {
  return (
    <group rotation={[0, 0.7, 0]}>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.15, 0.018, 12, 40]} />
        <meshStandardMaterial color="#9c7b3c" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.145, 40]} />
        <meshStandardMaterial color="#cfe3e6" transparent opacity={0.18} roughness={0.02} metalness={0.4} />
      </mesh>
      <mesh position={[0.33, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.022, 0.026, 0.34, 16]} />
        <meshStandardMaterial color="#2a160b" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Pen() {
  return (
    <group rotation={[0, 0.45, Math.PI / 2]} position={[0, 0.014, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.013, 0.013, 0.46, 16]} />
        <meshStandardMaterial color="#0d0d0e" metalness={0.3} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.0145, 0.0145, 0.02, 16]} />
        <meshStandardMaterial color="#c8a14a" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <coneGeometry args={[0.013, 0.04, 16]} />
        <meshStandardMaterial color="#c8a14a" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function Props({ layout }: { layout: Layout }) {
  const ring = useMemo(() => ringTexture(), []);
  return (
    <>
      <group position={layout.mug}>
        <Mug />
      </group>
      <group position={layout.magnifier}>
        <Magnifier />
      </group>
      <group position={layout.pen}>
        <Pen />
      </group>
      <mesh position={[layout.stain[0], 0.003, layout.stain[2]]} rotation={[-Math.PI / 2, 0, 0.4]} receiveShadow>
        <planeGeometry args={[0.36, 0.36]} />
        <meshStandardMaterial map={ring} transparent depthWrite={false} roughness={0.4} />
      </mesh>
    </>
  );
}
