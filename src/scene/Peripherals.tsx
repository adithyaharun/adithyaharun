import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, CatmullRomCurve3, ExtrudeGeometry, InstancedMesh, MeshStandardMaterial, Object3D, Shape, TubeGeometry, Vector3 } from "three";
import { caseFrontTexture, textLabelTexture } from "./textures";

export const BEIGE = "#c2b9a1";
export const BEIGE_DARK = "#958c76";
const KEY_LIGHT = "#d9d2bf";
const KEY_DARK = "#8e897d";

export function profileGeometry(points: [number, number][], width: number, bevel = 0.01) {
  const shape = new Shape();
  points.forEach(([z, y], i) => (i === 0 ? shape.moveTo(z, y) : shape.lineTo(z, y)));
  shape.closePath();
  const g = new ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  g.rotateY(-Math.PI / 2);
  g.translate((width - bevel * 2) / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

export const CASE = { w: 1.5, h: 0.3, d: 1.3 };

export function DesktopCase({ phase }: { phase: string }) {
  const mats = useMemo(() => {
    const side = new MeshStandardMaterial({ color: BEIGE, roughness: 0.6 });
    const front = new MeshStandardMaterial({ map: caseFrontTexture(), roughness: 0.6 });
    return [side, side, side, side, front, side];
  }, []);
  const geo = useMemo(() => new BoxGeometry(CASE.w, CASE.h, CASE.d), []);
  const fx = (px: number) => (px / 1000 - 0.5) * CASE.w;
  const fy = (py: number) => (0.5 - py / 200) * CASE.h + CASE.h / 2;
  const on = phase !== "title";
  return (
    <group>
      <mesh geometry={geo} material={mats} position={[0, CASE.h / 2, 0]} castShadow receiveShadow />
      {(
        [
          [760, "#2f6", on ? 2.5 : 0.2],
          [820, "#fb2", on ? 2 : 0.1],
          [880, "#f32", on ? 0.8 : 0.1],
        ] as const
      ).map(([px, color, intensity]) => (
        <mesh key={px} position={[fx(px), fy(150), CASE.d / 2 + 0.006]}>
          <boxGeometry args={[0.022, 0.012, 0.01]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} />
        </mesh>
      ))}
      <RoundedBox args={[0.07, 0.07, 0.03]} radius={0.008} smoothness={2} position={[fx(960), fy(150), CASE.d / 2 + 0.012]} castShadow>
        <meshStandardMaterial color={BEIGE_DARK} roughness={0.5} />
      </RoundedBox>
    </group>
  );
}

const U = 0.074;
type Key = { x: number; z: number; w: number; d: number; dark: boolean };
type Spec = number | [number, boolean];

function keyLayout() {
  const keys: Key[] = [];
  const L = -11.5;
  const row = (z: number, start: number, spec: Spec[]) => {
    let x = start;
    for (const s of spec) {
      const [w, dark] = Array.isArray(s) ? s : [s, false];
      if (w > 0) keys.push({ x: x + w / 2, z, w, d: 1, dark });
      x += Math.abs(w);
    }
  };
  const ones = (n: number, dark = false): Spec[] => Array.from({ length: n }, () => (dark ? [1, true] : 1));
  const zF = -3;
  const z1 = -1.75;
  const z2 = -0.75;
  const z3 = 0.25;
  const z4 = 1.25;
  const z5 = 2.25;

  row(zF, L, [[1, true], -1, ...ones(4), -0.5, ...ones(4), -0.5, ...ones(4)]);
  row(zF, L + 15.5, ones(3, true));
  row(z1, L, [...ones(13), [2, true]]);
  row(z1, L + 15.5, ones(3, true));
  row(z1, L + 19, ones(4, true));
  row(z2, L, [[1.5, true], ...ones(12), 1.5]);
  row(z2, L + 15.5, ones(3, true));
  row(z2, L + 19, [...ones(3), -1]);
  keys.push({ x: L + 22.5, z: z2 + 0.5, w: 1, d: 2, dark: true });
  row(z3, L, [[1.75, true], ...ones(11), [2.25, true]]);
  row(z3, L + 19, ones(3));
  row(z4, L, [[2.25, true], ...ones(10), [2.75, true]]);
  row(z4, L + 15.5, [-1, [1, true]]);
  row(z4, L + 19, [...ones(3), -1]);
  keys.push({ x: L + 22.5, z: z4 + 0.5, w: 1, d: 2, dark: true });
  row(z5, L, [[1.5, true], -1, [1.5, true], 7, [1.5, true], -1, [1.5, true]]);
  row(z5, L + 15.5, ones(3, true));
  row(z5, L + 19, [2, 1]);
  return keys;
}

const KB_FRONT = 0.27;
const KB_SLOPE = 0.06 / 0.49;
const kbTop = (z: number) => 0.055 + (0.24 - z) * KB_SLOPE;

function KeySet({ keys, color }: { keys: Key[]; color: string }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new Object3D();
    keys.forEach((k, i) => {
      const z = k.z * U;
      o.position.set(k.x * U, kbTop(z) + 0.024, z);
      o.rotation.set(Math.atan(KB_SLOPE), 0, 0);
      o.scale.set(k.w * U - 0.01, 1, k.d * U - 0.01);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [keys]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, keys.length]} castShadow receiveShadow>
      <boxGeometry args={[1, 0.042, 1]} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </instancedMesh>
  );
}

const KEYS = keyLayout();
const LIGHT_KEYS = KEYS.filter((k) => !k.dark);
const DARK_KEYS = KEYS.filter((k) => k.dark);

export function Keyboard() {
  const width = 24.4 * U;
  const body = useMemo(
    () =>
      profileGeometry(
        [
          [KB_FRONT, 0],
          [KB_FRONT, 0.045],
          [0.24, 0.055],
          [-0.25, 0.115],
          [-0.27, 0.11],
          [-0.27, 0],
        ],
        width,
        0.012,
      ),
    [width],
  );
  const badge = useMemo(() => textLabelTexture("APRDTH", "34px 'Special Elite'", "#4a443a", 256, 48), []);
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE} roughness={0.6} />
      </mesh>
      <KeySet keys={LIGHT_KEYS} color={KEY_LIGHT} />
      <KeySet keys={DARK_KEYS} color={KEY_DARK} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[(8 + i * 1.2) * U, kbTop(-3 * U) + 0.014, -3 * U]} rotation={[Math.atan(KB_SLOPE), 0, 0]}>
          <boxGeometry args={[0.018, 0.006, 0.01]} />
          <meshStandardMaterial color="#2f6" emissive="#2f6" emissiveIntensity={i === 0 ? 2 : 0.15} />
        </mesh>
      ))}
      <mesh position={[(11.6 * U), kbTop(-3 * U) + 0.013, -3 * U]} rotation={[Math.atan(KB_SLOPE) - Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 0.022]} />
        <meshStandardMaterial map={badge} transparent roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Mouse() {
  const body = useMemo(
    () =>
      profileGeometry(
        [
          [0.15, 0],
          [0.15, 0.026],
          [0.12, 0.042],
          [-0.06, 0.076],
          [-0.13, 0.072],
          [-0.15, 0.048],
          [-0.15, 0],
        ],
        0.17,
        0.014,
      ),
    [],
  );
  const slope = Math.atan(0.034 / 0.18);
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color={BEIGE} roughness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.041, 0.072, 0.06]} rotation={[slope, 0, 0]} castShadow>
          <boxGeometry args={[0.074, 0.012, 0.11]} />
          <meshStandardMaterial color={KEY_DARK} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function Cable({ points }: { points: [number, number, number][] }) {
  const geo = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "centripetal"), 64, 0.008, 6),
    [points],
  );
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial color="#8a826d" roughness={0.6} />
    </mesh>
  );
}
