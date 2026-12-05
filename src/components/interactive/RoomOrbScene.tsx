"use client";

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useTexture } from "@react-three/drei";
import * as THREE from "three";

export type OrbPointer = { x: number; y: number; near: boolean };

type Props = {
  poster: string;
  // Canvas edge over orb diameter. The spare ring leaves room for the bob.
  pad: number;
  still: boolean;
  dark: boolean;
  // The click-through dive: the camera pushes toward the glass and the
  // canvas renders sharper, because CSS is about to blow it up.
  diving: boolean;
  pointer: MutableRefObject<OrbPointer>;
  onReady(): void;
};

// Same radius and glass as the orbs in the reading room (src/scene/glass.ts
// there), so this one reads as the same object.
const RADIUS = 0.46;
const FOV = 30;

function makeGlass() {
  return new THREE.MeshPhysicalMaterial({
    transmission: 1,
    thickness: 0.45,
    roughness: 0.03,
    ior: 1.25,
    iridescence: 0.9,
    iridescenceIOR: 1.3,
    dispersion: 4,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color("#d8ecf2"),
    attenuationDistance: 1.6,
    envMapIntensity: 1.6,
  });
}

// Distance at which a sphere of RADIUS spans 1/pad of the frame height.
const cameraZ = (pad: number) => {
  const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / pad;
  return RADIUS * Math.sqrt(1 + 1 / (t * t));
};

/**
 * The room the glass looks into. The page behind the canvas is flat paper,
 * which gives the glass nothing to bend, so this plane is drawn only into
 * three's transmission buffer: the orb refracts it, the page never sees it.
 * The main pass renders straight to the canvas (no render target), which is
 * how the material tells the two passes apart.
 */
function RoomBehind({ map, drift }: { map: THREE.Texture; drift: MutableRefObject<THREE.Group | null> }) {
  const material = useMemo(() => {
    // Dimmed so the lit card inside reads in front of the room, not as part of it.
    const m = new THREE.MeshBasicMaterial({ map, color: "#8a7464", toneMapped: false });
    m.onBeforeRender = (renderer) => {
      const onScreen = renderer.getRenderTarget() === null;
      m.colorWrite = !onScreen;
      m.depthWrite = !onScreen;
    };
    return m;
  }, [map]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <group ref={drift}>
      <mesh position={[0, 0.05, -1.6]} material={material}>
        <planeGeometry args={[3.6, 2.25]} />
      </mesh>
    </group>
  );
}

function Orb({ poster, still, dark, pointer, onReady }: Omit<Props, "pad" | "diving">) {
  const map = useTexture(poster);
  const glass = useMemo(makeGlass, []);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const body = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const drift = useRef<THREE.Group | null>(null);
  const tilt = useRef({ x: 0, y: 0 });

  useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
  }, [map]);

  useEffect(() => () => glass.dispose(), [glass]);

  // A few frames so the environment capture lands before the first frame
  // anyone sees, then tell the wrapper it can fade the orb in.
  useEffect(() => {
    let n = 0;
    let id = requestAnimationFrame(function step() {
      invalidate();
      if (++n < 4) id = requestAnimationFrame(step);
      else onReady();
    });
    return () => cancelAnimationFrame(id);
  }, [invalidate, onReady]);

  useEffect(() => invalidate(), [dark, invalidate]);

  useFrame((state, dt) => {
    if (glass.envMap !== scene.environment) {
      glass.envMap = scene.environment;
      glass.needsUpdate = true;
    }
    // On the dark ground the glass catches a little more of the room's light.
    glass.envMapIntensity = dark ? 2 : 1.6;

    const t = state.clock.elapsedTime;
    const p = pointer.current;
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 4);
    tilt.current.x += ((p.near && !still ? p.x : 0) - tilt.current.x) * k;
    tilt.current.y += ((p.near && !still ? p.y : 0) - tilt.current.y) * k;

    if (body.current) body.current.position.y = still ? 0 : Math.sin(t * 0.9) * 0.02;
    if (inner.current) {
      const sway = still ? 0 : Math.sin(t * 0.4) * 0.35;
      inner.current.rotation.set(-tilt.current.y * 0.35, sway + tilt.current.x * 0.5, 0);
    }
    // The room behind slides a touch the other way, so the refraction swims.
    if (drift.current) drift.current.position.set(-tilt.current.x * 0.25, tilt.current.y * 0.15, 0);
  });

  return (
    <>
      <RoomBehind map={map} drift={drift} />
      <group ref={body}>
        <mesh material={glass}>
          <sphereGeometry args={[RADIUS, 96, 64]} />
        </mesh>
        {/* Opaque on purpose: three leaves transparent objects out of the
            pass the glass refracts. */}
        <group ref={inner}>
          <mesh>
            <planeGeometry args={[0.42, 0.2625]} />
            <meshBasicMaterial map={map} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </>
  );
}

// Lit like the room: warm lamps overhead, a cool rim from behind, dark wood
// all round. Captured once into the environment map the glass reflects.
function RoomLight() {
  return (
    <Environment frames={1} resolution={128}>
      <color attach="background" args={["#2b1c14"]} />
      {/* The lamp shades: the bright ellipses on the shoulders of the orbs. */}
      {/* Most of the left half is off-screen, so the lamps sit up and to the right. */}
      <Lightformer form="circle" color="#fff3e2" intensity={14} position={[1.1, 2.4, 2.2]} scale={0.6} />
      <Lightformer form="circle" color="#ffc98a" intensity={8} position={[2.6, 0.6, 1.4]} scale={0.3} />
      <Lightformer form="circle" color="#ffc98a" intensity={4} position={[-2, 2.2, -0.6]} scale={0.7} />
      <Lightformer form="rect" color="#fff0dc" intensity={2.5} position={[2.5, 1.5, 3]} scale={[2.4, 1.2, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#cfe3ff" intensity={3} position={[0, 1.2, -3]} scale={[3, 1.4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#4a2116" intensity={1} position={[0, -2.5, 0]} rotation-x={-Math.PI / 2} scale={[6, 6, 1]} />
    </Environment>
  );
}

function Dive({ on, pad }: { on: boolean; pad: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const home = cameraZ(pad);
  useEffect(() => {
    if (on) setDpr(Math.min(4, window.devicePixelRatio * 2.5));
  }, [on, setDpr]);
  useFrame(({ camera }, dt) => {
    // Up to the edge of the canvas pad, never so close the sphere clips.
    const to = on ? cameraZ(pad / 1.1) : home;
    camera.position.z += (to - camera.position.z) * (1 - Math.exp(-Math.min(dt, 0.1) * 3));
  });
  return null;
}

function Pacer({ still, pointer, diving }: { still: boolean; pointer: MutableRefObject<OrbPointer>; diving: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  // Demand rendering: one frame and done when motion is reduced, otherwise
  // about 30fps for the float and every frame while the cursor is close.
  // rAF stops on a hidden tab, so a background tab costs nothing.
  useEffect(() => {
    if (still) {
      invalidate();
      return;
    }
    let last = 0;
    let id = requestAnimationFrame(function tick(now) {
      id = requestAnimationFrame(tick);
      if (!pointer.current.near && !diving && now - last < 32) return;
      last = now;
      invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [still, pointer, diving, invalidate]);
  return null;
}

export default function RoomOrbScene({ poster, pad, still, dark, diving, pointer, onReady }: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ fov: FOV, position: [0, 0, cameraZ(pad)], near: 0.1, far: 10 }}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <pointLight color="#ffc98a" intensity={14} distance={9} decay={1.6} position={[0.9, 1.5, 1.6]} />
      <spotLight color="#fff0dc" intensity={30} distance={16} angle={0.6} penumbra={0.6} decay={1.4} position={[2, 3, 3]} />
      <spotLight color="#cfe3ff" intensity={40} distance={10} angle={0.42} penumbra={0.8} decay={1.2} position={[-0.6, 1.4, -2.5]} />
      <hemisphereLight args={["#ffe2c0", "#2a1c14", 0.25]} />
      <Suspense fallback={null}>
        <RoomLight />
        <Orb poster={poster} still={still} dark={dark} pointer={pointer} onReady={onReady} />
      </Suspense>
      <Dive on={diving} pad={pad} />
      <Pacer still={still} pointer={pointer} diving={diving} />
    </Canvas>
  );
}
