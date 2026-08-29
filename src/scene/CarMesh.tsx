import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Car } from "../game/types";
import { useGame } from "../game/store";
import {
  BareHub, CarRustSpots, CarShadow, EngineBay, GroundRings, JackStands, VoxelWheel,
  paintState, type RustSpotDef,
} from "./carFx";

export interface CarFx {
  lift: boolean;
  stands: boolean;
  weld: boolean;
  paint: boolean;
  selected: boolean;
  running: boolean; // job active on this car
}

/* weld sparks */
export function Sparks({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.visible = on;
    if (!on) return;
    ref.current.children.forEach((c, i) => {
      const m = c as THREE.Mesh;
      const k = (t * 2.2 + i * 0.61) % 1;
      m.position.set(Math.sin(i * 7.3) * 0.5 * k, 0.4 + k * 1.0 - k * k * 1.4, Math.cos(i * 5.1) * 0.5 * k);
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
      const s = 0.05 * (1 - k * 0.6);
      m.scale.setScalar(s / 0.05);
    });
  });
  return (
    <group ref={ref} position={[-0.85, 0.5, 0.2]} visible={false}>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.05, 0.05, 0.05]} />
          <meshBasicMaterial color={i % 2 ? "#ffd27a" : "#fff3c4"} transparent />
        </mesh>
      ))}
    </group>
  );
}

/* paint booth mist */
export function Mist({ on, color }: { on: boolean; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const s = 1 + Math.sin(t * 3) * 0.2;
    ref.current.scale.setScalar(on ? s : 0.001);
    (ref.current.material as THREE.MeshBasicMaterial).opacity = on ? 0.16 + Math.sin(t * 2.3) * 0.05 : 0;
  });
  return (
    <mesh ref={ref} position={[0.95, 0.7, 0.2]}>
      <sphereGeometry args={[1.05, 12, 10]} />
      <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------
   FUCHS 110 — voxel supermini hatchback / estate.
   Sculpted silhouette: raked glass, fender shoulders, 3-step hatch,
   chunky rubber bumpers. Front = +z. L 4.0 (−2.0…2.0), W 1.7.
------------------------------------------------------------------- */

const RUST: RustSpotDef[] = [
  // floor pans (structural)
  { p: [0.4, 0.06, -0.6], s: 0.42, zone: "structure", flat: true },
  { p: [-0.3, 0.06, 0.7], s: 0.38, zone: "structure", flat: true },
  { p: [0.1, 0.06, -1.5], s: 0.4, zone: "structure", flat: true },
  // sills & arches (structural)
  { p: [0.88, 0.48, -0.5], s: 0.3, zone: "structure" },
  { p: [-0.88, 0.5, 0.4], s: 0.26, zone: "structure" },
  { p: [0.88, 0.45, -1.55], s: 0.26, zone: "structure" },
  { p: [-0.88, 0.5, -1.2], s: 0.3, zone: "structure" },
  { p: [0.88, 0.55, 1.45], s: 0.24, zone: "structure" },
  { p: [-0.88, 0.82, 1.25], s: 0.2, zone: "structure" },
  // panels (body)
  { p: [0.45, 0.6, 2.02], s: 0.22, zone: "body" },
  { p: [-0.5, 0.92, 1.99], s: 0.2, zone: "body" },
  { p: [-0.4, 0.91, 1.15], s: 0.24, zone: "body", flat: true },  // hood top
  { p: [0.25, 1.39, -0.4], s: 0.24, zone: "body", flat: true },   // roof
  { p: [0.55, 0.96, -1.97], s: 0.2, zone: "body" },               // tailgate
];
const RUST_ESTATE: RustSpotDef[] = [
  { p: [0.4, 1.0, -2.13], s: 0.22, zone: "body" },
  { p: [-0.5, 1.32, -1.6], s: 0.2, zone: "body", flat: true },
  { p: [-0.88, 0.82, -1.3], s: 0.22, zone: "structure" },
];

export function CarMesh({ car, fx }: { car: Car; fx: CarFx }) {
  const group = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const liftY = useRef(0);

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

  const p = paintState(car);
  const gti = car.trim === "GTi";
  const estate = car.body === "estate";
  const glass = !car.flags.glassOut;
  const glassCol = glass ? "#20262c" : "#0e1114";
  const wheelStyle = gti ? (car.options.alloys ? "turbine" as const : "cover" as const) : car.options.alloys ? ("cover" as const) : ("steel" as const);
  const rubber = "#17191c";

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
      <CarShadow w={1.95} l={4.3} />

      {/* underbody */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[1.5, 0.16, 3.7]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>

      {/* rocker shadow line */}
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[1.64, 0.1, 3.5]} />
        <meshStandardMaterial color="#101317" roughness={0.95} />
      </mesh>

      {/* main slab */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.46, 3.9]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>

      {/* fender shoulders over the wheels */}
      {[1.25, -1.3].map((z) =>
        [-0.8, 0.8].map((x) => (
          <mesh key={`fs${x}${z}`} position={[x, 0.8, z]} castShadow>
            <boxGeometry args={[0.16, 0.14, 1.0]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        )),
      )}

      {/* chunky rubber bumpers with corner wraps */}
      <mesh position={[0, 0.37, 2.0]}>
        <boxGeometry args={[1.76, 0.16, 0.16]} />
        <meshStandardMaterial color={rubber} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.37, -2.0]}>
        <boxGeometry args={[1.76, 0.16, 0.16]} />
        <meshStandardMaterial color={rubber} roughness={0.85} />
      </mesh>
      {[2.0, -2.0].map((z) =>
        [-0.84, 0.84].map((x) => (
          <mesh key={`bc${x}${z}`} position={[x, 0.42, z * 0.98]}>
            <boxGeometry args={[0.08, 0.22, 0.12]} />
            <meshStandardMaterial color={rubber} roughness={0.85} />
          </mesh>
        )),
      )}

      {/* hood — narrower than the cabin, hinges at the cowl */}
      <group ref={hood} position={[0, 0.78, 0.55]}>
        <mesh position={[0, 0.06, 0.58]} castShadow>
          <boxGeometry args={[1.5, 0.12, 1.28]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
        {gti && (
          <mesh position={[0, 0.15, 0.58]}>
            <boxGeometry args={[0.5, 0.06, 0.6]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        )}
      </group>
      {/* nose wedge under the hood line */}
      <mesh position={[0, 0.6, 1.88]}>
        <boxGeometry args={[1.44, 0.28, 0.26]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>
      {/* engine bay */}
      <mesh position={[0, 0.71, 1.2]}>
        <boxGeometry args={[1.44, 0.2, 1.15]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>
      <EngineBay car={car} z={1.2} len={0.95} y={0.56} h={0.3} />

      {/* cabin block */}
      <mesh position={[0, 1.06, estate ? -0.45 : -0.35]} castShadow>
        <boxGeometry args={[1.5, 0.5, estate ? 2.5 : 2.2]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>
      {/* roof cap — hints the taper */}
      <mesh position={[0, 1.345, estate ? -0.55 : -0.35]}>
        <boxGeometry args={[1.42, 0.07, estate ? 2.3 : 1.6]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>

      {estate ? (
        <>
          {/* estate cargo box — flat roof runs to the tailgate */}
          <mesh position={[0, 0.96, -1.85]} castShadow>
            <boxGeometry args={[1.5, 0.7, 0.55]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {/* roof rails */}
          {[-0.56, 0.56].map((x) => (
            <mesh key={`rail${x}`} position={[x, 1.41, -0.5]}>
              <boxGeometry args={[0.05, 0.05, 3.3]} />
              <meshStandardMaterial color="#14161a" roughness={0.6} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          {/* hatch steps — three-step voxel slope */}
          <mesh position={[0, 1.06, -1.56]} castShadow>
            <boxGeometry args={[1.5, 0.5, 0.28]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          <mesh position={[0, 0.96, -1.83]} castShadow>
            <boxGeometry args={[1.5, 0.34, 0.26]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          <mesh position={[0, 0.87, -1.93]}>
            <boxGeometry args={[1.5, 0.2, 0.22]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        </>
      )}

      {/* raked windshield */}
      <mesh position={[0, 1.05, glass ? 0.82 : 0.79]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[1.34, 0.52, 0.07]} />
        <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
      </mesh>

      {/* roof extras */}
      {car.options.sunroof && (
        <mesh position={[0, estate ? 1.41 : 1.39, estate ? -0.3 : -0.15]}>
          <boxGeometry args={[0.62, 0.03, 0.5]} />
          <meshStandardMaterial color="#1a2026" roughness={0.15} metalness={0.6} />
        </mesh>
      )}
      {gti && !estate && (
        <mesh position={[0, 1.34, -1.32]}>
          <boxGeometry args={[1.2, 0.06, 0.24]} />
          <meshStandardMaterial color="#14161a" roughness={0.6} />
        </mesh>
      )}

      {/* rear glass — raked on the hatch, near-vertical on the estate */}
      {estate ? (
        <mesh position={[0, 1.0, glass ? -1.6 : -1.56]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[1.34, 0.62, 0.07]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      ) : (
        <mesh position={[0, 1.06, glass ? -1.52 : -1.48]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[1.34, 0.6, 0.07]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      )}
      {/* side glass bands */}
      {[-0.765, 0.765].map((x) => (
        <mesh key={x} position={[x, 1.08, estate ? -0.45 : -0.35]}>
          <boxGeometry args={[0.07, 0.34, estate ? 2.2 : 1.9]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      ))}

      {/* GTi side stripes */}
      {gti && (
        <>
          <mesh position={[-0.86, 0.52, 0]}>
            <boxGeometry args={[0.03, 0.08, 3.9]} />
            <meshStandardMaterial color="#a3271d" roughness={0.5} />
          </mesh>
          <mesh position={[0.86, 0.52, 0]}>
            <boxGeometry args={[0.03, 0.08, 3.9]} />
            <meshStandardMaterial color="#a3271d" roughness={0.5} />
          </mesh>
        </>
      )}

      {/* nose: grille, headlights, indicators */}
      <mesh position={[0, 0.62, 2.02]}>
        <boxGeometry args={[0.9, 0.18, 0.06]} />
        <meshStandardMaterial color="#22262b" roughness={0.5} metalness={0.3} />
      </mesh>
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.64, 2.02]}>
          <boxGeometry args={[0.34, 0.14, 0.07]} />
          <meshStandardMaterial color="#e6e2d0" roughness={0.2} emissive="#5a5648" emissiveIntensity={0.2} />
        </mesh>
      ))}
      {[-0.8, 0.8].map((x) => (
        <mesh key={`i${x}`} position={[x, 0.55, 2.01]}>
          <boxGeometry args={[0.14, 0.1, 0.06]} />
          <meshStandardMaterial color="#d98a2b" roughness={0.35} emissive="#7a4a10" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* tail lights + exhaust */}
      {[-0.55, 0.55].map((x) => (
        <mesh key={`t${x}`} position={[x, estate ? 1.05 : 0.95, -2.04]}>
          <boxGeometry args={[0.3, 0.18, 0.07]} />
          <meshStandardMaterial color="#8c1f1a" roughness={0.3} emissive="#4a100d" emissiveIntensity={0.3} />
        </mesh>
      ))}
      <mesh position={[0.45, 0.24, -2.05]}>
        <boxGeometry args={[0.1, 0.08, 0.18]} />
        <meshStandardMaterial color="#8b929b" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* mirrors + door handles */}
      {[-0.92, 0.92].map((x) => (
        <mesh key={`m${x}`} position={[x, 0.98, 0.6]}>
          <boxGeometry args={[0.16, 0.1, 0.14]} />
          <meshStandardMaterial color="#1d2126" roughness={0.6} />
        </mesh>
      ))}
      {[-0.87, 0.87].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.66, -0.1]}>
          <boxGeometry args={[0.04, 0.04, 0.22]} />
          <meshStandardMaterial color="#2c3036" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}

      {/* wheels */}
      {!car.flags.wheelsOff ? (
        <>
          <VoxelWheel x={-0.8} z={1.35} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={0.8} z={1.35} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={-0.8} z={-1.35} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={0.8} z={-1.35} y={0.3} r={0.3} style={wheelStyle} />
        </>
      ) : (
        <>
          <BareHub x={-0.8} z={1.35} y={0.3} />
          <BareHub x={0.8} z={1.35} y={0.3} />
          <BareHub x={-0.8} z={-1.35} y={0.3} />
          <BareHub x={0.8} z={-1.35} y={0.3} />
        </>
      )}

      {fx.stands && <JackStands liftY={liftY.current} />}
      <CarRustSpots car={car} spots={estate ? [...RUST, ...RUST_ESTATE] : RUST} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />
      <GroundRings selected={fx.selected} running={fx.running} />
    </group>
  );
}
