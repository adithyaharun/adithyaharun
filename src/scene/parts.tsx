import { useMemo } from "react";
import { BoxGeometry, PlaneGeometry, Quaternion, Vector3 } from "three";
import type { V3 } from "./layout";

const UP = new Vector3(0, 1, 0);

export function Rod({ from, to, radius, color, metalness = 0.6, roughness = 0.45 }: {
  from: V3;
  to: V3;
  radius: number;
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  const { mid, len, quat } = useMemo(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const dir = b.clone().sub(a);
    return {
      mid: a.clone().add(b).multiplyScalar(0.5),
      len: dir.length(),
      quat: new Quaternion().setFromUnitVectors(UP, dir.normalize()),
    };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quat} castShadow>
      <cylinderGeometry args={[radius, radius, len, 12]} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </mesh>
  );
}

export function frustumGeometry(w: number, h: number, d: number, backScale: number) {
  const g = new BoxGeometry(w, h, d);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) < 0) {
      pos.setX(i, pos.getX(i) * backScale);
      pos.setY(i, pos.getY(i) * backScale - h * 0.04);
    }
  }
  g.computeVertexNormals();
  return g;
}

export function bulgedPlane(w: number, h: number, bulge: number) {
  const g = new PlaneGeometry(w, h, 24, 18);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2);
    const y = pos.getY(i) / (h / 2);
    pos.setZ(i, bulge * (1 - x * x) * (1 - y * y));
  }
  g.computeVertexNormals();
  return g;
}

export function drapedPlane(w: number, h: number, support: number, front: number, back: number) {
  const g = new PlaneGeometry(w, h, 8, 48);
  const pos = g.attributes.position;
  const reach = h / 2 - support;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const over = Math.max(0, Math.abs(y) - support) / reach;
    pos.setZ(i, -(y < 0 ? front : back) * over * over);
  }
  g.computeVertexNormals();
  return g;
}
