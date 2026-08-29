import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Car } from "../game/types";
import { useGame } from "../game/store";
import type { CarFx } from "./CarMesh";
import { Mist, Sparks } from "./CarMesh";
import {
  BareHub, CarRustSpots, CarShadow, EngineBay, GroundRings, JackStands, VoxelWheel,
  paintState, type RustSpotDef,
} from "./carFx";

/* ------------------------------------------------------------------
   CORSARO SPRINT — low, wide RWD fastback. Coupe + open Spider.
   Voxel boxes on the shared grid. Front = +z. Length 4.1, width 1.72.
------------------------------------------------------------------- */

const RUST: RustSpotDef[] = [
  { p: [0.4, 0.06, -0.6], s: 0.4, zone: "structure", flat: true },
  { p: [-0.3, 0.06, 0.7], s: 0.36, zone: "structure", flat: true },
  { p: [0.1, 0.06, -1.4], s: 0.38, zone: "structure", flat: true },
  { p: [0.88, 0.45, -0.5], s: 0.28, zone: "structure" },
  { p: [-0.88, 0.47, 0.4], s: 0.24, zone: "structure" },
  { p: [0.93, 0.77, -1.35], s: 0.22, zone: "structure" },
  { p: [-0.93, 0.77, -1.5], s: 0.24, zone: "structure" },
  { p: [-0.45, 0.82, 1.2], s: 0.24, zone: "body", flat: true },   // hood top
  { p: [0.4, 0.6, 2.04], s: 0.2, zone: "body" },                  // nose
  { p: [0.3, 1.1, -0.4], s: 0.22, zone: "body", flat: true },     // roof
  { p: [-0.4, 0.94, -2.03], s: 0.2, zone: "body" },               // ducktail face
];

export function CorsaroMesh({ car, fx }: { car: Car; fx: CarFx }) {
  const group = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const popL = useRef<THREE.Group>(null);
  const popR = useRef<THREE.Group>(null);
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
      const target = car.flags.hoodOpen ? -1.0 : 0;
      hood.current.rotation.x += (target - hood.current.rotation.x) * (1 - Math.exp(-dt * 6));
    }

    // pop-up headlights flip open when the car is the focus
    const popTarget = fx.selected || fx.running ? -1.05 : 0;
    const pk = 1 - Math.exp(-dt * 5);
    if (popL.current) popL.current.rotation.x += (popTarget - popL.current.rotation.x) * pk;
    if (popR.current) popR.current.rotation.x += (popTarget - popR.current.rotation.x) * pk;
  });

  const p = paintState(car);
  const spider = car.body === "spider";
  const trofeo = car.trim === "Trofeo";
  const sprint = car.trim === "Sprint";
  const glass = !car.flags.glassOut;
  const glassCol = glass ? "#20262c" : "#0e1114";
  const wheelStyle = trofeo
    ? ("spoke" as const)
    : sprint
      ? (car.options.alloys ? ("spoke" as const) : ("steel" as const))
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
      <CarShadow w={2.0} l={4.35} />

      {/* underbody */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[1.5, 0.18, 3.9]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>

      {/* main slab — low & wide */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.42, 4.0]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>

      {/* rocker shadow line */}
      <mesh position={[0, 0.33, 0]}>
        <boxGeometry args={[1.66, 0.09, 3.8]} />
        <meshStandardMaterial color="#101317" roughness={0.95} />
      </mesh>

      {/* front fender shoulders */}
      {[-0.82, 0.82].map((x) => (
        <mesh key={`ff${x}`} position={[x, 0.76, 1.3]} castShadow>
          <boxGeometry args={[0.16, 0.12, 1.0]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      ))}
      {/* muscular rear haunches */}
      {[-0.82, 0.82].map((x) => (
        <mesh key={`rh${x}`} position={[x, 0.77, -1.35]} castShadow>
          <boxGeometry args={[0.2, 0.16, 1.1]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      ))}

      {/* bumpers — slim, sporty */}
      <mesh position={[0, 0.36, 2.0]}>
        <boxGeometry args={[1.78, 0.12, 0.12]} />
        <meshStandardMaterial color="#2c3036" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.36, -2.0]}>
        <boxGeometry args={[1.78, 0.12, 0.12]} />
        <meshStandardMaterial color="#2c3036" roughness={0.7} />
      </mesh>

      {/* side skirts (Sprint / Trofeo) */}
      {(sprint || trofeo) && (
        <>
          <mesh position={[-0.87, 0.32, 0]}>
            <boxGeometry args={[0.04, 0.08, 3.6]} />
            <meshStandardMaterial color="#1a1d21" roughness={0.8} />
          </mesh>
          <mesh position={[0.87, 0.32, 0]}>
            <boxGeometry args={[0.04, 0.08, 3.6]} />
            <meshStandardMaterial color="#1a1d21" roughness={0.8} />
          </mesh>
        </>
      )}

      {/* hood */}
      <group ref={hood} position={[0, 0.7, 0.5]}>
        <mesh position={[0, 0.055, 0.62]} castShadow>
          <boxGeometry args={[1.58, 0.11, 1.3]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
        {trofeo && (
          <mesh position={[0, 0.13, 0.62]}>
            <boxGeometry args={[0.4, 0.05, 0.5]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        )}
      </group>
      {/* nose wedge under the hood line */}
      <mesh position={[0, 0.56, 1.88]}>
        <boxGeometry args={[1.5, 0.24, 0.3]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>
      {/* front splitter (Sprint / Trofeo) */}
      {(sprint || trofeo) && (
        <mesh position={[0, 0.27, 1.93]}>
          <boxGeometry args={[1.62, 0.05, 0.34]} />
          <meshStandardMaterial color="#14161a" roughness={0.7} />
        </mesh>
      )}
      {/* engine bay */}
      <mesh position={[0, 0.62, 1.15]}>
        <boxGeometry args={[1.46, 0.16, 1.1]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>
      <EngineBay car={car} z={1.15} len={0.9} y={0.5} h={0.28} />

      {/* nose: slim grille + pop-up headlight buckets */}
      <mesh position={[0, 0.58, 2.02]}>
        <boxGeometry args={[1.0, 0.14, 0.06]} />
        <meshStandardMaterial color="#22262b" roughness={0.5} metalness={0.3} />
      </mesh>
      {[-0.55, 0.55].map((x, i) => (
        <group key={x}>
          {/* dark bucket recess in the nose */}
          <mesh position={[x, 0.72, 1.9]}>
            <boxGeometry args={[0.34, 0.06, 0.24]} />
            <meshStandardMaterial color="#101318" roughness={0.9} />
          </mesh>
          {/* hinged pop-up: lid + lamp, flips open when selected */}
          <group ref={i === 0 ? popL : popR} position={[x, 0.76, 1.78]}>
            <mesh position={[0, 0.0, 0.12]} castShadow>
              <boxGeometry args={[0.32, 0.04, 0.24]} />
              <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
            </mesh>
            <mesh position={[0, -0.045, 0.11]}>
              <boxGeometry args={[0.28, 0.05, 0.22]} />
              <meshStandardMaterial color="#1d2126" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.02, 0.23]}>
              <boxGeometry args={[0.26, 0.1, 0.04]} />
              <meshStandardMaterial color="#f2ead2" roughness={0.15} emissive="#8a815e" emissiveIntensity={fx.selected || fx.running ? 0.6 : 0.15} />
            </mesh>
          </group>
        </group>
      ))}
      {[-0.84, 0.84].map((x) => (
        <mesh key={`i${x}`} position={[x, 0.5, 2.02]}>
          <boxGeometry args={[0.12, 0.08, 0.05]} />
          <meshStandardMaterial color="#d98a2b" roughness={0.35} emissive="#7a4a10" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* ---------- greenhouse / body top ---------- */}
      {spider ? (
        <>
          {/* open cockpit floor (visible from above) */}
          <mesh position={[0, 0.74, -0.1]}>
            <boxGeometry args={[1.4, 0.05, 1.7]} />
            <meshStandardMaterial color="#26231f" roughness={0.95} />
          </mesh>
          {/* seats */}
          {[-0.32, 0.32].map((x) => (
            <mesh key={x} position={[x, 0.84, -0.15]}>
              <boxGeometry args={[0.3, 0.26, 0.4]} />
              <meshStandardMaterial color={trofeo ? "#7a2e26" : "#4a3a2c"} roughness={0.9} />
            </mesh>
          ))}
          {/* folded soft top behind the seats */}
          <mesh position={[0, 0.82, -0.85]}>
            <boxGeometry args={[1.3, 0.2, 0.42]} />
            <meshStandardMaterial color="#23252a" roughness={0.8} />
          </mesh>
          {/* raked speedster windshield */}
          <mesh position={[0, 0.95, glass ? 0.68 : 0.64]} rotation={[-0.42, 0, 0]}>
            <boxGeometry args={[1.34, 0.44, 0.07]} />
            <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
          </mesh>
          {/* low rear deck */}
          <mesh position={[0, 0.84, -1.6]} castShadow>
            <boxGeometry args={[1.52, 0.3, 0.8]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        </>
      ) : (
        <>
          {/* cabin block — low coupe roofline */}
          <mesh position={[0, 0.9, -0.3]} castShadow>
            <boxGeometry args={[1.48, 0.38, 1.9]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {/* fastback — four tapering steps into the ducktail */}
          <mesh position={[0, 0.9, -1.4]} castShadow>
            <boxGeometry args={[1.48, 0.38, 0.3]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          <mesh position={[0, 0.85, -1.68]} castShadow>
            <boxGeometry args={[1.48, 0.28, 0.3]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          <mesh position={[0, 0.8, -1.9]}>
            <boxGeometry args={[1.48, 0.2, 0.28]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {/* ducktail lip */}
          <mesh position={[0, 0.94, -1.87]}>
            <boxGeometry args={[1.4, 0.07, 0.3]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {/* roof extras */}
          {car.options.sunroof && (
            <mesh position={[0, 1.11, -0.2]}>
              <boxGeometry args={[0.62, 0.03, 0.5]} />
              <meshStandardMaterial color="#1a2026" roughness={0.15} metalness={0.6} />
            </mesh>
          )}
          {trofeo && (
            <mesh position={[0, 1.01, -1.78]}>
              <boxGeometry args={[1.3, 0.06, 0.24]} />
              <meshStandardMaterial color="#14161a" roughness={0.6} />
            </mesh>
          )}
          {/* steep raked windshield */}
          <mesh position={[0, 0.96, glass ? 0.66 : 0.62]} rotation={[-0.52, 0, 0]}>
            <boxGeometry args={[1.32, 0.56, 0.07]} />
            <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
          </mesh>
          {/* raked rear glass flowing into the fastback */}
          <mesh position={[0, 0.99, -1.34]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[1.32, 0.6, 0.07]} />
            <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
          </mesh>
          {[-0.755, 0.755].map((x) => (
            <mesh key={x} position={[x, 0.94, -0.3]}>
              <boxGeometry args={[0.07, 0.28, 1.7]} />
              <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
            </mesh>
          ))}
        </>
      )}

      {/* Trofeo gold pinstripe */}
      {trofeo && (
        <>
          <mesh position={[-0.87, 0.5, 0]}>
            <boxGeometry args={[0.03, 0.06, 3.9]} />
            <meshStandardMaterial color="#c9a227" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0.87, 0.5, 0]}>
            <boxGeometry args={[0.03, 0.06, 3.9]} />
            <meshStandardMaterial color="#c9a227" roughness={0.4} metalness={0.4} />
          </mesh>
        </>
      )}

      {/* tail lights + exhaust */}
      {[-0.58, 0.58].map((x) => (
        <mesh key={`t${x}`} position={[x, spider ? 0.92 : 0.84, -2.05]}>
          <boxGeometry args={[0.34, 0.14, 0.06]} />
          <meshStandardMaterial color="#8c1f1a" roughness={0.3} emissive="#4a100d" emissiveIntensity={0.3} />
        </mesh>
      ))}
      {[-0.45, 0.45].map((x) => (
        <mesh key={`e${x}`} position={[x, 0.22, -2.06]}>
          <boxGeometry args={[0.1, 0.07, 0.16]} />
          <meshStandardMaterial color="#8b929b" roughness={0.35} metalness={0.8} />
        </mesh>
      ))}

      {/* mirrors + door handles */}
      {[-0.92, 0.92].map((x) => (
        <mesh key={`m${x}`} position={[x, spider ? 0.9 : 0.88, 0.6]}>
          <boxGeometry args={[0.15, 0.09, 0.13]} />
          <meshStandardMaterial color="#1d2126" roughness={0.6} />
        </mesh>
      ))}
      {[-0.88, 0.88].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.62, 0.05]}>
          <boxGeometry args={[0.04, 0.04, 0.2]} />
          <meshStandardMaterial color="#2c3036" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}

      {/* Trofeo flared wheel arches */}
      {trofeo &&
        !car.flags.wheelsOff &&
        [1.38, -1.38].map((z) =>
          [-0.88, 0.88].map((x) => (
            <mesh key={`f${x}${z}`} position={[x, 0.56, z]}>
              <boxGeometry args={[0.1, 0.12, 0.85]} />
              <meshStandardMaterial color="#1a1d21" roughness={0.85} />
            </mesh>
          )),
        )}

      {/* wheels — wide, low profile */}
      {!car.flags.wheelsOff ? (
        <>
          <VoxelWheel x={-0.82} z={1.38} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={0.82} z={1.38} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={-0.82} z={-1.38} y={0.3} r={0.3} style={wheelStyle} />
          <VoxelWheel x={0.82} z={-1.38} y={0.3} r={0.3} style={wheelStyle} />
        </>
      ) : (
        <>
          <BareHub x={-0.82} z={1.38} y={0.3} />
          <BareHub x={0.82} z={1.38} y={0.3} />
          <BareHub x={-0.82} z={-1.38} y={0.3} />
          <BareHub x={0.82} z={-1.38} y={0.3} />
        </>
      )}

      {fx.stands && <JackStands liftY={liftY.current} />}
      <CarRustSpots car={car} spots={RUST} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />
      <GroundRings selected={fx.selected} running={fx.running} r={2.15} />
    </group>
  );
}
