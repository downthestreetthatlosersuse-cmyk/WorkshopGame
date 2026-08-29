import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { PlacedStation } from "../game/types";
import { STATION_DEFS, stationRect } from "../game/data";
import { useGame } from "../game/store";

const STEEL = "#8d959e";
const DARK = "#2a3038";
const AMBER = "#f5a524";

function Box({ p, s, c, m = 0.4, r = 0.5 }: { p: [number, number, number]; s: [number, number, number]; c: string; m?: number; r?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} />
    </mesh>
  );
}

function Cyl({ p, args, c, m = 0.5, r = 0.4, rot }: { p: [number, number, number]; args: [number, number, number, number]; c: string; m?: number; r?: number; rot?: [number, number, number] }) {
  return (
    <mesh position={p} rotation={rot ?? [0, 0, 0]} castShadow>
      <cylinderGeometry args={args} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} />
    </mesh>
  );
}

function TierPips({ tier }: { tier: number }) {
  return (
    <group position={[0, 0.04, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.35 + i * 0.18, 0, 0]}>
          <boxGeometry args={[0.1, 0.05, 0.1]} />
          <meshStandardMaterial color={i < tier ? AMBER : "#3a424c"} emissive={i < tier ? "#b97a10" : "#000"} emissiveIntensity={i < tier ? 0.8 : 0} />
        </mesh>
      ))}
    </group>
  );
}

function Beacon({ busy }: { busy: boolean }) {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (ref.current) ref.current.emissiveIntensity = busy ? 1.2 + Math.sin(s.clock.elapsedTime * 7) * 0.9 : 0.25;
  });
  return (
    <mesh position={[0, 0.1, 0]}>
      <sphereGeometry args={[0.09, 10, 8]} />
      <meshStandardMaterial ref={ref} color={busy ? "#f5a524" : "#4b5560"} emissive={busy ? "#f5a524" : "#2c333c"} emissiveIntensity={0.25} />
    </mesh>
  );
}

/* ---------- individual station models (footprint: w along x, d along z) ---------- */

function Bench({ tier }: { tier: number }) {
  return (
    <group>
      <Box p={[0, 0.45, -0.28]} s={[1.9, 0.9, 0.06]} c="#3c434c" m={0.2} r={0.8} />
      <Box p={[0, 0.9, -0.1]} s={[1.9, 0.07, 0.45]} c="#7d5a34" m={0} r={0.7} />
      {[-0.85, 0.85].map((x) => <Box key={x} p={[x, 0.45, -0.1]} s={[0.07, 0.9, 0.4]} c={DARK} />)}
      <Box p={[-0.5, 1.02, -0.1]} s={[0.42, 0.22, 0.26]} c="#b3382c" m={0.5} r={0.4} />
      {/* wall board with tools */}
      <Box p={[0, 1.5, -0.45]} s={[1.8, 0.75, 0.05]} c="#454d57" m={0.1} r={0.9} />
      {[-0.6, -0.3, 0, 0.3, 0.6].map((x, i) => <Box key={x} p={[x, 1.5 + (i % 2) * 0.12, -0.41]} s={[0.05, 0.3 - (i % 3) * 0.06, 0.03]} c="#c8ccd1" m={0.7} r={0.3} />)}
      {tier >= 2 && <Box p={[0.6, 0.42, 0.18]} s={[0.5, 0.84, 0.45]} c="#b3382c" m={0.5} r={0.4} />}
      {tier >= 3 && (
        <>
          <Box p={[-0.6, 0.42, 0.18]} s={[0.5, 0.84, 0.45]} c="#31568a" m={0.5} r={0.4} />
          <Box p={[0, 2.05, -0.42]} s={[1.8, 0.08, 0.1]} c="#d8dde2" m={0.2} r={0.3} />
        </>
      )}
      <TierPips tier={tier} />
    </group>
  );
}

function Lift({ tier, occupied }: { tier: number; occupied: boolean }) {
  const armY = occupied ? 1.0 : 0.25;
  return (
    <group>
      {[-1.25, 1.25].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box p={[0, 1.4, 0.9]} s={[0.28, 2.8, 0.28]} c="#d8a020" m={0.5} r={0.4} />
          <Box p={[0, 1.4, -0.9]} s={[0.28, 2.8, 0.28]} c="#d8a020" m={0.5} r={0.4} />
          <Box p={[0, 2.85, 0]} s={[0.24, 0.16, 2.0]} c={DARK} m={0.5} r={0.4} />
          <Cyl p={[0, 1.2, 0]} args={[0.07, 0.07, armY * 2, 10]} c={STEEL} m={0.8} r={0.25} />
          <Box p={[0, armY, 0]} s={[0.5, 0.09, 2.1]} c="#3a424c" m={0.6} r={0.4} />
        </group>
      ))}
      {tier >= 2 && <Box p={[0, 0.03, 0]} s={[2.7, 0.06, 4.2]} c="#232930" m={0.2} r={0.9} />}
      {tier >= 3 && <Box p={[0, 3.05, 0]} s={[2.7, 0.12, 0.3]} c="#d8a020" m={0.5} r={0.4} />}
      <TierPips tier={tier} />
    </group>
  );
}

function Hoist({ tier, occupied }: { tier: number; occupied: boolean }) {
  return (
    <group>
      {/* crane */}
      <Box p={[-0.55, 0.05, 0]} s={[0.9, 0.1, 0.5]} c="#b3382c" m={0.5} r={0.5} />
      <Box p={[-0.55, 0.95, -0.15]} s={[0.14, 1.8, 0.14]} c="#b3382c" m={0.5} r={0.5} />
      <Box p={[-0.15, 1.82, -0.15]} s={[1.0, 0.1, 0.12]} c="#b3382c" m={0.5} r={0.5} />
      <Cyl p={[0.25, 1.4, -0.15]} args={[0.015, 0.015, 0.75, 6]} c="#c8ccd1" m={0.8} r={0.3} />
      <mesh position={[0.25, 1.0, -0.15]}><boxGeometry args={[0.09, 0.12, 0.05]} /><meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.3} /></mesh>
      {/* engine stand */}
      <group position={[0.45, 0, 0.55]}>
        <Cyl p={[0, 0.4, 0]} args={[0.05, 0.05, 0.8, 8]} c="#31568a" />
        <Box p={[0, 0.82, 0]} s={[0.5, 0.08, 0.5]} c="#31568a" m={0.5} r={0.4} />
        <Box p={[0, 0.05, 0]} s={[0.6, 0.1, 0.6]} c={DARK} />
        {occupied && (
          <group position={[0, 1.15, 0]}>
            <Box p={[0, 0, 0]} s={[0.46, 0.5, 0.42]} c="#7c838c" m={0.7} r={0.35} />
            <Box p={[0, 0.3, 0]} s={[0.3, 0.12, 0.3]} c="#4a5058" m={0.6} r={0.4} />
            <Cyl p={[0.12, -0.1, 0.24]} args={[0.05, 0.05, 0.1, 8]} c="#20242a" rot={[Math.PI / 2, 0, 0]} />
          </group>
        )}
      </group>
      {tier >= 2 && <Box p={[-0.55, 1.2, 0.45]} s={[0.55, 0.9, 0.3]} c="#454d57" m={0.3} r={0.6} />}
      {tier >= 3 && <Box p={[0.45, 1.9, 0.55]} s={[0.12, 1.1, 0.12]} c="#31568a" />}
      <TierPips tier={tier} />
    </group>
  );
}

function Weld({ tier }: { tier: number }) {
  return (
    <group>
      <Box p={[0, 0.45, -0.3]} s={[1.7, 0.08, 1.0]} c="#3a424c" m={0.6} r={0.45} />
      {[-0.75, 0.75].map((x) => <Box key={x} p={[x, 0.22, -0.3]} s={[0.08, 0.44, 0.9]} c={DARK} />)}
      <Box p={[-0.55, 0.72, -0.45]} s={[0.4, 0.45, 0.3]} c="#31568a" m={0.5} r={0.4} />
      <Cyl p={[0.6, 0.35, -0.7]} args={[0.12, 0.12, 0.7, 10]} c={tier >= 3 ? "#1f6b46" : "#5a2d70"} m={0.6} r={0.35} />
      {tier >= 2 && <Cyl p={[0.32, 0.35, -0.72]} args={[0.1, 0.1, 0.62, 10]} c="#14171b" m={0.6} r={0.35} />}
      {/* welding screen */}
      <Box p={[0.15, 1.05, -0.62]} s={[0.6, 0.5, 0.04]} c="#22303c" m={0.1} r={0.5} />
      <Box p={[0.15, 1.05, -0.6]} s={[0.5, 0.4, 0.02]} c="#3d5a6e" m={0.1} r={0.2} />
      {tier >= 3 && <Box p={[0.75, 0.9, -0.3]} s={[0.3, 0.06, 0.5]} c="#8d959e" m={0.7} r={0.3} />}
      <TierPips tier={tier} />
    </group>
  );
}

function Washer({ tier }: { tier: number }) {
  return (
    <group>
      <Box p={[0, 0.4, 0]} s={[0.85, 0.8, 0.85]} c="#31568a" m={0.4} r={0.5} />
      <mesh position={[0, 0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.7, 0.7]} />
        <meshStandardMaterial color={tier >= 2 ? "#3f7f8f" : "#33475c"} roughness={0.1} metalness={0.3} />
      </mesh>
      <Box p={[0.5, 0.55, 0]} s={[0.12, 0.5, 0.12]} c={DARK} />
      <TierPips tier={tier} />
    </group>
  );
}

function Blast({ tier }: { tier: number }) {
  const w = tier >= 2 ? 1.8 : 1.5;
  return (
    <group>
      <Box p={[0, 0.6, -0.15]} s={[w, 1.2, 0.7]} c="#4a5a42" m={0.3} r={0.6} />
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.75, 0.21]}>
          <boxGeometry args={[0.4, 0.4, 0.03]} />
          <meshStandardMaterial color="#1a2228" roughness={0.15} metalness={0.5} />
        </mesh>
      ))}
      {[-0.35, 0.35].map((x) => (
        <Cyl key={`g${x}`} p={[x, 0.42, 0.25]} args={[0.05, 0.04, 0.16, 8]} c="#c8a24a" rot={[Math.PI / 2.4, 0, 0]} />
      ))}
      <Cyl p={[0, 1.35, -0.15]} args={[0.09, 0.09, 0.4, 10]} c={STEEL} m={0.7} r={0.3} />
      {tier >= 3 && <Box p={[0, 0.5, 0.4]} s={[0.9, 1.0, 0.3]} c="#3c4a36" m={0.3} r={0.6} />}
      <TierPips tier={tier} />
    </group>
  );
}

function Booth({ tier }: { tier: number }) {
  const wallH = 2.6;
  return (
    <group>
      {/* floor */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.6, 5.6]} />
        <meshStandardMaterial color="#787d82" roughness={0.9} />
      </mesh>
      {/* walls: back + two sides, front open */}
      <Box p={[0, wallH / 2, -2.8]} s={[5, wallH, 0.12]} c="#b9bec4" m={0.3} r={0.5} />
      <Box p={[-2.45, wallH / 2, 0]} s={[0.12, wallH, 5.6]} c="#c7ccd2" m={0.3} r={0.5} />
      <Box p={[2.45, wallH / 2, 0]} s={[0.12, wallH, 5.6]} c="#c7ccd2" m={0.3} r={0.5} />
      {/* filter wall glow */}
      <Box p={[0, 1.5, -2.7]} s={[4.4, 1.8, 0.06]} c="#e8ecef" m={0.1} r={0.4} />
      {/* roof frame */}
      <Box p={[0, wallH + 0.08, 0]} s={[5, 0.14, 5.7]} c="#8d959e" m={0.5} r={0.4} />
      {/* light strips */}
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, wallH - 0.02, 0]}>
          <boxGeometry args={[0.16, 0.04, 4.6]} />
          <meshStandardMaterial color="#fff6dd" emissive="#ffe9b0" emissiveIntensity={1.1} />
        </mesh>
      ))}
      {/* fans */}
      {[-1.6, 1.6].map((z) => (
        <group key={z} position={[2.55, 1.9, z]}>
          <Box p={[0.12, 0, 0]} s={[0.3, 0.7, 0.7]} c={DARK} m={0.4} r={0.5} />
          <Cyl p={[0.3, 0, 0]} args={[0.26, 0.26, 0.06, 12]} c="#575f68" m={0.7} r={0.3} rot={[0, 0, Math.PI / 2]} />
        </group>
      ))}
      {/* hazard entry strip */}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 0.03, 2.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.5, 0.9]} />
          <meshStandardMaterial color="#d8a020" roughness={0.8} />
        </mesh>
      ))}
      {tier >= 2 && <Box p={[-2.75, 1.2, -1.5]} s={[0.4, 2.0, 1.2]} c="#b3382c" m={0.4} r={0.5} />}
      {tier >= 3 && <Box p={[0, wallH + 0.4, -1.5]} s={[3.4, 0.5, 2.2]} c="#9aa1a8" m={0.5} r={0.4} />}
      <TierPips tier={tier} />
    </group>
  );
}

function Scanner({ tier }: { tier: number }) {
  return (
    <group>
      <Cyl p={[0, 0.3, 0]} args={[0.05, 0.07, 0.6, 8]} c={DARK} />
      <Box p={[0, 0.62, 0]} s={[0.4, 0.06, 0.35]} c="#3a424c" m={0.5} r={0.4} />
      <group position={[0, 0.95, -0.05]} rotation={[-0.3, 0, 0]}>
        <Box p={[0, 0, 0]} s={[0.55, 0.42, 0.05]} c="#14181d" m={0.3} r={0.5} />
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.46, 0.33]} />
          <meshStandardMaterial color="#123c46" emissive="#2ea8bf" emissiveIntensity={tier >= 2 ? 1.1 : 0.6} />
        </mesh>
      </group>
      {tier >= 3 && <Box p={[0.3, 0.75, 0.1]} s={[0.12, 0.4, 0.12]} c={DARK} />}
      <TierPips tier={tier} />
    </group>
  );
}

function Align({ tier }: { tier: number }) {
  return (
    <group>
      <Box p={[0, 0.08, 0]} s={[2.9, 0.16, 4.6]} c="#5c646d" m={0.4} r={0.6} />
      {[-1.45, 1.45].map((x) => <Box key={x} p={[x, 0.1, 0]} s={[0.14, 0.2, 4.6]} c="#d8a020" m={0.4} r={0.5} />)}
      {[-0.8, 0.8].map((x) => (
        <group key={x} position={[x, 0, 1.6]}>
          <Cyl p={[0, 0.5, 0]} args={[0.04, 0.04, 0.9, 8]} c={STEEL} m={0.8} r={0.3} />
          <Box p={[0, 0.85, 0]} s={[0.34, 0.3, 0.05]} c={tier >= 3 ? "#14181d" : "#e8ecef"} m={0.2} r={0.4} />
        </group>
      ))}
      <Box p={[1.7, 0.6, -1.7]} s={[0.5, 1.1, 0.4]} c="#31568a" m={0.4} r={0.5} />
      <TierPips tier={tier} />
    </group>
  );
}

function Dyno({ tier }: { tier: number }) {
  return (
    <group>
      <Box p={[0, 0.1, 0]} s={[3.6, 0.2, 4.4]} c="#4a525b" m={0.5} r={0.5} />
      {[-0.7, 0.7].map((x) => (
        <group key={x} position={[x, 0.22, 0.4]}>
          <Box p={[0, 0, 0]} s={[0.9, 0.24, 1.6]} c="#20242a" m={0.5} r={0.5} />
          <Cyl p={[0, 0.12, -0.3]} args={[0.28, 0.28, 0.92, 14]} c={STEEL} m={0.85} r={0.25} rot={[0, 0, Math.PI / 2]} />
          <Cyl p={[0, 0.12, 0.4]} args={[0.28, 0.28, 0.92, 14]} c={STEEL} m={0.85} r={0.25} rot={[0, 0, Math.PI / 2]} />
        </group>
      ))}
      {/* control room */}
      <Box p={[-1.2, 0.9, -1.9]} s={[1.2, 1.6, 1.0]} c="#3c434c" m={0.3} r={0.6} />
      <mesh position={[-1.2, 1.1, -1.38]}>
        <planeGeometry args={[0.9, 0.6]} />
        <meshStandardMaterial color="#12283a" emissive="#2e7fa8" emissiveIntensity={0.8} />
      </mesh>
      {/* fan wall */}
      <Box p={[0, 1.2, -2.15]} s={[1.6, 1.6, 0.2]} c={DARK} m={0.4} r={0.6} />
      <Cyl p={[0, 1.2, -2.04]} args={[0.55, 0.55, 0.08, 16]} c="#575f68" m={0.7} r={0.3} rot={[Math.PI / 2, 0, 0]} />
      {tier >= 3 && <Box p={[1.4, 0.7, -1.9]} s={[0.8, 1.2, 0.8]} c="#b3382c" m={0.4} r={0.5} />}
      <TierPips tier={tier} />
    </group>
  );
}

const MODELS: Record<string, (s: PlacedStation) => JSX.Element> = {
  bench: (s) => <Bench tier={s.tier} />,
  lift: (s) => <Lift tier={s.tier} occupied={s.occupant != null} />,
  hoist: (s) => <Hoist tier={s.tier} occupied={s.occupant != null} />,
  weld: (s) => <Weld tier={s.tier} />,
  washer: (s) => <Washer tier={s.tier} />,
  blast: (s) => <Blast tier={s.tier} />,
  booth: (s) => <Booth tier={s.tier} />,
  scanner: (s) => <Scanner tier={s.tier} />,
  align: (s) => <Align tier={s.tier} />,
  dyno: (s) => <Dyno tier={s.tier} />,
};

export function StationMesh({ st, selected }: { st: PlacedStation; selected: boolean }) {
  const d = STATION_DEFS[st.def];
  const r = stationRect({ w: d.w, d: d.d, x: st.x, z: st.z, rot: st.rot });
  const cx = r.x + r.w / 2;
  const cz = r.z + r.d / 2;
  const Model = MODELS[st.def];
  return (
    <group
      position={[cx, 0, cz]}
      rotation={[0, (-st.rot * Math.PI) / 2, 0]}
      onClick={(e) => {
        if (e.delta > 6) return;
        e.stopPropagation();
        useGame.getState().selectStation(st.id);
      }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = "default"; }}
    >
      {Model(st)}
      <group position={[d.w / 2 - 0.3, 0, d.d / 2 - 0.3]}>
        <Beacon busy={st.occupant != null} />
      </group>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <planeGeometry args={[d.w + 0.3, d.d + 0.3]} />
          <meshBasicMaterial color="#f5a524" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

export function PlacementGhost() {
  const placing = useGame((s) => s.placing);
  const rot = useGame((s) => s.placingRot);
  const x = useGame((s) => s.placeX);
  const z = useGame((s) => s.placeZ);
  const ok = useGame((s) => s.placeOk);
  if (!placing) return null;
  const d = STATION_DEFS[placing];
  const r = stationRect({ w: d.w, d: d.d, x, z, rot });
  return (
    <group position={[r.x + r.w / 2, 0.05, r.z + r.d / 2]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[r.w, r.d]} />
        <meshBasicMaterial color={ok ? "#4cc07d" : "#e05555"} transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[r.w, 1, r.d]} />
        <meshBasicMaterial color={ok ? "#4cc07d" : "#e05555"} transparent opacity={0.14} wireframe />
      </mesh>
    </group>
  );
}
