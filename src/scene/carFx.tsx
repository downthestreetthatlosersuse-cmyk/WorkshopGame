import * as THREE from "three";
import type { Car } from "../game/types";

/** Extrude a side-profile silhouette into a car body; u runs rear→front, mapped to +z. */
export function extrudeBody(pts: [number, number][], width: number, len: number) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, steps: 1 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(width / 2, 0, -len / 2);
  return geo;
}

/** Paint material state by restoration stage — shared by all car bodies. */
export function paintState(car: Car): { color: string; rough: number; metal: number } {
  if (car.flags.primed && !car.flags.basecoat) return { color: "#9aa1a8", rough: 0.95, metal: 0.05 };
  if (car.flags.basecoat && !car.flags.clearcoat) return { color: car.colorHex, rough: 0.85, metal: 0.1 };
  if (car.flags.clearcoat) return { color: car.colorHex, rough: 0.22, metal: car.options.metallic ? 0.65 : 0.35 };
  const worn = car.cond.paint < 40;
  return { color: car.colorHex, rough: worn ? 0.8 : 0.5, metal: car.options.metallic ? 0.4 : 0.15 };
}

export interface RustSpotDef {
  p: [number, number, number]; s: number; zone: "structure" | "body";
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
        const isFloor = sp.p[1] < 0.1;
        const isSide = Math.abs(sp.p[0]) > 0.8;
        return (
          <mesh
            key={i}
            position={sp.p}
            rotation={isFloor ? [-Math.PI / 2, 0, 0] : isSide ? [0, 0, 0] : [0, 0, 0]}
          >
            <circleGeometry args={[sp.s * (0.45 + intensity * 0.75), 7]} />
            <meshStandardMaterial
              color={k > 0.5 ? "#5f3a1e" : "#7a4522"}
              roughness={1}
              transparent
              opacity={Math.min(0.92, intensity * 1.2)}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Wheel with tyre; style varies by trim family. */
export function Wheel({ x, z, y, r, style }: { x: number; z: number; y: number; r: number; style: "steel" | "cover" | "turbine" }) {
  return (
    <group position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, 0.18, 18]} />
        <meshStandardMaterial color="#17191c" roughness={0.92} />
      </mesh>
      {style === "steel" && (
        <mesh position={[0, x > 0 ? 0.1 : -0.1, 0]}>
          <cylinderGeometry args={[r * 0.52, r * 0.52, 0.03, 14]} />
          <meshStandardMaterial color="#2c3036" roughness={0.7} metalness={0.4} />
        </mesh>
      )}
      {style === "cover" && (
        <mesh position={[0, x > 0 ? 0.1 : -0.1, 0]}>
          <cylinderGeometry args={[r * 0.72, r * 0.72, 0.04, 16]} />
          <meshStandardMaterial color="#c9ced3" roughness={0.35} metalness={0.75} />
        </mesh>
      )}
      {style === "turbine" && (
        <>
          <mesh position={[0, x > 0 ? 0.1 : -0.1, 0]}>
            <cylinderGeometry args={[r * 0.74, r * 0.74, 0.03, 16]} />
            <meshStandardMaterial color="#3a3f45" roughness={0.5} metalness={0.6} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[0, x > 0 ? 0.12 : -0.12, 0]} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
              <boxGeometry args={[r * 1.3, 0.02, r * 0.16]} />
              <meshStandardMaterial color="#b9bec4" roughness={0.3} metalness={0.8} />
            </mesh>
          ))}
        </>
      )}
      <mesh position={[0, x > 0 ? 0.11 : -0.11, 0]}>
        <cylinderGeometry args={[r * 0.14, r * 0.14, 0.06, 10]} />
        <meshStandardMaterial color="#8b929b" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  );
}

/** Inline engine block shown when the hood is open and the unit is fitted. */
export function EngineBay({ car, z, len, y = 0.62, h = 0.44 }: { car: Car; z: number; len: number; y?: number; h?: number }) {
  if (!car.flags.engineIn) return null;
  const silver = car.flags.engineRebuilt ? "#b9bec4" : "#83898f";
  return (
    <group position={[0, y, z]}>
      <mesh>
        <boxGeometry args={[0.62, h, len]} />
        <meshStandardMaterial color={silver} roughness={0.65} metalness={0.45} />
      </mesh>
      <mesh position={[0, h / 2 + 0.04, 0]}>
        <boxGeometry args={[0.44, 0.1, len * 0.7]} />
        <meshStandardMaterial color="#22262b" roughness={0.8} />
      </mesh>
      {/* rocker cover */}
      <mesh position={[0, h / 2 + 0.12, len * 0.1]}>
        <boxGeometry args={[0.36, 0.06, len * 0.5]} />
        <meshStandardMaterial color={car.flags.engineRebuilt ? "#2f5d8a" : "#5a5f66"} roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}

/** Selection / working ground rings. */
export function GroundRings({ selected, running }: { selected: boolean; running: boolean }) {
  if (!selected && !running) return null;
  return (
    <>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[2.0, 2.14, 44]} />
          <meshBasicMaterial color="#f5a524" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      )}
      {running && !selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[2.0, 2.1, 44]} />
          <meshBasicMaterial color="#58b7c9" transparent opacity={0.65} depthWrite={false} />
        </mesh>
      )}
    </>
  );
}

/** Jack stands under a raised shell. */
export function JackStands({ liftY }: { liftY: number }) {
  return (
    <group>
      {[1.45, -1.5].map((z) =>
        [-0.62, 0.62].map((x) => (
          <group key={`${x}${z}`} position={[x, -liftY, z]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.03, 0.1, 0.9, 6]} />
              <meshStandardMaterial color="#c23b2e" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[0.17, 0.05, 0.17]} />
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
      <planeGeometry args={[w * 1.12, l * 1.05]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.35} depthWrite={false} />
    </mesh>
  );
}

/** Fade-in helper for freshly restored panels. */
export const smoothDamp = THREE.MathUtils.damp;
