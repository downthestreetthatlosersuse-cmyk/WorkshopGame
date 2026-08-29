import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Car } from "../game/types";
import { useGame } from "../game/store";
import type { CarFx } from "./CarMesh";
import { Mist, Sparks } from "./CarMesh";
import {
  CarRustSpots, CarShadow, EngineBay, GroundRings, JackStands, Wheel,
  extrudeBody, paintState, type RustSpotDef,
} from "./carFx";

/* Meridian 390 — big three-box sedan, same flat extruded-silhouette language as the Fuchs.
   u = 0 rear … 4.7 front; z = u − 2.35. */
const BODY_PTS: [number, number][] = [
  [0.06, 0.38], [0.02, 0.70], [0.34, 0.78],      // boot face & deck
  [1.32, 0.78], [1.52, 0.82],                     // rear glass base
  [3.12, 0.82],                                   // cowl
  [3.32, 0.77], [4.42, 0.77],                     // bonnet line
  [4.62, 0.60], [4.56, 0.38],                     // nose
];
const GLASS_PTS: [number, number][] = [
  [1.60, 0.84], [1.84, 1.17], [2.94, 1.17], [3.16, 0.84],
];

const RUST: RustSpotDef[] = [
  { p: [0.81, 0.34, 0.4], s: 0.3, zone: "structure" },
  { p: [-0.81, 0.34, -0.6], s: 0.28, zone: "structure" },
  { p: [0.81, 0.34, -1.2], s: 0.26, zone: "structure" },
  { p: [-0.81, 0.34, 0.9], s: 0.3, zone: "structure" },
  { p: [0.4, 0.05, -0.4], s: 0.42, zone: "structure" },
  { p: [-0.35, 0.05, 0.6], s: 0.4, zone: "structure" },
  { p: [0.15, 0.05, -1.5], s: 0.42, zone: "structure" },
  { p: [0.6, 0.72, 1.95], s: 0.22, zone: "body" },
  { p: [-0.6, 0.72, 1.9], s: 0.2, zone: "body" },
  { p: [0.5, 0.76, -1.85], s: 0.24, zone: "body" },
  { p: [-0.45, 0.76, -1.8], s: 0.22, zone: "body" },
  { p: [0.79, 0.55, -1.6], s: 0.2, zone: "body" },
  { p: [-0.79, 0.55, 1.2], s: 0.2, zone: "body" },
];

export function MeridianMesh({ car, fx }: { car: Car; fx: CarFx }) {
  const group = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const liftY = useRef(0);
  const p = paintState(car);

  const bodyGeo = useMemo(() => extrudeBody(BODY_PTS, 1.62, 4.7), []);
  const glassGeo = useMemo(() => extrudeBody(GLASS_PTS, 1.46, 4.7), []);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.exp(-dt * 7);
    g.position.x += (car.x - g.position.x) * k;
    g.position.z += (car.z - g.position.z) * k;
    let dr = car.rot - g.rotation.y;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    g.rotation.y += dr * k;

    const targetY = fx.lift ? 1.05 : fx.stands ? 0.5 : 0;
    liftY.current += (targetY - liftY.current) * (1 - Math.exp(-dt * 5));
    g.position.y = liftY.current;

    if (hood.current) {
      const target = car.flags.hoodOpen ? -1.0 : 0;
      hood.current.rotation.x += (target - hood.current.rotation.x) * (1 - Math.exp(-dt * 6));
    }
  });

  const trim = car.trim;
  const upmarket = trim === "Executive" || trim === "Regent";
  const wheelStyle =
    trim === "Regent" ? (car.options.alloys ? ("turbine" as const) : ("cover" as const))
    : trim === "Executive" ? ("cover" as const)
    : car.options.alloys ? ("cover" as const) : ("steel" as const);

  return (
    <group
      ref={group}
      position={[car.x, 0, car.z]}
      rotation={[0, car.rot, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        useGame.getState().selectCar(car.id);
      }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = "default"; }}
    >
      <CarShadow w={2.0} l={5.0} />

      {/* body shell */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
      </mesh>

      {/* greenhouse glass */}
      {!car.flags.glassOut ? (
        <mesh geometry={glassGeo} castShadow>
          <meshStandardMaterial color="#20262c" roughness={0.15} metalness={0.6} />
        </mesh>
      ) : (
        <mesh geometry={glassGeo}>
          <meshStandardMaterial color="#14181c" roughness={1} />
        </mesh>
      )}

      {/* roof panel */}
      <mesh position={[0, 1.18, 0.03]} castShadow>
        <boxGeometry args={[1.3, 0.05, 1.62]} />
        <meshStandardMaterial color={trim === "Regent" ? "#23252a" : p.color} roughness={trim === "Regent" ? 0.75 : p.rough} metalness={trim === "Regent" ? 0.05 : p.metal} />
      </mesh>

      {/* chrome beltline (Executive / Regent) */}
      {upmarket && (
        <mesh position={[0, 0.815, 0.02]}>
          <boxGeometry args={[1.66, 0.03, 3.55]} />
          <meshStandardMaterial color="#c9ced3" roughness={0.28} metalness={0.85} />
        </mesh>
      )}

      {/* bonnet — hinged at the cowl */}
      <group ref={hood} position={[0, 0.77, 0.97]}>
        <mesh position={[0, 0.02, 0.55]} castShadow>
          <boxGeometry args={[1.56, 0.05, 1.12]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
        </mesh>
      </group>
      {/* engine bay */}
      <mesh position={[0, 0.58, 1.5]}>
        <boxGeometry args={[1.42, 0.28, 1.02]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>
      <EngineBay car={car} z={1.5} len={0.95} y={0.5} h={0.4} />

      {/* grille + headlights */}
      <mesh position={[0, 0.6, 2.33]}>
        <boxGeometry args={[1.3, 0.18, 0.06]} />
        <meshStandardMaterial color="#22262b" roughness={0.5} metalness={0.3} />
      </mesh>
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.62, 2.34]}>
          <boxGeometry args={[0.34, 0.12, 0.05]} />
          <meshStandardMaterial color="#dfe6e8" roughness={0.15} metalness={0.4} />
        </mesh>
      ))}
      {[-0.86, 0.86].map((x) => (
        <mesh key={`i${x}`} position={[x, 0.58, 2.33]}>
          <boxGeometry args={[0.12, 0.09, 0.05]} />
          <meshStandardMaterial color="#d98a2b" roughness={0.35} emissive="#7a4a10" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* door handles — four doors */}
      {[-0.83, 0.83].map((x) =>
        [0.35, -0.7].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.68, z]}>
            <boxGeometry args={[0.05, 0.035, 0.2]} />
            <meshStandardMaterial color={upmarket ? "#c9ced3" : "#2c3036"} roughness={0.3} metalness={0.7} />
          </mesh>
        )),
      )}
      {/* mirrors */}
      {[-0.87, 0.87].map((x) => (
        <mesh key={`m${x}`} position={[x, 0.93, 0.9]}>
          <boxGeometry args={[0.14, 0.1, 0.12]} />
          <meshStandardMaterial color="#1d2126" roughness={0.6} />
        </mesh>
      ))}

      {/* tail lights */}
      {[-0.56, 0.56].map((x) => (
        <mesh key={`t${x}`} position={[x, 0.66, -2.34]}>
          <boxGeometry args={[0.38, 0.14, 0.05]} />
          <meshStandardMaterial color="#8c1f1a" roughness={0.3} emissive="#4a100d" emissiveIntensity={0.3} />
        </mesh>
      ))}

      {/* bumpers */}
      <mesh position={[0, 0.42, 2.34]}>
        <boxGeometry args={[1.7, 0.13, 0.12]} />
        <meshStandardMaterial color={upmarket ? "#c9ced3" : "#2c3036"} roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.42, -2.36]}>
        <boxGeometry args={[1.7, 0.13, 0.12]} />
        <meshStandardMaterial color={upmarket ? "#c9ced3" : "#2c3036"} roughness={0.3} metalness={0.7} />
      </mesh>
      {/* exhaust tip */}
      <mesh position={[0.5, 0.22, -2.42]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
        <meshStandardMaterial color="#8b929b" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* wheels */}
      {!car.flags.wheelsOff ? (
        <>
          <Wheel x={-0.74} z={1.5} y={0.36} r={0.36} style={wheelStyle} />
          <Wheel x={0.74} z={1.5} y={0.36} r={0.36} style={wheelStyle} />
          <Wheel x={-0.74} z={-1.5} y={0.36} r={0.36} style={wheelStyle} />
          <Wheel x={0.74} z={-1.5} y={0.36} r={0.36} style={wheelStyle} />
        </>
      ) : (
        <>
          {[1.5, -1.5].map((z) =>
            [-0.74, 0.74].map((x) => (
              <mesh key={`h${x}${z}`} position={[x, 0.19, z]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.17, 0.17, 0.16, 12]} />
                <meshStandardMaterial color="#5a5f66" roughness={0.6} metalness={0.5} />
              </mesh>
            )),
          )}
        </>
      )}

      {fx.stands && <JackStands liftY={liftY.current} />}
      <CarRustSpots car={car} spots={RUST} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />
      <GroundRings selected={fx.selected} running={fx.running} />
    </group>
  );
}
