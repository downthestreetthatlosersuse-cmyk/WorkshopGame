import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Staff } from "../game/types";
import { useGame } from "../game/store";

const SUITS = ["#31568a", "#7a4a8f", "#1f6b46", "#8f5a1f", "#5a6b7a", "#703a3a"];

function Figure({ color, goal, working, isYou }: { color: string; goal: [number, number]; working: boolean; isYou: boolean }) {
  const group = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const phase = useRef(Math.random() * 10);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const dx = goal[0] - g.position.x;
    const dz = goal[1] - g.position.z;
    const dist = Math.hypot(dx, dz);
    const k = 1 - Math.exp(-dt * 5);
    const moving = dist > 0.12;
    if (moving) {
      const step = Math.min(dist, 3.2 * dt);
      g.position.x += (dx / dist) * step;
      g.position.z += (dz / dist) * step;
      g.rotation.y = Math.atan2(dx, dz);
      g.position.y = Math.abs(Math.sin(state.clock.elapsedTime * 9 + phase.current)) * 0.05;
    } else {
      g.position.y += (0 - g.position.y) * k;
      if (working) g.rotation.y += Math.sin(state.clock.elapsedTime * 0.7 + phase.current) * 0.002;
    }
    const t = state.clock.elapsedTime;
    if (armL.current && armR.current) {
      if (working && !moving) {
        armL.current.rotation.x = -1.1 + Math.sin(t * 7 + phase.current) * 0.5;
        armR.current.rotation.x = -1.1 + Math.cos(t * 7 + phase.current) * 0.5;
      } else if (moving) {
        armL.current.rotation.x = Math.sin(t * 9 + phase.current) * 0.6;
        armR.current.rotation.x = -Math.sin(t * 9 + phase.current) * 0.6;
      } else {
        armL.current.rotation.x += (0 - armL.current.rotation.x) * k;
        armR.current.rotation.x += (0 - armR.current.rotation.x) * k;
      }
    }
  });

  return (
    <group ref={group} position={[goal[0], 0, goal[1]]}>
      {/* legs */}
      <mesh position={[-0.08, 0.26, 0]} castShadow><boxGeometry args={[0.11, 0.52, 0.13]} /><meshStandardMaterial color="#2c3138" roughness={0.9} /></mesh>
      <mesh position={[0.08, 0.26, 0]} castShadow><boxGeometry args={[0.11, 0.52, 0.13]} /><meshStandardMaterial color="#2c3138" roughness={0.9} /></mesh>
      {/* torso */}
      <mesh position={[0, 0.78, 0]} castShadow><boxGeometry args={[0.36, 0.5, 0.22]} /><meshStandardMaterial color={isYou ? "#d8952a" : color} roughness={0.85} /></mesh>
      {/* arms */}
      <group ref={armL} position={[-0.24, 0.98, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow><boxGeometry args={[0.1, 0.42, 0.12]} /><meshStandardMaterial color={isYou ? "#c07f1c" : color} roughness={0.85} /></mesh>
      </group>
      <group ref={armR} position={[0.24, 0.98, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow><boxGeometry args={[0.1, 0.42, 0.12]} /><meshStandardMaterial color={isYou ? "#c07f1c" : color} roughness={0.85} /></mesh>
      </group>
      {/* head + cap */}
      <mesh position={[0, 1.2, 0]} castShadow><sphereGeometry args={[0.13, 12, 10]} /><meshStandardMaterial color="#d9b592" roughness={0.8} /></mesh>
      <mesh position={[0, 1.28, 0.02]}><boxGeometry args={[0.24, 0.09, 0.26]} /><meshStandardMaterial color={isYou ? "#8a5c10" : "#22262c"} roughness={0.9} /></mesh>
      <mesh position={[0, 1.25, 0.17]}><boxGeometry args={[0.22, 0.04, 0.12]} /><meshStandardMaterial color={isYou ? "#8a5c10" : "#22262c"} roughness={0.9} /></mesh>
    </group>
  );
}

function goalFor(jobCar: { x: number; z: number; rot: number } | null, home: [number, number]): [number, number] {
  if (!jobCar) return home;
  const ox = Math.cos(jobCar.rot) * 1.05;
  const oz = -Math.sin(jobCar.rot) * 1.05;
  return [jobCar.x + ox + 0.2, jobCar.z + oz];
}

export function Workers() {
  const staff = useGame((s) => s.staff);
  const youJob = useGame((s) => s.youJob);
  const cars = useGame((s) => s.cars);
  const jobs = useGame((s) => s.jobs);
  const garageLevel = useGame((s) => s.garageLevel);
  const hz = 6 + garageLevel * 1.5;

  const carOf = (workerJobId: number | null) => {
    if (workerJobId == null) return null;
    const job = jobs.find((j) => j.id === workerJobId);
    if (!job) return null;
    return cars.find((c) => c.id === job.carId) ?? null;
  };

  const youCar = carOf(youJob);
  const you = useGame((s) => s.you);
  void you;

  return (
    <group>
      <Figure
        color="#d8952a"
        isYou
        working={youJob != null}
        goal={goalFor(youCar, [1.0, hz])}
      />
      {staff.map((w: Staff, i: number) => (
        <Figure
          key={w.id}
          color={SUITS[i % SUITS.length]}
          isYou={false}
          working={w.job != null}
          goal={goalFor(carOf(w.job), [w.hx, w.hz])}
        />
      ))}
    </group>
  );
}
