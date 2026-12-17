import { useFrame, useThree } from "@react-three/fiber";
import { animate, type JSAnimation } from "animejs";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { useGame } from "../lib/game";
import { redraw } from "./frame";
import { deskPose, type Layout } from "./layout";
import { MOUNT } from "./mount";

type Pose = { px: number; py: number; pz: number; tx: number; ty: number; tz: number };

function toPose(pos: Vector3, target: Vector3): Pose {
  return { px: pos.x, py: pos.y, pz: pos.z, tx: target.x, ty: target.y, tz: target.z };
}

function titlePose(layout: Layout, aspect: number) {
  const { pos, target } = deskPose(layout, aspect);
  const away = pos.clone().sub(target).multiplyScalar(0.45);
  return toPose(pos.clone().add(away).add(new Vector3(0.9, 0.6, 0)), target.clone().add(new Vector3(0.2, -0.1, 0)));
}

function screenPose(layout: Layout, aspect: number, fov: number) {
  const { center, w, h } = MOUNT.screen;
  const c = new Vector3(...center).add(new Vector3(...layout.computer));
  const t = Math.tan(MathUtils.degToRad(fov / 2));
  const d = Math.min(h / 2 / t, w / 2 / (t * aspect)) * 0.97;
  return toPose(c.clone().add(new Vector3(0, 0, d + 0.03)), c);
}

export function CameraRig({ layout }: { layout: Layout }) {
  const { phase, setPhase, setScreenOn } = useGame();
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / s.size.height);
  const rig = useRef<Pose>(titlePose(layout, aspect));
  const anim = useRef<JSAnimation | null>(null);

  useEffect(() => {
    camera.fov = layout.fov;
    camera.updateProjectionMatrix();
  }, [camera, layout.fov]);

  useEffect(() => {
    anim.current?.pause();
    const fly = (to: Pose, duration: number, ease: string, done?: () => void) => {
      anim.current = animate(rig.current, {
        ...to,
        duration,
        ease,
        onUpdate: redraw,
        onComplete: () => done?.(),
      });
    };
    const desk = deskPose(layout, aspect);
    if (phase === "title") {
      Object.assign(rig.current, titlePose(layout, aspect));
    } else if (phase === "intro") {
      fly(toPose(desk.pos, desk.target), 1500, "inOutCubic", () => setPhase("desk"));
    } else if (phase === "desk") {
      fly(toPose(desk.pos, desk.target), 1400, "inOutQuart");
    } else if (phase === "screen") {
      fly(screenPose(layout, aspect, layout.fov), 1600, "inOutQuart", () => setScreenOn(true));
    }
  }, [phase, layout, aspect, setPhase, setScreenOn]);

  useFrame(() => {
    const r = rig.current;
    camera.position.set(r.px, r.py, r.pz);
    camera.lookAt(r.tx, r.ty, r.tz);
  });

  return null;
}
