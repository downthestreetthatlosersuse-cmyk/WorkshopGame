import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Car } from "../game/types";
import { useGame } from "../game/store";
import type { CarFx } from "./CarMesh";
import { Mist, Sparks } from "./CarMesh";
import {
  CarRustSpots, CarShadow, EngineBay, GroundRings, JackStands, Wheel, paintState,
  type RustSpotDef,
} from "./carFx";

/* Falcon rust catalogue — sills, arches, boot lid, front fenders */
const FALCON_RUST: RustSpotDef[] = [
  { p: [0.94, 0.34, 0.4], s: 0.3, zone: "structure" },
  { p: [-0.94, 0.34, -0.6], s: 0.28, zone: "structure" },
  { p: [0.94, 0.34, -1.2], s: 0.26, zone: "structure" },
  { p: [-0.94, 0.34, 0.9], s: 0.3, zone: "structure" },
  { p: [0.4, 0.05, -0.4], s: 0.42, zone: "structure" },
  { p: [-0.35, 0.05, 0.6], s: 0.4, zone: "structure" },
  { p: [0.15, 0.05, -1.5], s: 0.42, zone: "structure" },
  { p: [0.75, 0.72, 1.7], s: 0.24, zone: "body" },
  { p: [-0.75, 0.72, 1.75], s: 0.22, zone: "body" },
  { p: [0.5, 0.86, -1.95], s: 0.26, zone: "body" },
  { p: [-0.45, 0.86, -1.9], s: 0.24, zone: "body" },
  { p: [0.92, 0.55, -1.7], s: 0.22, zone: "body" },
  { p: [-0.92, 0.55, 1.2], s: 0.22, zone: "body" },
];

const CHROME = "#c9ced3";

export function FalconMesh({ car, fx }: { car: Car; fx: CarFx }) {
  const group = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const liftY = useRef(0);
  const p = paintState(car);
  const trim = car.trim;
  const isGhia = trim === "Ghia";
  const isFairmont = trim === "Fairmont";
  const wheelStyle = isGhia ? (car.options.alloys ? "turbine" as const : "cover" as const) : isFairmont ? ("cover" as const) : car.options.alloys ? ("cover" as const) : ("steel" as const);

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
      const target = car.flags.hoodOpen ? -1.05 : 0;
      hood.current.rotation.x += (target - hood.current.rotation.x) * (1 - Math.exp(-dt * 6));
    }
  });

  const glass = !car.flags.glassOut;
  const chromeLine = isFairmont || isGhia;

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
      <CarShadow w={1.9} l={4.8} />

      {/* ---------- lower hull ---------- */}
      <mesh position={[0, 0.52, 0.02]} castShadow>
        <boxGeometry args={[1.86, 0.44, 4.55]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
      </mesh>
      {/* rocker panels */}
      {[-0.94, 0.94].map((x) => (
        <mesh key={x} position={[x, 0.26, 0.02]}>
          <boxGeometry args={[0.06, 0.14, 3.9]} />
          <meshStandardMaterial color="#1d2126" roughness={0.8} />
        </mesh>
      ))}

      {/* ---------- nose & grille ---------- */}
      <mesh position={[0, 0.6, 2.24]} castShadow>
        <boxGeometry args={[1.8, 0.34, 0.14]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
      </mesh>
      {/* grille surround + slats */}
      <mesh position={[0, 0.62, 2.32]}>
        <boxGeometry args={[1.42, 0.2, 0.05]} />
        <meshStandardMaterial color="#22262b" roughness={0.5} metalness={0.3} />
      </mesh>
      {[-0.56, -0.28, 0, 0.28, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.62, 2.35]}>
          <boxGeometry args={[0.05, 0.16, 0.02]} />
          <meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.85} />
        </mesh>
      ))}
      {/* hood bird ornament */}
      <group position={[0, 0.86, 2.22]} scale={0.8}>
        <mesh rotation={[0, 0, 0.5]} position={[-0.04, 0, 0]}>
          <boxGeometry args={[0.12, 0.015, 0.05]} />
          <meshStandardMaterial color={CHROME} roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, -0.5]} position={[0.04, 0, 0]}>
          <boxGeometry args={[0.12, 0.015, 0.05]} />
          <meshStandardMaterial color={CHROME} roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[0, -0.015, 0.03]}>
          <boxGeometry args={[0.02, 0.02, 0.06]} />
          <meshStandardMaterial color={CHROME} roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
      {/* headlights + indicators */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.64, 2.32]}>
          <boxGeometry args={[0.34, 0.13, 0.05]} />
          <meshStandardMaterial color="#dfe6e8" roughness={0.15} metalness={0.4} />
        </mesh>
      ))}
      {[-0.88, 0.88].map((x) => (
        <mesh key={`i${x}`} position={[x, 0.6, 2.32]}>
          <boxGeometry args={[0.12, 0.1, 0.05]} />
          <meshStandardMaterial color="#d98a2b" roughness={0.35} emissive="#7a4a10" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* ---------- hood (hinged at cowl, opens forward-up) ---------- */}
      <group ref={hood} position={[0, 0.8, 0.95]}>
        <mesh position={[0, 0, 0.65]} castShadow>
          <boxGeometry args={[1.74, 0.05, 1.35]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
        </mesh>
      </group>
      {/* engine bay recess */}
      <mesh position={[0, 0.56, 1.6]}>
        <boxGeometry args={[1.6, 0.3, 1.3]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>
      <EngineBay car={car} z={1.6} len={1.05} y={0.48} h={0.38} />

      {/* ---------- greenhouse ---------- */}
      {/* roof */}
      <mesh position={[0, 1.34, -0.35]} castShadow>
        <boxGeometry args={[1.42, 0.06, 1.95]} />
        <meshStandardMaterial color={isGhia ? "#23252a" : p.color} roughness={isGhia ? 0.75 : p.rough} metalness={isGhia ? 0.05 : p.metal} />
      </mesh>
      {isGhia && (
        <mesh position={[0, 1.3, 0.63]}>
          <boxGeometry args={[1.44, 0.03, 0.04]} />
          <meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.85} />
        </mesh>
      )}
      {/* pillars */}
      {[-0.72, 0.72].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.08, 0.55]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.09, 0.62, 0.09]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
          </mesh>
          <mesh position={[x, 1.08, -1.25]} rotation={[-0.42, 0, 0]}>
            <boxGeometry args={[0.09, 0.6, 0.09]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
          </mesh>
          <mesh position={[x, 1.1, -0.35]}>
            <boxGeometry args={[0.08, 0.56, 1.6]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
          </mesh>
        </group>
      ))}
      {/* glass */}
      {glass && (
        <>
          <mesh position={[0, 1.08, 0.68]} rotation={[-0.48, 0, 0]}>
            <boxGeometry args={[1.42, 0.03, 0.72]} />
            <meshStandardMaterial color="#20262c" roughness={0.1} metalness={0.6} />
          </mesh>
          <mesh position={[0, 1.08, -1.38]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[1.42, 0.03, 0.62]} />
            <meshStandardMaterial color="#20262c" roughness={0.1} metalness={0.6} />
          </mesh>
          {[-0.79, 0.79].map((x) => (
            <mesh key={x} position={[x, 1.09, -0.35]}>
              <boxGeometry args={[0.03, 0.42, 1.55]} />
              <meshStandardMaterial color="#20262c" roughness={0.1} metalness={0.6} />
            </mesh>
          ))}
        </>
      )}
      {/* chrome beltline */}
      {chromeLine && (
        <mesh position={[0, 0.81, 0.02]}>
          <boxGeometry args={[1.9, 0.035, 3.95]} />
          <meshStandardMaterial color={CHROME} roughness={0.28} metalness={0.85} />
        </mesh>
      )}
      {/* door handles (4 doors) */}
      {[-0.95, 0.95].map((x) =>
        [0.45, -0.6].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.68, z]}>
            <boxGeometry args={[0.05, 0.035, 0.2]} />
            <meshStandardMaterial color={chromeLine ? CHROME : "#2c3036"} roughness={0.3} metalness={0.7} />
          </mesh>
        )),
      )}
      {/* mirrors */}
      {[-0.98, 0.98].map((x) => (
        <mesh key={`m${x}`} position={[x, 0.95, 0.85]}>
          <boxGeometry args={[0.14, 0.1, 0.12]} />
          <meshStandardMaterial color="#1d2126" roughness={0.6} />
        </mesh>
      ))}

      {/* ---------- boot ---------- */}
      <mesh position={[0, 0.72, -1.95]} castShadow>
        <boxGeometry args={[1.8, 0.42, 0.72]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
      </mesh>
      <mesh position={[0, 0.93, -1.98]}>
        <boxGeometry args={[1.7, 0.04, 0.62]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} />
      </mesh>
      {isGhia && (
        <mesh position={[0, 0.97, -1.7]}>
          <boxGeometry args={[1.3, 0.05, 0.14]} />
          <meshStandardMaterial color="#14161a" roughness={0.6} />
        </mesh>
      )}
      {/* taillights */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={`t${x}`} position={[x, 0.74, -2.32]}>
          <boxGeometry args={[0.38, 0.16, 0.05]} />
          <meshStandardMaterial color="#8c1f1a" roughness={0.3} emissive="#4a100d" emissiveIntensity={0.3} />
        </mesh>
      ))}

      {/* ---------- bumpers ---------- */}
      <mesh position={[0, 0.4, 2.36]}>
        <boxGeometry args={[1.92, 0.14, 0.14]} />
        <meshStandardMaterial color={isGhia || isFairmont ? CHROME : "#2c3036"} roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.4, -2.36]}>
        <boxGeometry args={[1.92, 0.14, 0.14]} />
        <meshStandardMaterial color={isGhia || isFairmont ? CHROME : "#2c3036"} roughness={0.3} metalness={0.7} />
      </mesh>
      {/* exhaust tip */}
      <mesh position={[0.5, 0.2, -2.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
        <meshStandardMaterial color="#8b929b" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* ---------- wheels ---------- */}
      {!car.flags.wheelsOff ? (
        <>
          <Wheel x={-0.78} z={1.5} y={0.34} r={0.34} style={wheelStyle} />
          <Wheel x={0.78} z={1.5} y={0.34} r={0.34} style={wheelStyle} />
          <Wheel x={-0.78} z={-1.5} y={0.34} r={0.34} style={wheelStyle} />
          <Wheel x={0.78} z={-1.5} y={0.34} r={0.34} style={wheelStyle} />
        </>
      ) : (
        <>
          {[1.5, -1.5].map((z) =>
            [-0.78, 0.78].map((x) => (
              <mesh key={`h${x}${z}`} position={[x, 0.18, z]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.16, 0.16, 0.16, 12]} />
                <meshStandardMaterial color="#5a5f66" roughness={0.6} metalness={0.5} />
              </mesh>
            )),
          )}
        </>
      )}

      {fx.stands && <JackStands liftY={liftY.current} />}
      <CarRustSpots car={car} spots={FALCON_RUST} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />
      <GroundRings selected={fx.selected} running={fx.running} />
    </group>
  );
}
