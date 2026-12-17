import { PerformanceMonitor, Sparkles } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useRef, useState } from "react";
import { ACESFilmicToneMapping, BufferAttribute, Group, Points, Vector3 } from "three";
import { useGame } from "../lib/game";
import { MOBILE } from "../lib/viewport";
import { CameraRig } from "./CameraRig";
import { markShadows, shadows, ticker } from "./frame";
import { Computer } from "./Computer";
import { Holiday } from "./holiday";
import { Lamp, lampLevel } from "./Lamp";
import { useLayout } from "./layout";
import { Pile } from "./Pile";
import { Desk, Props } from "./Props";
import { Speaker } from "./Speaker";
import { Tablet } from "./Tablet";

const BG = "#050403";

const DUST_CLEARANCE = 1.6;
const DUST_OPACITY = 0.3;

// Point sprites scale with 1/depth, so hide the dust while the camera flies through it.
function Dust({ position }: { position: [number, number, number] }) {
  const group = useRef<Group>(null);
  const points = useRef<Points>(null);
  const level = useRef(0);
  const time = useRef(0);
  const [center] = useState(() => new Vector3());
  useFrame(({ camera }, dt) => {
    const g = group.current;
    const pts = points.current;
    const attr = pts?.geometry.getAttribute("opacity") as BufferAttribute | undefined;
    if (!g || !pts || !attr) return;
    // Sparkles drives its drift from the R3F clock, which resets whenever the frameloop switches.
    (pts.material as unknown as { time: number }).time = time.current += Math.min(dt, 0.1);
    const next = lampLevel.v;
    if (Math.abs(next - level.current) > 0.001) {
      level.current = next;
      (attr.array as Float32Array).fill(DUST_OPACITY * next);
      attr.needsUpdate = true;
    }
    g.visible = level.current > 0.01 && camera.position.distanceTo(center.set(...position)) > DUST_CLEARANCE;
  });
  return (
    <group ref={group} visible={false}>
      <Sparkles ref={points} count={45} scale={[1.1, 0.9, 0.9]} position={position} size={1.4} speed={0.12} opacity={0} color="#ffd9a0" noise={0.5} />
    </group>
  );
}

function World({ img }: { img: HTMLImageElement }) {
  const layout = useLayout();
  const { phase, lampOn } = useGame();
  const dust = layout.lampHead.map((h, i) => h * 0.45 + layout.lightTarget[i] * 0.55) as [number, number, number];
  markShadows();
  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 4.5, 12]} />
      <hemisphereLight args={["#4a5a78", "#0b0806", lampOn ? 0.18 : 0.08]} />
      <directionalLight position={[4, 3, -2]} intensity={0.25} color="#6f86b8" />

      <CameraRig layout={layout} />
      <Desk />
      {MOBILE ? <Tablet position={layout.computer} /> : <Computer position={layout.computer} />}
      <Pile position={layout.pile} rotY={layout.pileRot} img={img} />
      <Props layout={layout} />
      <Speaker position={layout.speaker} rotY={layout.speakerRot} />
      <Lamp layout={layout} />
      <Holiday layout={layout} />
      {phase !== "title" && !MOBILE && <Dust position={dust} />}
    </>
  );
}

function ShadowSync() {
  useFrame(({ gl }) => {
    gl.shadowMap.needsUpdate = shadows.dirty;
    shadows.dirty = false;
  });
  return null;
}

const MAX_DPR = 1.5;

export function Scene({ img, onReady }: { img: HTMLImageElement; onReady: () => void }) {
  const { phase, screenOn } = useGame();
  const [dpr, setDpr] = useState(MAX_DPR);
  ticker.paused = screenOn || phase === "dossier";
  return (
    <Canvas
      shadows="percentage"
      dpr={Math.min(dpr, window.devicePixelRatio || 1)}
      frameloop="demand"
      gl={{ antialias: false, toneMapping: ACESFilmicToneMapping, powerPreference: "high-performance" }}
      camera={{ fov: 34, near: 0.05, far: 40, position: [3, 4, 7] }}
      className="!fixed inset-0"
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        requestAnimationFrame(() => requestAnimationFrame(onReady));
      }}
    >
      <PerformanceMonitor bounds={() => [15, 25]} onDecline={() => setDpr(1)} onIncline={() => setDpr(MAX_DPR)} flipflops={3} />
      <ShadowSync />
      <World img={img} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur levels={5} luminanceThreshold={0.85} intensity={0.75} radius={0.7} />
        <Noise premultiply blendFunction={BlendFunction.ADD} opacity={0.35} />
        <Vignette offset={0.22} darkness={0.92} />
      </EffectComposer>
    </Canvas>
  );
}
