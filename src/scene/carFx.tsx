import * as THREE from "three";
import type { Car } from "../game/types";

/** Paint material state by restoration stage — shared by all car bodies. */
export function paintState(car: Car): { color: string; rough: number; metal: number } {
  if (car.flags.primed && !car.flags.basecoat) return { color: "#9aa1a8", rough: 0.95, metal: 0.05 };
  if (car.flags.basecoat && !car.flags.clearcoat) return { color: car.colorHex, rough: 0.85, metal: 0.1 };
  if (car.flags.clearcoat) return { color: car.colorHex, rough: 0.22, metal: car.options.metallic ? 0.65 : 0.35 };
  const worn = car.cond.paint < 40;
  return { color: car.colorHex, rough: worn ? 0.8 : 0.5, metal: car.options.metallic ? 0.4 : 0.15 };
}

export interface RustSpotDef {
  p: [number, number, number]; s: number; zone: "structure" | "body"; flat?: boolean;
}

/** Rust blotches that fade away as the shell is repaired / blasted / primed. */
export function CarRustSpots({ car, spots }: { car: Car; spots: RustSpotDef[] }) {
  if (car.flags.blasted || car.flags.primed) return null;
  const struct = (100 - car.cond.structure) / 100;
  const body = (100 - car.cond.body) / 100;
  return (
    <group>
      {spots.map((sp, i) => {
        const raw = sp.zone === "structure" ? struct : body;
        const k = ((i * 37) % 10) / 10;
        const intensity = raw * (0.55 + k * 0.6);
        if (intensity < 0.14) return null;
        const flat = sp.flat || sp.p[1] < 0.12;
        // orient the blotch toward the panel it sits on so it reads from any camera angle
        const rot: [number, number, number] = flat
          ? [-Math.PI / 2, 0, 0]
          : Math.abs(sp.p[0]) >= Math.abs(sp.p[2])
            ? [0, Math.PI / 2, 0]
            : [0, 0, 0];
        return (
          <mesh key={i} position={sp.p} rotation={rot}>
            <circleGeometry args={[sp.s * (0.45 + intensity * 0.75), 7]} />
            <meshStandardMaterial
              color={k > 0.5 ? "#5f3a1e" : "#7a4522"}
              roughness={1}
              transparent
              opacity={Math.min(0.92, intensity * 1.2)}
              polygonOffset
              polygonOffsetFactor={-1}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Chunky low-poly wheel — 8-sided cylinder reads as voxel against the box bodies. */
export function VoxelWheel({ x, z, y, r, style }: { x: number; z: number; y: number; r: number; style: "steel" | "cover" | "turbine" | "spoke" }) {
  return (
    <group position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, 0.2, 8]} />
        <meshStandardMaterial color="#17191c" roughness={0.95} flatShading />
      </mesh>
      {style === "steel" && (
        <mesh>
          <cylinderGeometry args={[r * 0.36, r * 0.36, 0.22, 8]} />
          <meshStandardMaterial color="#3a3f45" roughness={0.7} metalness={0.4} flatShading />
        </mesh>
      )}
      {style === "cover" && (
        <>
          <mesh>
            <cylinderGeometry args={[r * 0.62, r * 0.62, 0.22, 8]} />
            <meshStandardMaterial color="#c9ced3" roughness={0.35} metalness={0.75} flatShading />
          </mesh>
          <mesh>
            <cylinderGeometry args={[r * 0.16, r * 0.16, 0.24, 8]} />
            <meshStandardMaterial color="#22262b" roughness={0.6} flatShading />
          </mesh>
        </>
      )}
      {style === "turbine" && (
        <>
          <mesh>
            <cylinderGeometry args={[r * 0.66, r * 0.66, 0.21, 8]} />
            <meshStandardMaterial color="#3a3f45" roughness={0.5} metalness={0.6} flatShading />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, (i * Math.PI) / 4 + Math.PI / 8, 0]}>
              <boxGeometry args={[r * 1.2, 0.23, r * 0.18]} />
              <meshStandardMaterial color="#b9bec4" roughness={0.3} metalness={0.8} />
            </mesh>
          ))}
          <mesh>
            <cylinderGeometry args={[r * 0.14, r * 0.14, 0.25, 8]} />
            <meshStandardMaterial color="#c9ced3" roughness={0.25} metalness={0.85} flatShading />
          </mesh>
        </>
      )}
      {style === "spoke" && (
        <>
          {/* thin outer rim */}
          <mesh>
            <cylinderGeometry args={[r * 0.68, r * 0.68, 0.19, 8]} />
            <meshStandardMaterial color="#8f959c" roughness={0.3} metalness={0.7} flatShading />
          </mesh>
          {/* recessed dark face */}
          <mesh>
            <cylinderGeometry args={[r * 0.58, r * 0.58, 0.2, 8]} />
            <meshStandardMaterial color="#2c3036" roughness={0.6} metalness={0.3} flatShading />
          </mesh>
          {/* four radial spokes */}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, (i * Math.PI) / 2 + Math.PI / 4, 0]}>
              <boxGeometry args={[r * 1.18, 0.21, r * 0.16]} />
              <meshStandardMaterial color="#a8aeb5" roughness={0.3} metalness={0.6} flatShading />
            </mesh>
          ))}
          <mesh>
            <cylinderGeometry args={[r * 0.13, r * 0.13, 0.24, 8]} />
            <meshStandardMaterial color="#d9a427" roughness={0.3} metalness={0.6} flatShading />
          </mesh>
        </>
      )}
    </group>
  );
}

/** Bare hub left when wheels are pulled. */
export function BareHub({ x, z, y }: { x: number; z: number; y: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh>
        <boxGeometry args={[0.16, 0.2, 0.16]} />
        <meshStandardMaterial color="#5a5f66" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <boxGeometry args={[0.07, 0.08, 0.07]} />
        <meshStandardMaterial color="#3a3f45" roughness={0.6} metalness={0.5} />
      </mesh>
    </group>
  );
}

/** Inline engine block shown when the hood is open and the unit is fitted.
    Kept low enough (top ≤ y+h/2+0.07) to clear the closed hood. */
export function EngineBay({ car, z, len, y = 0.56, h = 0.3 }: { car: Car; z: number; len: number; y?: number; h?: number }) {
  if (!car.flags.engineIn) return null;
  const silver = car.flags.engineRebuilt ? "#b9bec4" : "#83898f";
  return (
    <group position={[0, y, z]}>
      <mesh>
        <boxGeometry args={[0.6, h, len]} />
        <meshStandardMaterial color={silver} roughness={0.65} metalness={0.45} />
      </mesh>
      {/* valve cover */}
      <mesh position={[0, h / 2 + 0.04, len * 0.08]}>
        <boxGeometry args={[0.36, 0.06, len * 0.55]} />
        <meshStandardMaterial color={car.flags.engineRebuilt ? "#2f5d8a" : "#5a5f66"} roughness={0.4} metalness={0.6} />
      </mesh>
      {/* pulley face */}
      <mesh position={[0, -h * 0.1, len / 2 + 0.02]}>
        <boxGeometry args={[0.3, 0.16, 0.04]} />
        <meshStandardMaterial color="#22262b" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Selection / working ground rings. */
export function GroundRings({ selected, running, r = 2.0 }: { selected: boolean; running: boolean; r?: number }) {
  if (!selected && !running) return null;
  return (
    <>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[r, r + 0.14, 44]} />
          <meshBasicMaterial color="#f5a524" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      )}
      {running && !selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[r, r + 0.1, 44]} />
          <meshBasicMaterial color="#58b7c9" transparent opacity={0.65} depthWrite={false} />
        </mesh>
      )}
    </>
  );
}

/** Jack stands under a raised shell. */
export function JackStands({ liftY, zs = [1.35, -1.35] }: { liftY: number; zs?: [number, number] }) {
  return (
    <group>
      {zs.map((z) =>
        [-0.62, 0.62].map((x) => (
          <group key={`${x}${z}`} position={[x, -liftY, z]}>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.08, 0.9, 0.08]} />
              <meshStandardMaterial color="#c23b2e" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.76, 0]}>
              <boxGeometry args={[0.2, 0.06, 0.2]} />
              <meshStandardMaterial color="#8d2c22" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <boxGeometry args={[0.26, 0.06, 0.26]} />
              <meshStandardMaterial color="#8d2c22" roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

/** Simple shadow blob under the car. */
export function CarShadow({ w, l }: { w: number; l: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <planeGeometry args={[w, l]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.35} depthWrite={false} />
    </mesh>
  );
}
