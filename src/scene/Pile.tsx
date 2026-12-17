import { useCursor } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { MathUtils, Mesh, MeshStandardMaterial, Vector3, type Texture } from "three";
import { useGame } from "../lib/game";
import { sfx } from "../lib/sfx";
import { YEAR } from "../lib/year";
import { markShadows } from "./frame";
import type { V3 } from "./layout";
import { drapedPlane } from "./parts";
import { loosePaperTexture, pageEdgeTexture, reportTexture, spineTexture } from "./textures";

const REST_POS = new Vector3(0.02, 0.474, 0.02);

function bookMaterials(cover: string, front: Texture, top?: Texture | string) {
  const c = new MeshStandardMaterial({ color: cover, roughness: 0.8 });
  const f = new MeshStandardMaterial({ map: front, roughness: 0.85 });
  const t = typeof top === "string" ? new MeshStandardMaterial({ color: top, roughness: 0.85 }) : top ? new MeshStandardMaterial({ map: top, roughness: 0.9 }) : c;
  return [c, c, t, c, f, c];
}

function Book({ size, position, rotY, materials }: { size: V3; position: V3; rotY: number; materials: MeshStandardMaterial[] }) {
  return (
    <mesh position={position} rotation={[0, rotY, 0]} material={materials} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

function Report({ img }: { img: HTMLImageElement }) {
  const { phase, setPhase } = useGame();
  const mesh = useRef<Mesh>(null);
  const tex = useMemo(() => reportTexture(img), [img]);
  const geo = useMemo(() => drapedPlane(0.74, 1.04, 0.36, 0.07, 0.025), []);
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);
  const hover = useRef(0);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    const next = MathUtils.damp(hover.current, hovered && interactive ? 1 : 0, 10, dt);
    if (Math.abs(next - hover.current) < 1e-4) return;
    hover.current = next;
    m.position.y = REST_POS.y + next * 0.04;
    markShadows();
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    sfx.paperOpen();
    setHovered(false);
    setPhase("dossier");
  };

  return (
    <mesh
      ref={mesh}
      geometry={geo}
      visible={phase !== "dossier"}
      position={REST_POS}
      rotation={[-Math.PI / 2, 0, 0.09]}
      castShadow
      receiveShadow
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <meshStandardMaterial map={tex} roughness={0.92} side={2} />
    </mesh>
  );
}

export function Pile({ position, rotY, img }: { position: V3; rotY: number; img: HTMLImageElement }) {
  const mats = useMemo(() => {
    const edge = pageEdgeTexture();
    return {
      green: bookMaterials("#22301f", spineTexture("ARCHIVE | PERSONNEL | A–H", "#22301f", "#1c1a16", 1)),
      red: bookMaterials("#4a1715", spineTexture(`REGISTRY 2019–${YEAR}`, "#4a1715", "#1c1a16", 2)),
      binder: bookMaterials("#141312", spineTexture("CASE FILES | VOL. III", "#141312", "#1c1a16", 3)),
      folders: (() => {
        const e = new MeshStandardMaterial({ map: edge, roughness: 0.95 });
        const top = new MeshStandardMaterial({ color: "#a98a55", roughness: 0.9 });
        return [e, e, top, e, e, e];
      })(),
    };
  }, []);
  const loose = useMemo(() => [loosePaperTexture(21), loosePaperTexture(34)], []);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[-0.62, 0.002, 0.3]} rotation={[-Math.PI / 2, 0, 0.55]} receiveShadow>
        <planeGeometry args={[0.6, 0.85]} />
        <meshStandardMaterial map={loose[0]} roughness={0.95} />
      </mesh>
      <mesh position={[0.35, 0.004, 0.55]} rotation={[-Math.PI / 2, 0, -0.35]} receiveShadow>
        <planeGeometry args={[0.6, 0.85]} />
        <meshStandardMaterial map={loose[1]} roughness={0.95} />
      </mesh>

      <Book size={[1.18, 0.16, 0.86]} position={[0, 0.08, 0]} rotY={0} materials={mats.green} />
      <Book size={[1.08, 0.13, 0.8]} position={[0.03, 0.225, 0.01]} rotY={0.07} materials={mats.red} />
      <Book size={[1.12, 0.12, 0.83]} position={[-0.02, 0.35, 0]} rotY={-0.05} materials={mats.binder} />
      <Book size={[1.0, 0.062, 0.78]} position={[0.01, 0.441, 0.01]} rotY={0.04} materials={mats.folders} />
      <Report img={img} />
    </group>
  );
}
