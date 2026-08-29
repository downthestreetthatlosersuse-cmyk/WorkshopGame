import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Car } from "../game/types";
import { useGame } from "../game/store";

export interface CarFx {
  lift: boolean;
  stands: boolean;
  weld: boolean;
  paint: boolean;
  selected: boolean;
  running: boolean; // job active on this car
}

/* silhouette in shape coords: u=0 rear, u=3.9 front (mapped to +z) */
const BODY_PTS: [number, number][] = [
  [0.18, 0.30], [0.08, 0.52], [0.22, 0.78],
  [2.44, 0.74], [3.60, 0.66], [3.82, 0.46], [3.70, 0.30],
];
const GLASS_PTS: [number, number][] = [
  [0.40, 0.80], [0.62, 1.16], [1.88, 1.18], [2.44, 0.74], [0.48, 0.74],
];

function extrude(pts: [number, number][], depth: number) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(depth / 2, 0, -1.95);
  return geo;
}

/* rust spot catalogue: position, base size, zone */
const RUST_SPOTS: { p: [number, number, number]; s: number; zone: "structure" | "body" }[] = [
  { p: [0.72, 0.30, -0.4], s: 0.30, zone: "structure" },
  { p: [-0.72, 0.30, 0.5], s: 0.26, zone: "structure" },
  { p: [0.72, 0.30, -1.5], s: 0.24, zone: "structure" },
  { p: [-0.72, 0.30, -1.3], s: 0.30, zone: "structure" },
  { p: [0.35, 0.04, -0.6], s: 0.42, zone: "structure" },
  { p: [-0.3, 0.04, 0.7], s: 0.38, zone: "structure" },
  { p: [0.1, 0.04, -1.6], s: 0.4, zone: "structure" },
  { p: [0.4, 0.68, 1.1], s: 0.26, zone: "body" },
  { p: [-0.3, 0.70, 0.7], s: 0.2, zone: "body" },
  { p: [0.25, 1.19, -0.4], s: 0.22, zone: "body" },
  { p: [-0.45, 0.85, -1.7], s: 0.24, zone: "body" },
  { p: [0.55, 0.5, 1.85], s: 0.2, zone: "body" },
  { p: [-0.6, 0.45, -1.85], s: 0.24, zone: "body" },
];

function RustSpots({ car }: { car: Car }) {
  if (car.flags.blasted || car.flags.primed) return null;
  const struct = (100 - car.cond.structure) / 100;
  const body = (100 - car.cond.body) / 100;
  return (
    <group>
      {RUST_SPOTS.map((sp, i) => {
        const raw = sp.zone === "structure" ? struct : body;
        const k = ((i * 37) % 10) / 10; // per-spot variation
        const intensity = raw * (0.55 + k * 0.6);
        if (intensity < 0.14) return null;
        const isFloor = sp.p[1] < 0.1;
        const isSide = Math.abs(sp.p[0]) > 0.7;
        return (
          <mesh
            key={i}
            position={sp.p}
            rotation={isFloor ? [-Math.PI / 2, 0, 0] : isSide ? [0, 0, (sp.p[0] > 0 ? 1 : -1) * 0] : [0, 0, 0]}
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

function Wheel({ x, z, alloy }: { x: number; z: number; alloy: boolean }) {
  return (
    <group position={[x, 0.29, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.17, 18]} />
        <meshStandardMaterial color="#181a1d" roughness={0.9} />
      </mesh>
      <mesh position={[0, x > 0 ? 0.09 : -0.09, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, alloy ? 5 : 16]} />
        <meshStandardMaterial color={alloy ? "#3c4148" : "#c9ced3"} metalness={alloy ? 0.7 : 0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Sparks({ on }: { on: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const n = 42;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    const life = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3 + 1] = -10; }
    return { pos, vel, life, n };
  }, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const d = Math.min(dt, 0.05);
    for (let i = 0; i < data.n; i++) {
      if (data.life[i] > 0) {
        data.life[i] -= d;
        data.pos[i * 3] += data.vel[i * 3] * d;
        data.pos[i * 3 + 1] += data.vel[i * 3 + 1] * d;
        data.pos[i * 3 + 2] += data.vel[i * 3 + 2] * d;
        data.vel[i * 3 + 1] -= 9 * d;
        if (data.life[i] <= 0) data.pos[i * 3 + 1] = -10;
      } else if (on && Math.random() < 0.5) {
        data.life[i] = 0.28 + Math.random() * 0.3;
        data.pos[i * 3] = 0.75; data.pos[i * 3 + 1] = 0.45; data.pos[i * 3 + 2] = -0.4 + Math.random() * 0.8;
        data.vel[i * 3] = 1 + Math.random() * 2.5;
        data.vel[i * 3 + 1] = 1 + Math.random() * 2;
        data.vel[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
      }
    }
    (ref.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    ref.current.visible = on || data.life.some((l) => l > 0);
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffb04d" size={0.06} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
}

export function Mist({ on, color }: { on: boolean; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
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

export function CarMesh({ car, fx }: { car: Car; fx: CarFx }) {
  const group = useRef<THREE.Group>(null);
  const hood = useRef<THREE.Group>(null);
  const liftY = useRef(0);

  const bodyGeo = useMemo(() => extrude(BODY_PTS, 1.5), []);
  const glassGeo = useMemo(() => extrude(GLASS_PTS, 1.34), []);

  // paint material by stage
  const paint = useMemo(() => {
    if (car.flags.primed && !car.flags.basecoat) return { color: "#9aa1a8", rough: 0.95, metal: 0.05 };
    if (car.flags.basecoat && !car.flags.clearcoat) return { color: car.colorHex, rough: 0.85, metal: 0.1 };
    if (car.flags.clearcoat) return { color: car.colorHex, rough: 0.22, metal: car.options.metallic ? 0.65 : 0.35 };
    const worn = car.cond.paint < 40;
    return { color: car.colorHex, rough: worn ? 0.8 : 0.5, metal: car.options.metallic ? 0.4 : 0.15 };
  }, [car.flags.primed, car.flags.basecoat, car.flags.clearcoat, car.colorHex, car.options.metallic, car.cond.paint]);

  const targetY = fx.lift ? 1.05 : fx.stands ? 0.5 : 0;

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
    liftY.current += (targetY - liftY.current) * k;
    g.position.y = liftY.current;
    if (hood.current) {
      const target = car.flags.hoodOpen ? -1.05 : 0;
      hood.current.rotation.x += (target - hood.current.rotation.x) * k;
    }
  });

  const gti = car.trim === "GTi";

  return (
    <group
      ref={group}
      position={[car.x, 0, car.z]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        useGame.getState().selectCar(car.id);
      }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = "default"; }}
    >
      {/* shadow blob */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[1.9, 4.2]} />
        <meshBasicMaterial color="#000" transparent opacity={0.3 - liftY.current * 0.1} depthWrite={false} />
      </mesh>

      {/* body */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color={paint.color} roughness={paint.rough} metalness={paint.metal} />
      </mesh>

      {/* greenhouse */}
      {!car.flags.glassOut && (
        <mesh geometry={glassGeo} position={[0, 0.0, 0]} castShadow>
          <meshStandardMaterial color="#20262c" roughness={0.15} metalness={0.6} />
        </mesh>
      )}
      {car.flags.glassOut && (
        <group>
          <mesh geometry={glassGeo}>
            <meshStandardMaterial color="#14181c" roughness={1} />
          </mesh>
          {/* seats visible in stripped shell */}
          {!car.flags.interiorOut && (
            <>
              <mesh position={[-0.32, 0.85, 0.35]}><boxGeometry args={[0.36, 0.42, 0.4]} /><meshStandardMaterial color="#6e2f2a" roughness={1} /></mesh>
              <mesh position={[0.32, 0.85, 0.35]}><boxGeometry args={[0.36, 0.42, 0.4]} /><meshStandardMaterial color="#6e2f2a" roughness={1} /></mesh>
            </>
          )}
        </group>
      )}

      {/* roof panel */}
      <mesh position={[0, 1.19, -0.7]} castShadow>
        <boxGeometry args={[1.28, 0.05, 1.26]} />
        <meshStandardMaterial color={paint.color} roughness={paint.rough} metalness={paint.metal} />
      </mesh>
      {car.options.sunroof && (
        <mesh position={[0, 1.22, -0.55]}>
          <boxGeometry args={[0.7, 0.02, 0.55]} />
          <meshStandardMaterial color="#1a2026" roughness={0.1} metalness={0.7} />
        </mesh>
      )}

      {/* hood (hinged at cowl) */}
      <group ref={hood} position={[0, 0.72, 0.55]}>
        <mesh position={[0, 0.02, 0.55]} castShadow>
          <boxGeometry args={[1.42, 0.05, 1.1]} />
          <meshStandardMaterial color={paint.color} roughness={paint.rough} metalness={paint.metal} />
        </mesh>
        {gti && (
          <mesh position={[0, 0.05, 0.55]}>
            <boxGeometry args={[0.5, 0.02, 1.1]} />
            <meshStandardMaterial color="#a3271d" roughness={0.5} />
          </mesh>
        )}
      </group>

      {/* engine bay when open */}
      {car.flags.hoodOpen && (
        <group position={[0, 0.5, 1.0]}>
          <mesh><boxGeometry args={[1.3, 0.3, 0.95]} /><meshStandardMaterial color="#101317" roughness={1} /></mesh>
          {car.flags.engineIn ? (
            <group position={[0, 0.18, 0]}>
              <mesh castShadow><boxGeometry args={[0.9, 0.34, 0.62]} /><meshStandardMaterial color="#7c838c" metalness={0.6} roughness={0.4} /></mesh>
              <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.4, 0.1, 0.3]} /><meshStandardMaterial color="#3a3f45" metalness={0.5} roughness={0.5} /></mesh>
            </group>
          ) : (
            <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.02, 12]} />
              <meshStandardMaterial color="#2a2f35" roughness={0.6} metalness={0.4} />
            </mesh>
          )}
        </group>
      )}

      {/* tailgate */}
      <mesh position={[0, 0.95, -1.55]} rotation={[-0.55, 0, 0]}>
        <boxGeometry args={[1.3, 0.04, 0.62]} />
        <meshStandardMaterial color={paint.color} roughness={paint.rough} metalness={paint.metal} />
      </mesh>
      {gti && (
        <mesh position={[0, 1.02, -1.32]}>
          <boxGeometry args={[1.1, 0.06, 0.18]} />
          <meshStandardMaterial color="#14161a" roughness={0.6} />
        </mesh>
      )}

      {/* bumpers & lights */}
      <mesh position={[0, 0.38, 1.9]}><boxGeometry args={[1.5, 0.16, 0.14]} /><meshStandardMaterial color="#23262b" roughness={0.8} /></mesh>
      <mesh position={[0, 0.38, -1.9]}><boxGeometry args={[1.5, 0.16, 0.14]} /><meshStandardMaterial color="#23262b" roughness={0.8} /></mesh>
      <mesh position={[-0.5, 0.55, 1.95]}><boxGeometry args={[0.3, 0.14, 0.05]} /><meshStandardMaterial color="#e8e3c8" emissive="#776f45" emissiveIntensity={0.4} roughness={0.3} /></mesh>
      <mesh position={[0.5, 0.55, 1.95]}><boxGeometry args={[0.3, 0.14, 0.05]} /><meshStandardMaterial color="#e8e3c8" emissive="#776f45" emissiveIntensity={0.4} roughness={0.3} /></mesh>
      <mesh position={[-0.55, 0.6, -1.93]}><boxGeometry args={[0.24, 0.16, 0.04]} /><meshStandardMaterial color="#8c1f1a" emissive="#5e130f" emissiveIntensity={0.5} roughness={0.4} /></mesh>
      <mesh position={[0.55, 0.6, -1.93]}><boxGeometry args={[0.24, 0.16, 0.04]} /><meshStandardMaterial color="#8c1f1a" emissive="#5e130f" emissiveIntensity={0.5} roughness={0.4} /></mesh>
      {/* mirrors */}
      <mesh position={[-0.82, 0.82, 0.72]}><boxGeometry args={[0.14, 0.09, 0.12]} /><meshStandardMaterial color="#1d2126" roughness={0.6} /></mesh>
      <mesh position={[0.82, 0.82, 0.72]}><boxGeometry args={[0.14, 0.09, 0.12]} /><meshStandardMaterial color="#1d2126" roughness={0.6} /></mesh>

      {/* wheels / bare hubs */}
      {!car.flags.wheelsOff ? (
        <>
          <Wheel x={-0.68} z={1.22} alloy={car.options.alloys} />
          <Wheel x={0.68} z={1.22} alloy={car.options.alloys} />
          <Wheel x={-0.68} z={-1.28} alloy={car.options.alloys} />
          <Wheel x={0.68} z={-1.28} alloy={car.options.alloys} />
        </>
      ) : (
        <>
          {[1.22, -1.28].map((z) =>
            [-0.68, 0.68].map((x) => (
              <mesh key={`${x}${z}`} position={[x, 0.29, z]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.16, 0.16, 0.06, 14]} />
                <meshStandardMaterial color="#9aa0a6" metalness={0.7} roughness={0.35} />
              </mesh>
            )),
          )}
        </>
      )}

      {/* jack stands */}
      {fx.stands && (
        <>
          {[1.3, -1.4].map((z) =>
            [-0.62, 0.62].map((x) => (
              <group key={`${x}${z}`} position={[x, -0.28, z]}>
                <mesh position={[0, 0.26, 0]}><cylinderGeometry args={[0.03, 0.1, 0.8, 6]} /><meshStandardMaterial color="#c23b2e" roughness={0.5} /></mesh>
                <mesh position={[0, 0.66, 0]}><boxGeometry args={[0.17, 0.05, 0.17]} /><meshStandardMaterial color="#8d2c22" roughness={0.6} /></mesh>
              </group>
            )),
          )}
        </>
      )}

      <RustSpots car={car} />
      <Sparks on={fx.weld} />
      <Mist on={fx.paint} color={car.flags.basecoat || car.flags.clearcoat ? "#dfe6ea" : "#c9cdd1"} />

      {/* selection ring */}
      {fx.selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[1.55, 1.68, 40]} />
          <meshBasicMaterial color="#f5a524" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      )}
      {fx.running && !fx.selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[1.55, 1.62, 40]} />
          <meshBasicMaterial color="#58b7c9" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}


