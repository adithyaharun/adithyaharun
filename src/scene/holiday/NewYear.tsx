import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, Group, InstancedMesh, MeshBasicMaterial, Object3D } from "three";
import { honk } from "../../lib/holiday";
import { YEAR } from "../../lib/year";
import type { Layout } from "../layout";
import { hornShadowTexture, hornTexture, newYearCardTexture } from "../textures";
import { advance, Pickable, pulse, rand } from "./shared";

const CONFETTI = ["#e0b040", "#c8302a", "#3a6fd0", "#3dbf6f", "#e8e2d0", "#c04fa0"];

function Confetti({ area }: { area: Layout["confetti"] }) {
  const mesh = useRef<InstancedMesh>(null);
  const count = 180;
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const r = rand(42);
    const dummy = new Object3D();
    const color = new Color();
    const [x0, x1, z0, z1] = area;
    for (let i = 0; i < count; i++) {
      dummy.position.set(x0 + r() * (x1 - x0), 0.002 + i * 0.00002, z0 + r() * (z1 - z0));
      dummy.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * Math.PI * 2);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, color.set(CONFETTI[Math.floor(r() * CONFETTI.length)]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [area]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow>
      <planeGeometry args={[0.032, 0.014]} />
      <meshStandardMaterial roughness={0.55} side={DoubleSide} />
    </instancedMesh>
  );
}

const HORN_TILT = Math.atan(0.047 / 0.42);
const HORN_DURATION = 0.7;

function Trumpet({ position, rotY }: { position: Layout["deskFront"]; rotY: number }) {
  const tex = useMemo(() => hornTexture(), []);
  const shade = useMemo(() => hornShadowTexture(), []);
  const body = useRef<Group>(null);
  const contact = useRef<MeshBasicMaterial>(null);
  const p = useRef(pulse(honk)).current;

  useFrame((_, dt) => {
    const g = body.current;
    if (!g) return;
    const k = advance(p, honk, dt, HORN_DURATION);
    const s = k < 1 ? Math.sin(k * Math.PI) : 0;
    g.position.y = 0.0283 + s * 0.06;
    g.rotation.z = -HORN_TILT + s * 0.35;
    g.scale.set(1 + s * 0.15, 1 + s * 0.1, 1 + s * 0.1);
    if (contact.current) contact.current.opacity = 0.9 * (1 - s);
  });

  return (
    <Pickable onPick={honk.fire} position={position} rotation={[0, rotY, 0]} scale={1.7}>
      {(hot) => (
        <>
          <mesh position={[0.02, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.52, 0.13, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial ref={contact} map={shade} transparent depthWrite={false} opacity={0.9} />
          </mesh>
          <group ref={body} position={[0, 0.0283, 0]} rotation={[0, 0, -HORN_TILT]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
              <coneGeometry args={[0.055, 0.42, 24, 1, true]} />
              <meshStandardMaterial map={tex} roughness={0.7} side={DoubleSide} emissive="#3a1a08" emissiveIntensity={hot ? 1 : 0} />
            </mesh>
            <mesh position={[-0.21, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.055, 0.004, 8, 24]} />
              <meshStandardMaterial color="#e9c05a" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.225, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.011, 0.011, 0.06, 12]} />
              <meshStandardMaterial color="#efe6cf" roughness={0.5} />
            </mesh>
          </group>
        </>
      )}
    </Pickable>
  );
}

const CARD_H = 0.2;
const CARD_LEAN = 0.32;

function NewYearCard() {
  const tex = useMemo(() => newYearCardTexture(YEAR), []);
  const y = (CARD_H / 2) * Math.cos(CARD_LEAN);
  const z = (CARD_H / 2) * Math.sin(CARD_LEAN);
  return (
    <group rotation={[0, -0.25, 0]}>
      <mesh position={[0, y, z]} rotation={[-CARD_LEAN, 0, 0]} castShadow>
        <planeGeometry args={[0.38, CARD_H]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      <mesh position={[0, y, -z]} rotation={[CARD_LEAN, Math.PI, 0]} castShadow>
        <planeGeometry args={[0.38, CARD_H]} />
        <meshStandardMaterial color="#e3d8bc" roughness={0.85} />
      </mesh>
    </group>
  );
}

export function NewYear({ layout }: { layout: Layout }) {
  return (
    <>
      <Confetti area={layout.confetti} />
      <Trumpet position={layout.deskFront} rotY={layout.deskFrontRot} />
      <group position={layout.deskRight}>
        <NewYearCard />
      </group>
    </>
  );
}
