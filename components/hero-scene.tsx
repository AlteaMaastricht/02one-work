"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/* ------------------------------------------------------------------------------------------------
   Front-page scene: a pale studio set of plinths and walls, with iridescent glass forms drifting
   through it. The glass zero holds one amber point of intent; the glass one stands on its plinth.
   Real-time three.js: transmission at reduced resolution, static shadows, paused off screen and
   drawn once for reduced motion.
------------------------------------------------------------------------------------------------ */

const SET = "#e4e2dc";
const BG = "#e3e1db";
const AMBER = "#f5a524";

/* A small studio for the glass to reflect: a grey room, white strip lights and three soft
   coloured panels, which the glass turns into iridescent edges. */
function studioScene() {
  const room = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: "#bdbab3", side: THREE.BackSide }));
  room.add(box);
  const panel = (w: number, h: number, color: string, power: number, pos: [number, number, number], look: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); room.add(m);
  };
  panel(14, 1.2, "#ffffff", 7, [0, 9.5, -3]);
  panel(14, 1.2, "#ffffff", 5, [0, 9.5, 3]);
  panel(6, 8, "#a993ff", 3.6, [-9.5, 2, 0]);
  panel(6, 8, "#ffb984", 3.8, [9.5, 2, -1]);
  panel(8, 5, "#8fdcff", 3.2, [0, 2, -9.5]);
  panel(10, 4, "#ffffff", 2.0, [0, 3, 9.5]);
  panel(20, 20, "#5c5a55", 1, [0, -9.8, 0], [0, 10, 0]);
  return room;
}

function Studio() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = studioScene();
    const env = pmrem.fromScene(room, 0.02);
    scene.environment = env.texture;
    pmrem.dispose();
    room.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    scene.environmentIntensity = 0.55;
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.Fog(BG, 30, 60);
    gl.transmissionResolutionScale = 0.6;
    gl.toneMappingExposure = 1.0;
    // Only the fixed stage casts shadows. The moving glass uses the environment map.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => {
      env.dispose();
      scene.environment = null;
    };
  }, [gl, scene, invalidate]);
  return null;
}

function useGlass() {
  return useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#ffffff", metalness: 0, roughness: 0.02, transmission: 1, thickness: 2.4, ior: 1.52,
    attenuationColor: new THREE.Color("#eef0ff"), attenuationDistance: 5,
    iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [100, 1000], dispersion: 11,
    clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 1.9,
  }), []);
}

function Drift({ position, phase, bob = 0.18, speed = 0.5, spin = [0, 0.12, 0], tilt = [0, 0, 0], rock = 0, children }: {
  position: [number, number, number]; phase: number; bob?: number; speed?: number; spin?: [number, number, number]; tilt?: [number, number, number]; rock?: number; children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  // React Three Fiber resets its clock when the render loop resumes.
  const elapsed = useRef(phase);
  useFrame((state, dt) => {
    const g = ref.current; if (!g) return;
    if (state.frameloop === "always") elapsed.current += Math.min(dt, 0.1);
    const t = elapsed.current;
    g.position.y = position[1] + Math.sin(t * speed) * bob;
    g.rotation.set(tilt[0] + t * spin[0], tilt[1] + t * spin[1] + Math.sin(t * 0.32) * rock, tilt[2] + t * spin[2]);
  });
  return <group ref={ref} position={position}>{children}</group>;
}

function Block({ size, position }: { size: [number, number, number]; position: [number, number, number] }) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={SET} roughness={0.92} /></mesh>;
}

function Rig({ interactive }: { interactive: boolean }) {
  const { camera, size } = useThree();
  /* Frame the set up and to the right, clear of the headline. */
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const portrait = size.width / size.height < 0.9;
    cam.setViewOffset(size.width, size.height, portrait ? 0 : -size.width * 0.17, size.height * (portrait ? 0.2 : 0.1), size.width, size.height);
    return () => cam.clearViewOffset();
  }, [camera, size]);
  const elapsed = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const eased = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!interactive || !window.matchMedia("(pointer: fine)").matches) return;
    const move = (e: PointerEvent) => { pointer.current.x = e.clientX / window.innerWidth - 0.5; pointer.current.y = e.clientY / window.innerHeight - 0.5; };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [interactive]);
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-dt * 2.2);
    eased.current.x += (pointer.current.x - eased.current.x) * k;
    eased.current.y += (pointer.current.y - eased.current.y) * k;
    if (state.frameloop === "always") elapsed.current += Math.min(dt, 0.1);
    const t = elapsed.current;
    const aspect = size.width / size.height;
    const portrait = aspect < 0.9;
    const dist = portrait ? 24 : aspect < 1.4 ? 19 : 16.5;
    const a = 0.74 + Math.sin(t * 0.06) * 0.07 + eased.current.x * 0.08;
    camera.position.set(Math.sin(a) * dist, (portrait ? 12 : 9.5) - eased.current.y * 0.8, Math.cos(a) * dist);
    camera.lookAt(0, 1.8, 0);
  });
  return null;
}

function Stage() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color={SET} roughness={0.95} /></mesh>
      <Block size={[16, 4.2, 0.35]} position={[0, 2.1, -4.6]} />
      <Block size={[0.35, 4.2, 12]} position={[-6.2, 2.1, 1.2]} />
      <Block size={[5.2, 0.6, 3.2]} position={[-0.4, 0.3, 0.5]} />
      <Block size={[2.6, 1.6, 2.2]} position={[2.8, 0.8, -1.9]} />
      <Block size={[3.2, 1.1, 1.7]} position={[-3.3, 0.55, -2.4]} />
      <Block size={[1.8, 0.3, 1.2]} position={[-3.0, 0.15, 2.4]} />
      <Block size={[1.2, 2.4, 1.2]} position={[4.6, 1.2, 1.4]} />
    </group>
  );
}

function Forms() {
  const glass = useGlass();
  useEffect(() => () => glass.dispose(), [glass]);
  return (
    <group>
      {/* The zero, turned towards the viewer, with one point of intent at its centre. */}
      <Drift position={[0, 3.1, 0.2]} phase={0} bob={0.2} speed={0.42} spin={[0, 0, 0]} tilt={[0.06, 0.74, 0.04]} rock={0.42}>
        <mesh material={glass}><torusGeometry args={[1.55, 0.5, 64, 160]} /></mesh>
        <mesh><sphereGeometry args={[0.13, 32, 16]} /><meshBasicMaterial color={AMBER} toneMapped={false} /></mesh>
        <pointLight color={AMBER} intensity={5} distance={6} decay={2} />
      </Drift>
      {/* The one, standing on its plinth. */}
      <Drift position={[3.1, 3.5, -2.3]} phase={1.3} bob={0.1} speed={0.35} spin={[0, 0, 0]} tilt={[0, 0.74, 0]} rock={0.3}>
        <mesh material={glass}><boxGeometry args={[0.8, 3.8, 0.8]} /></mesh>
      </Drift>
      <Drift position={[-3.1, 2.9, 1.7]} phase={2.1} bob={0.24} speed={0.5} spin={[0, 0.2, 0]} tilt={[0.16, 0, -0.1]}>
        <mesh material={glass}><coneGeometry args={[1.3, 2.2, 4]} /></mesh>
      </Drift>
      <Drift position={[-2.6, 4.7, -2.6]} phase={3.4} bob={0.22} speed={0.42} spin={[0.04, 0.1, 0]} tilt={[0.5, 0, 0.95]}>
        <mesh material={glass}><cylinderGeometry args={[0.68, 0.68, 3.0, 3]} /></mesh>
      </Drift>
      <Drift position={[2.3, 5.4, 2.2]} phase={4.2} bob={0.28} speed={0.55} spin={[0.12, 0.18, 0]}>
        <mesh material={glass}><octahedronGeometry args={[0.8]} /></mesh>
      </Drift>
      <Drift position={[4.7, 3.3, 1.5]} phase={5.1} bob={0.16} speed={0.48} spin={[0.08, -0.14, 0.05]}>
        <mesh material={glass}><boxGeometry args={[1.0, 1.0, 1.0]} /></mesh>
      </Drift>
    </group>
  );
}

export default function HeroScene({ reduced, visible }: { reduced: boolean; visible: boolean }) {
  const [ready, setReady] = useState(false);
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  return (
    <div className="hero-scene" data-ready={ready ? "" : undefined}>
      <Canvas
        shadows
        frameloop={!visible ? "never" : reduced ? "demand" : "always"}
        camera={{ fov: 30, near: 0.5, far: 120, position: [15, 12, 16] }}
        dpr={[1, coarse ? 1.25 : 1.5]}
        resize={{ offsetSize: true }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ gl }) => { gl.setClearColor(BG); gl.shadowMap.type = THREE.VSMShadowMap; requestAnimationFrame(() => setReady(true)); }}
        fallback={null}
      >
        <Studio />
        <hemisphereLight args={["#ffffff", "#cfcac0", 0.25]} />
        <directionalLight position={[8, 12, 3]} intensity={3} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-radius={14} shadow-blurSamples={16}
          shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={30} />
        <Rig interactive={visible && !reduced} />
        <Stage />
        <Forms />
      </Canvas>
    </div>
  );
}
