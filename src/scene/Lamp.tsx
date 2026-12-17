import { SpotLight, useCursor, useFBO } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { animate, type JSAnimation } from "animejs";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { BackSide, DepthFormat, Matrix4, DepthTexture, FrontSide, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PointLight, Quaternion, SpotLight as ThreeSpotLight, UnsignedShortType, Vector2, Vector3 } from "three";
import { useGame } from "../lib/game";
import { MOBILE } from "../lib/viewport";
import { redraw } from "./frame";
import type { Layout, V3 } from "./layout";
import { Rod } from "./parts";

const SPOT_INTENSITY = 46;
const ANGLE = 0.62;
const METAL = "#4f4c44";
const SHADE_PROFILE: [number, number][] = [
  [0.05, 0.06],
  [0.1, 0.045],
  [0.145, 0.0],
  [0.178, -0.07],
  [0.198, -0.15],
  [0.215, -0.2],
  [0.228, -0.212],
];

function fade(target: { v: number }, on: boolean) {
  if (on) return animate(target, { v: 1, duration: 650, ease: "outQuad", onUpdate: redraw });
  return animate(target, {
    onUpdate: redraw,
    v: [
      { to: 0.15, duration: 40 },
      { to: 0.85, duration: 50 },
      { to: 0.05, duration: 60 },
      { to: 0.6, duration: 40 },
      { to: 0, duration: 180, ease: "outQuad" },
    ],
    ease: "linear",
  });
}

export const lampLevel = { v: 0 };

function useBeamDepth(beam: RefObject<ThreeSpotLight | null>, level: RefObject<{ v: number }>) {
  const [depth] = useState(() => {
    const t = new DepthTexture(512, 512);
    t.format = DepthFormat;
    t.type = UnsignedShortType;
    return t;
  });
  const fbo = useFBO(512, 512, { depthTexture: depth });
  const [seen] = useState(() => ({ view: new Matrix4(), proj: new Matrix4(), fresh: false }));
  useFrame(({ gl, scene, camera }) => {
    if (level.current.v <= 0.001) {
      seen.fresh = false;
      return;
    }
    camera.updateMatrixWorld();
    if (seen.fresh && seen.view.equals(camera.matrixWorld) && seen.proj.equals(camera.projectionMatrix)) return;
    seen.view.copy(camera.matrixWorld);
    seen.proj.copy(camera.projectionMatrix);
    seen.fresh = true;
    const vol = beam.current?.children.find((c) => (c as Mesh).isMesh);
    if (vol) vol.visible = false;
    gl.setRenderTarget(fbo);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    if (vol) vol.visible = true;
  });
  return depth;
}

export function Lamp({ layout }: { layout: Layout }) {
  const { phase, lampOn, toggleLamp } = useGame();
  const [hovered, setHovered] = useState(false);
  const interactive = phase === "desk";
  useCursor(hovered && interactive);

  const level = useRef(lampLevel);
  const tl = useRef<JSAnimation | null>(null);
  const spot = useRef<ThreeSpotLight>(null);
  const beam = useRef<ThreeSpotLight>(null);
  const depth = useBeamDepth(beam, level);
  const bulbLight = useRef<PointLight>(null);
  const bulb = useRef<Mesh>(null);

  const on = phase !== "title" && lampOn;
  useEffect(() => {
    if (!on && level.current.v === 0) return;
    tl.current?.pause();
    tl.current = fade(level.current, on);
  }, [on]);

  const target = useMemo(() => new Object3D(), []);
  const base = layout.lampBase;
  const head = layout.lampHead;
  const elbow: V3 = [base[0] + 0.12, 1.0, base[2] - 0.12];
  const { shadeQuat, bulbPos, spotPos, beamLength } = useMemo(() => {
    const h = new Vector3(...head);
    const dir = new Vector3(...layout.lightTarget).sub(h).normalize();
    return {
      shadeQuat: new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), dir),
      bulbPos: h.clone().add(dir.clone().multiplyScalar(0.07)),
      spotPos: h.clone().add(dir.clone().multiplyScalar(0.2)),
      beamLength: new Vector3(...layout.lightTarget).distanceTo(h) * 1.05,
    };
  }, [head, layout.lightTarget]);

  const shadeGeo = useMemo(() => new LatheGeometry(SHADE_PROFILE.map(([r, y]) => new Vector2(r, y)), 48), []);
  const lining = useRef<MeshStandardMaterial>(null);

  useFrame(() => {
    const v = level.current.v;
    if (lining.current) lining.current.emissiveIntensity = 0.05 + 0.55 * v;
    if (spot.current) spot.current.intensity = SPOT_INTENSITY * v;
    if (bulbLight.current) bulbLight.current.intensity = 1.6 * v;
    if (bulb.current) (bulb.current.material as MeshStandardMaterial).emissiveIntensity = 0.2 + 9 * v;
    const vol = beam.current?.children.find((c) => (c as Mesh).isMesh) as Mesh | undefined;
    const mat = vol?.material as { opacity?: number; uniforms?: { opacity?: { value: number } } } | undefined;
    if (mat?.uniforms?.opacity) mat.uniforms.opacity.value = 0.12 * v;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (interactive) toggleLamp();
  };

  return (
    <group>
      <primitive object={target} position={layout.lightTarget} />
      <group
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <mesh position={[base[0], 0.03, base[2]]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.06, 32]} />
          <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
        </mesh>
        <Rod from={[base[0], 0.05, base[2]]} to={elbow} radius={0.018} color={METAL} />
        <Rod from={elbow} to={head} radius={0.016} color={METAL} />
        <mesh position={elbow}>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
        </mesh>
        <group position={head} quaternion={shadeQuat}>
          <mesh geometry={shadeGeo}>
            <meshStandardMaterial color={hovered && interactive ? "#4f7a5c" : "#3a6047"} emissive="#16261b" emissiveIntensity={1} metalness={0.3} roughness={0.32} side={BackSide} />
          </mesh>
          <mesh geometry={shadeGeo}>
            <meshStandardMaterial ref={lining} color="#d9cbb0" emissive="#ffbf73" emissiveIntensity={0} roughness={0.8} side={FrontSide} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.045, 0.05, 0.11, 20]} />
            <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.212, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.228, 0.008, 8, 48]} />
            <meshStandardMaterial color="#b89a5a" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>
        {MOBILE && (
          <mesh position={[head[0] - 0.06, head[1] + 0.04, head[2]]} visible={false}>
            <sphereGeometry args={[0.42, 12, 12]} />
          </mesh>
        )}
        <mesh ref={bulb} position={bulbPos}>
          <sphereGeometry args={[0.065, 24, 24]} />
          <meshStandardMaterial color="#fff3d6" emissive="#ffc46b" emissiveIntensity={0} />
        </mesh>
      </group>

      <pointLight position={[head[0] - 0.35, head[1] + 0.45, head[2] + 0.55]} color="#9fb0d0" intensity={2.2} distance={1.4} decay={2} />
      <pointLight ref={bulbLight} position={bulbPos} color="#ffb766" distance={1.2} decay={2} intensity={0} />
      <spotLight
        ref={spot}
        position={spotPos}
        target={target}
        color="#ffcf8f"
        angle={ANGLE}
        penumbra={1}
        distance={6}
        decay={1.6}
        intensity={0}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <SpotLight
        ref={beam}
        position={spotPos}
        target={target}
        color="#ffcf8f"
        angle={ANGLE}
        distance={beamLength}
        intensity={0}
        castShadow={false}
        depthBuffer={depth}
        attenuation={beamLength * 1.1}
        anglePower={6}
        radiusTop={0.21}
        radiusBottom={0.21 + beamLength * Math.tan(ANGLE * 0.72)}
        opacity={0.12}
      />
    </group>
  );
}
