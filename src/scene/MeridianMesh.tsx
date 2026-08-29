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
   MERIDIAN 390 — voxel three-box sedan, same box grammar as the Fuchs.
   Front = +z. Length 4.8 (z −2.4…2.4), width 1.8.
------------------------------------------------------------------- */

const RUST: RustSpotDef[] = [
  // floor pans (structural)
  { p: [0.4, 0.06, -0.5], s: 0.42, zone: "structure", flat: true },
  { p: [-0.35, 0.06, 0.8], s: 0.4, zone: "structure", flat: true },
  { p: [0.15, 0.06, -1.6], s: 0.42, zone: "structure", flat: true },
  // sills & arches (structural)
  { p: [0.92, 0.48, -0.3], s: 0.3, zone: "structure" },
  { p: [-0.92, 0.5, 0.6], s: 0.28, zone: "structure" },
  { p: [0.92, 0.45, -1.5], s: 0.26, zone: "structure" },
  { p: [-0.92, 0.5, -1.1], s: 0.3, zone: "structure" },
  { p: [0.92, 0.55, 1.7], s: 0.24, zone: "structure" },
  // panels (body)
  { p: [-0.45, 0.96, 1.6], s: 0.24, zone: "body", flat: true },   // hood top
  { p: [0.4, 0.95, -1.75], s: 0.26, zone: "body", flat: true },   // trunk lid
  { p: [0.5, 0.6, 2.38], s: 0.22, zone: "body" },
  { p: [-0.55, 0.72, -2.38], s: 0.24, zone: "body" },
  { p: [0.3, 1.39, -0.2], s: 0.22, zone: "body", flat: true },    // roof
];
const RUST_WAGON: RustSpotDef[] = [
  { p: [0.55, 0.9, -2.36], s: 0.24, zone: "body" },               // tailgate
  { p: [-0.5, 0.7, -2.33], s: 0.2, zone: "body" },
];
const RUST_UTE: RustSpotDef[] = [
  { p: [0.4, 0.68, -1.6], s: 0.3, zone: "body", flat: true },     // bed floor
  { p: [-0.45, 0.68, -1.1], s: 0.26, zone: "body", flat: true },
  { p: [0.7, 0.85, -2.36], s: 0.2, zone: "body" },                // tailgate
];

export function MeridianMesh({ car, fx }: { car: Car; fx: CarFx }) {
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
      const target = car.flags.hoodOpen ? -1.0 : 0;
      hood.current.rotation.x += (target - hood.current.rotation.x) * (1 - Math.exp(-dt * 6));
    }
  });

  const p = paintState(car);
  const trim = car.trim;
  const regent = trim === "Regent";
  const executive = trim === "Executive";
  const upmarket = regent || executive;
  const wagon = car.body === "wagon";
  const ute = car.body === "ute";
  const glass = !car.flags.glassOut;
  const glassCol = glass ? "#20262c" : "#0e1114";
  const bumperCol = upmarket ? "#c9ced3" : "#2c3036";
  const wheelStyle = regent
    ? (car.options.alloys ? ("turbine" as const) : ("cover" as const))
    : executive ? ("cover" as const)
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
      <CarShadow w={2.1} l={5.1} />

      {/* underbody */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[1.56, 0.18, 4.4]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>

      {/* main slab */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.5, 4.7]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>

      {/* rocker shadow line */}
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[1.74, 0.09, 4.5]} />
        <meshStandardMaterial color="#101317" roughness={0.95} />
      </mesh>

      {/* front fender shoulders */}
      {[-0.84, 0.84].map((x) => (
        <mesh key={`ff${x}`} position={[x, 0.82, 1.55]} castShadow>
          <boxGeometry args={[0.16, 0.16, 1.3]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      ))}
      {/* rear haunches (sedan & wagon only — the ute carries its bed sides) */}
      {!ute &&
        [-0.84, 0.84].map((x) => (
          <mesh key={`rh${x}`} position={[x, 0.8, -1.55]} castShadow>
            <boxGeometry args={[0.14, 0.12, 1.2]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
        ))}

      {/* bumpers */}
      <mesh position={[0, 0.38, 2.39]}>
        <boxGeometry args={[1.86, 0.15, 0.14]} />
        <meshStandardMaterial color={bumperCol} roughness={0.35} metalness={upmarket ? 0.7 : 0.1} />
      </mesh>
      <mesh position={[0, 0.38, -2.39]}>
        <boxGeometry args={[1.86, 0.15, 0.14]} />
        <meshStandardMaterial color={bumperCol} roughness={0.35} metalness={upmarket ? 0.7 : 0.1} />
      </mesh>

      {/* chrome beltline (Executive / Regent) */}
      {upmarket && (
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[1.84, 0.04, 4.4]} />
          <meshStandardMaterial color="#c9ced3" roughness={0.28} metalness={0.85} />
        </mesh>
      )}

      {/* hood (hinged at cowl) */}
      <group ref={hood} position={[0, 0.81, 1.0]}>
        <mesh position={[0, 0.07, 0.65]} castShadow>
          <boxGeometry args={[1.64, 0.14, 1.35]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      </group>
      {/* engine bay — the long six */}
      <mesh position={[0, 0.71, 1.65]}>
        <boxGeometry args={[1.5, 0.2, 1.1]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} />
      </mesh>
      <EngineBay car={car} z={1.65} len={1.0} y={0.56} h={0.3} />

      {/* rear body — sedan trunk / wagon cargo / ute bed */}
      {ute ? (
        <>
          {/* open bed: floor slab + low side walls + tailgate */}
          <mesh position={[0, 0.6, -1.5]} castShadow>
            <boxGeometry args={[1.66, 0.1, 1.85]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {[-0.8, 0.8].map((x) => (
            <mesh key={`wall${x}`} position={[x, 0.83, -1.5]} castShadow>
              <boxGeometry args={[0.1, 0.36, 1.85]} />
              <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 0.8, -2.38]}>
            <boxGeometry args={[1.66, 0.3, 0.08]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {/* bed floor dark inset */}
          <mesh position={[0, 0.66, -1.5]}>
            <boxGeometry args={[1.5, 0.02, 1.7]} />
            <meshStandardMaterial color="#26221d" roughness={0.95} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.88, -1.75]} castShadow>
            <boxGeometry args={[1.64, 0.13, wagon ? 1.0 : 1.15]} />
            <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
          </mesh>
          {regent && !wagon && (
            <mesh position={[0, 0.97, -1.3]}>
              <boxGeometry args={[1.3, 0.05, 0.16]} />
              <meshStandardMaterial color="#14161a" roughness={0.6} />
            </mesh>
          )}
          {wagon && (
            <>
              {/* wagon cargo box — roofline runs to the tailgate */}
              <mesh position={[0, 0.96, -2.0]} castShadow>
                <boxGeometry args={[1.66, 0.7, 0.6]} />
                <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
              </mesh>
              {[-0.58, 0.58].map((x) => (
                <mesh key={`rail${x}`} position={[x, 1.42, -0.6]}>
                  <boxGeometry args={[0.05, 0.05, 3.6]} />
                  <meshStandardMaterial color="#14161a" roughness={0.6} />
                </mesh>
              ))}
            </>
          )}
        </>
      )}

      {/* cabin block */}
      <mesh position={[0, 1.06, ute ? 0.35 : wagon ? -0.35 : -0.1]} castShadow>
        <boxGeometry args={[1.52, 0.5, ute ? 1.8 : wagon ? 2.8 : 2.3]} />
        <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
      </mesh>
      {/* roof cap — hints the tumblehome taper */}
      {!ute && (
        <mesh position={[0, 1.345, wagon ? -0.5 : -0.1]}>
          <boxGeometry args={[1.44, 0.07, wagon ? 2.5 : 2.1]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      )}
      {/* sedan trunk kick-up */}
      {!wagon && !ute && (
        <mesh position={[0, 0.93, -2.18]}>
          <boxGeometry args={[1.5, 0.06, 0.28]} />
          <meshStandardMaterial color={p.color} roughness={p.rough} metalness={p.metal} flatShading />
        </mesh>
      )}
      {/* Regent vinyl roof */}
      {regent && !ute && (
        <mesh position={[0, 1.39, -0.3]}>
          <boxGeometry args={[1.44, 0.04, 1.7]} />
          <meshStandardMaterial color="#23252a" roughness={0.8} />
        </mesh>
      )}
      {car.options.sunroof && !regent && (
        <mesh position={[0, 1.39, 0.2]}>
          <boxGeometry args={[0.66, 0.03, 0.55]} />
          <meshStandardMaterial color="#1a2026" roughness={0.15} metalness={0.6} />
        </mesh>
      )}

      {/* windows — raked windshield, formal sedan rear glass, upright wagon/ute */}
      {upmarket && (
        <mesh position={[0, 1.04, glass ? 1.02 : 0.98]} rotation={[-0.36, 0, 0]}>
          <boxGeometry args={[1.44, 0.52, 0.02]} />
          <meshStandardMaterial color="#c9ced3" roughness={0.28} metalness={0.85} />
        </mesh>
      )}
      <mesh position={[0, 1.04, glass ? 1.06 : 1.02]} rotation={[-0.36, 0, 0]}>
        <boxGeometry args={[1.36, 0.5, 0.07]} />
        <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
      </mesh>
      {wagon ? (
        <mesh position={[0, 1.02, glass ? -2.34 : -2.3]}>
          <boxGeometry args={[1.44, 0.5, 0.08]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      ) : ute ? (
        <mesh position={[0, 1.03, glass ? -0.62 : -0.58]}>
          <boxGeometry args={[1.4, 0.42, 0.08]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      ) : (
        <mesh position={[0, 1.02, glass ? -1.28 : -1.24]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[1.36, 0.48, 0.07]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      )}
      {[-0.775, 0.775].map((x) => (
        <mesh key={x} position={[x, 1.08, ute ? 0.35 : wagon ? -0.35 : -0.1]}>
          <boxGeometry args={[0.07, 0.34, ute ? 1.6 : wagon ? 2.6 : 2.0]} />
          <meshStandardMaterial color={glassCol} roughness={0.15} metalness={glass ? 0.6 : 0.1} />
        </mesh>
      ))}

      {/* nose: grille, chrome surround, headlights, indicators */}
      {upmarket && (
        <mesh position={[0, 0.6, 2.38]}>
          <boxGeometry args={[1.24, 0.28, 0.04]} />
          <meshStandardMaterial color="#c9ced3" roughness={0.28} metalness={0.85} />
        </mesh>
      )}
      <mesh position={[0, 0.6, 2.41]}>
        <boxGeometry args={[1.1, 0.2, 0.06]} />
        <meshStandardMaterial color="#22262b" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* vertical chrome grille slats */}
      {[-0.44, -0.22, 0, 0.22, 0.44].map((x) => (
        <mesh key={`s${x}`} position={[x, 0.6, 2.44]}>
          <boxGeometry args={[0.045, 0.17, 0.02]} />
          <meshStandardMaterial color={upmarket ? "#c9ced3" : "#8f959c"} roughness={0.3} metalness={0.75} />
        </mesh>
      ))}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.62, 2.41]}>
          <boxGeometry args={[0.4, 0.14, 0.07]} />
          <meshStandardMaterial color="#e6e2d0" roughness={0.2} emissive="#5a5648" emissiveIntensity={0.2} />
        </mesh>
      ))}
      {[-0.87, 0.87].map((x) => (
        <mesh key={`i${x}`} position={[x, 0.52, 2.4]}>
          <boxGeometry args={[0.13, 0.09, 0.06]} />
          <meshStandardMaterial color="#d98a2b" roughness={0.35} emissive="#7a4a10" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* tail lights + exhaust */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={`t${x}`} position={[x, 0.7, -2.37]}>
          <boxGeometry args={[0.4, 0.18, 0.07]} />
          <meshStandardMaterial color="#8c1f1a" roughness={0.3} emissive="#4a100d" emissiveIntensity={0.3} />
        </mesh>
      ))}
      <mesh position={[0.5, 0.24, -2.45]}>
        <boxGeometry args={[0.1, 0.08, 0.18]} />
        <meshStandardMaterial color="#8b929b" roughness={0.35} metalness={0.8} />
      </mesh>

      {/* mirrors + door handles (four doors) */}
      {[-0.98, 0.98].map((x) => (
        <mesh key={`m${x}`} position={[x, 0.98, 0.85]}>
          <boxGeometry args={[0.16, 0.1, 0.14]} />
          <meshStandardMaterial color="#1d2126" roughness={0.6} />
        </mesh>
      ))}
      {[-0.92, 0.92].map((x) =>
        [0.5, -0.65].map((z) => (
          <mesh key={`h${x}${z}`} position={[x, 0.66, z]}>
            <boxGeometry args={[0.04, 0.04, 0.22]} />
            <meshStandardMaterial color={upmarket ? "#c9ced3" : "#2c3036"} roughness={0.35} metalness={0.6} />
          </mesh>
        )),
      )}

      {/* wheels — long wheelbase */}
      {!car.flags.wheelsOff ? (
        <>
          <VoxelWheel x={-0.86} z={1.62} y={0.32} r={0.32} style={wheelStyle} />
          <VoxelWheel x={0.86} z={1.62} y={0.32} r={0.32} style={wheelStyle} />
          <VoxelWheel x={-0.86} z={-1.62} y={0.32} r={0.32} style={wheelStyle} />
          <VoxelWheel x={0.86} z={-1.62} y={0.32} r={0.32} style={wheelStyle} />
        </>
      ) : (
        <>
          <BareHub x={-0.86} z={1.62} y={0.32} />
          <BareHub x={0.86} z={1.62} y={0.32} />
          <BareHub x={-0.86} z={-1.62} y={0.32} />
          <BareHub x={0.86} z={-1.62} y={0.32} />
        </>
      )}

      {fx.stands && <JackStands liftY={liftY.current} zs={[1.6, -1.6]} />}
      <CarRustSpots car={car} spots={wagon ? [...RUST, ...RUST_WAGON] : ute ? [...RUST, ...RUST_UTE] : RUST} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />
      <GroundRings selected={fx.selected} running={fx.running} r={2.55} />
    </group>
  );
}
