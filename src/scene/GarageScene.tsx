import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGame } from "../game/store";
import { CAR_L, CAR_W, DOOR_W, GARAGES, taskById } from "../game/data";
import { CarMesh, type CarFx } from "./CarMesh";
import { MeridianMesh } from "./MeridianMesh";
import { CorsaroMesh } from "./CorsaroMesh";
import { PlacementGhost, StationMesh } from "./StationMesh";
import { Workers } from "./WorkerMesh";
import type { Car } from "../game/types";

/* ---------- shared camera state ---------- */
export const cam = { tx: 5, tz: 4, yaw: 0.65, yawT: 0.65, zoom: 2.4, zoomT: 2.4 };
export const camApi = {
  rotate: () => { cam.yawT += Math.PI / 2; },
  zoomBy: (f: number) => { cam.zoomT = Math.max(0.8, Math.min(6, cam.zoomT * f)); },
  focus: (x: number, z: number) => { cam.tx = x; cam.tz = z; },
};

function CameraRig() {
  const { camera, size } = useThree();
  useEffect(() => {
    const c = camera as THREE.OrthographicCamera;
    const a = size.width / size.height;
    c.left = -16 * a; c.right = 16 * a; c.top = 16; c.bottom = -16;
    c.near = -100; c.far = 300;
    c.updateProjectionMatrix();
  }, [camera, size]);
  useFrame((_, dt) => {
    const c = camera as THREE.OrthographicCamera;
    const k = 1 - Math.exp(-dt * 8);
    cam.yaw += (cam.yawT - cam.yaw) * k;
    cam.zoom += (cam.zoomT - cam.zoom) * k;
    const el = 0.98; // ~56° from horizontal: top-down but with depth
    const d = 60;
    c.position.set(
      cam.tx + Math.sin(cam.yaw) * Math.cos(el) * d,
      Math.sin(el) * d,
      cam.tz + Math.cos(cam.yaw) * Math.cos(el) * d,
    );
    c.lookAt(cam.tx, 0, cam.tz);
    c.zoom = cam.zoom;
    c.updateProjectionMatrix();
  });
  return null;
}

/* ---------- textures ---------- */
function makeFloorTexture(level: number, spots: [number, number][]): THREE.CanvasTexture {
  const g = GARAGES[level];
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#5d636a";
  ctx.fillRect(0, 0, 1024, 1024);
  // concrete noise
  const rng = (() => { let s = level * 999 + 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  for (let i = 0; i < 900; i++) {
    const x = rng() * 1024, y = rng() * 1024, r = rng() * 26 + 4;
    ctx.fillStyle = `rgba(${rng() > 0.5 ? "40,44,50" : "120,126,133"},${0.04 + rng() * 0.06})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  // tile grid
  ctx.strokeStyle = "rgba(30,34,40,0.28)";
  ctx.lineWidth = 2;
  const tw = 1024 / g.w, th = 1024 / g.h;
  for (let i = 0; i <= g.w; i++) { ctx.beginPath(); ctx.moveTo(i * tw, 0); ctx.lineTo(i * tw, 1024); ctx.stroke(); }
  for (let j = 0; j <= g.h; j++) { ctx.beginPath(); ctx.moveTo(0, j * th); ctx.lineTo(1024, j * th); ctx.stroke(); }
  // oil stains near bays
  for (const s of spots.length ? spots : g.spots) {
    ctx.fillStyle = "rgba(25,27,31,0.20)";
    ctx.beginPath();
    ctx.ellipse((s[0] / g.w) * 1024, (s[1] / g.h) * 1024, 60, 90, 0.3, 0, 7);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function makeBayTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 420;
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 420);
  ctx.strokeStyle = "#e8b93c";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 404);
  // chevrons at entry (bottom)
  ctx.fillStyle = "rgba(232,185,60,0.75)";
  for (let i = 0; i < 4; i++) {
    const x = 30 + i * 55;
    ctx.beginPath();
    ctx.moveTo(x, 400); ctx.lineTo(x + 26, 372); ctx.lineTo(x + 52, 400);
    ctx.lineTo(x + 52, 412); ctx.lineTo(x + 26, 386); ctx.lineTo(x, 412);
    ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

/* ---------- environment ---------- */
function Garage() {
  const level = useGame((s) => s.garageLevel);
  const spots = useGame((s) => s.spots);
  const g = GARAGES[level];
  const floorTex = useMemo(() => makeFloorTexture(level, spots), [level, spots]);
  const H = 1.5;

  const walls: { p: [number, number, number]; s: [number, number, number] }[] = useMemo(() => {
    const t = 0.25;
    const doorL = g.w / 2 - DOOR_W / 2;
    const doorR = g.w / 2 + DOOR_W / 2;
    return [
      { p: [g.w / 2, H / 2, -t / 2], s: [g.w + t * 2, H, t] },                       // north
      { p: [doorL / 2, H / 2, g.h + t / 2], s: [doorL, H, t] },                     // south left
      { p: [(g.w + doorR) / 2, H / 2, g.h + t / 2], s: [g.w - doorR, H, t] },       // south right
      { p: [-t / 2, H / 2, g.h / 2], s: [t, H, g.h] },                              // west
      { p: [g.w + t / 2, H / 2, g.h / 2], s: [t, H, g.h] },                         // east
    ];
  }, [g]);

  return (
    <group>
      {/* outside ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[g.w / 2, -0.02, g.h / 2 + 6]} receiveShadow>
        <planeGeometry args={[g.w + 30, g.h + 40]} />
        <meshStandardMaterial color="#31363c" roughness={1} />
      </mesh>
      {/* apron in front of door */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[g.w / 2, -0.005, g.h + 3.4]}>
        <planeGeometry args={[DOOR_W + 3, 7]} />
        <meshStandardMaterial color="#4a5057" roughness={0.95} />
      </mesh>
      {/* interior floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[g.w / 2, 0, g.h / 2]} receiveShadow>
        <planeGeometry args={[g.w, g.h]} />
        <meshStandardMaterial map={floorTex} roughness={0.92} metalness={0.05} />
      </mesh>

      {/* walls */}
      {walls.map((w, i) => (
        <mesh key={i} position={w.p} castShadow receiveShadow>
          <boxGeometry args={w.s} />
          <meshStandardMaterial color="#485059" roughness={0.85} />
        </mesh>
      ))}
      {/* door frame posts */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[g.w / 2 + (s * DOOR_W) / 2, 1.0, g.h]}>
          <boxGeometry args={[0.22, 2.0, 0.22]} />
          <meshStandardMaterial color="#d8a020" roughness={0.5} />
        </mesh>
      ))}
      {/* wall trim stripe */}
      <mesh position={[g.w / 2, 1.28, 0.02]}>
        <boxGeometry args={[g.w, 0.12, 0.02]} />
        <meshStandardMaterial color="#d8a020" roughness={0.6} />
      </mesh>
      {/* decor: drums + tyre stack in corners */}
      <group position={[g.w - 0.9, 0, 0.9]}>
        <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.7, 12]} /><meshStandardMaterial color="#7a3b2e" roughness={0.7} /></mesh>
        <mesh position={[0.7, 0.35, 0.15]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.7, 12]} /><meshStandardMaterial color="#2e5a7a" roughness={0.7} /></mesh>
        <mesh position={[0.3, 1.0, 0.05]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.7, 12]} /><meshStandardMaterial color="#5a6a3a" roughness={0.7} /></mesh>
      </group>
      <group position={[g.w - 1.1, 0, g.h - 1.1]}>
        {[0.14, 0.4, 0.66].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.3 - i * 0.01, 0.13, 8, 18]} />
            <meshStandardMaterial color="#1a1c1f" roughness={0.95} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ---------- parking bays (player-movable in layout mode) ---------- */
function BayMarkings() {
  const spots = useGame((s) => s.spots);
  const layoutMode = useGame((s) => s.layoutMode);
  const movingSpot = useGame((s) => s.movingSpot);
  const selectSpot = useGame((s) => s.selectSpot);
  const setSpotCursor = useGame((s) => s.setSpotCursor);
  const bayTex = useMemo(() => makeBayTexture(), []);
  const [hover, setHover] = useState<number | null>(null);

  return (
    <group>
      {spots.map((sp, i) => {
        const active = layoutMode && movingSpot === i;
        const hot = layoutMode && (hover === i || active);
        return (
          <mesh
            key={i}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[sp[0], 0.012, sp[1]]}
            onClick={(e) => {
              if (!layoutMode) return;
              if (e.delta > 6) return;
              e.stopPropagation();
              selectSpot(i);
            }}
            onPointerMove={(e) => {
              if (layoutMode && movingSpot != null) {
                e.stopPropagation();
                setSpotCursor(e.point.x, e.point.z);
              }
            }}
            onPointerOver={(e) => {
              if (!layoutMode) return;
              e.stopPropagation();
              setHover(i);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHover((h) => (h === i ? null : h));
              if (layoutMode) document.body.style.cursor = "default";
            }}
          >
            <planeGeometry args={[CAR_W + 0.35, CAR_L + 0.35]} />
            <meshBasicMaterial
              map={bayTex}
              transparent
              depthWrite={false}
              opacity={active ? 0.3 : hot ? 1 : 0.85}
              color={active ? "#58b7c9" : hot ? "#ffc95e" : "#ffffff"}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function SpotGhost() {
  const layoutMode = useGame((s) => s.layoutMode);
  const movingSpot = useGame((s) => s.movingSpot);
  const spotX = useGame((s) => s.spotX);
  const spotZ = useGame((s) => s.spotZ);
  const spotOk = useGame((s) => s.spotOk);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(CAR_W, CAR_L)), []);
  if (!layoutMode || movingSpot == null) return null;
  const col = spotOk ? "#4cc07d" : "#e05555";
  return (
    <group position={[spotX, 0.025, spotZ]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CAR_W, CAR_L]} />
        <meshBasicMaterial color={col} transparent opacity={0.15} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edges} rotation={[-Math.PI / 2, 0, 0]}>
        <lineBasicMaterial color={col} transparent opacity={0.9} />
      </lineSegments>
    </group>
  );
}

/* ---------- cars with fx ---------- */
function Cars() {
  const cars = useGame((s) => s.cars);
  const jobs = useGame((s) => s.jobs);
  const stations = useGame((s) => s.stations);
  const selCar = useGame((s) => s.selCar);
  const youJob = useGame((s) => s.youJob);
  const staff = useGame((s) => s.staff);

  const busyJobIds = new Set<number>();
  if (youJob != null) busyJobIds.add(youJob);
  for (const w of staff) if (w.job != null) busyJobIds.add(w.job);

  return (
    <group>
      {cars.map((car: Car) => {
        const activeJob = car.queue.map((id) => jobs.find((j) => j.id === id)).find((j) => j && busyJobIds.has(j.id));
        let fx: CarFx = { lift: false, stands: false, weld: false, paint: false, selected: selCar === car.id, running: !!activeJob };
        if (activeJob) {
          const task = taskById(activeJob.taskId);
          const st = activeJob.stationId != null ? stations.find((x) => x.id === activeJob.stationId) : undefined;
          if (st) {
            if (st.def === "lift") fx = { ...fx, lift: car.dockedStation === st.id };
            if (st.def === "booth") fx = { ...fx, paint: ["prime", "base", "clear"].includes(task.id) };
            if (st.def === "weld") fx = { ...fx, stands: true, weld: true };
          } else if (["pads"].includes(task.id)) {
            fx = { ...fx, stands: true };
          }
        }
        return car.model === "meridian"
          ? <MeridianMesh key={car.id} car={car} fx={fx} />
          : car.model === "corsaro"
          ? <CorsaroMesh key={car.id} car={car} fx={fx} />
          : <CarMesh key={car.id} car={car} fx={fx} />;
      })}
    </group>
  );
}

/* ---------- interaction floor ---------- */
function Interaction() {
  const level = useGame((s) => s.garageLevel);
  const g = GARAGES[level];
  const drag = useRef<{ px: number; py: number; tx: number; tz: number; moved: number } | null>(null);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!drag.current) return;
      const d = drag.current;
      const dx = e.clientX - d.px, dy = e.clientY - d.py;
      d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
      const wpp = 32 / cam.zoom / size.height;
      const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
      cam.tx = d.tx - (rx * dx - fx * dy) * wpp;
      cam.tz = d.tz - (rz * dx - fz * dy) * wpp;
    };
    const up = () => { drag.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [size]);

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[g.w / 2, -0.05, g.h / 2 + 2]}
      onPointerDown={(e) => {
        drag.current = { px: e.clientX, py: e.clientY, tx: cam.tx, tz: cam.tz, moved: 0 };
      }}
      onPointerMove={(e) => {
        const st = useGame.getState();
        if (st.placing) st.setPlaceCursor(e.point.x, e.point.z);
        else if (st.layoutMode && st.movingSpot != null) st.setSpotCursor(e.point.x, e.point.z);
      }}
      onClick={(e) => {
        if (e.delta > 6) return;
        const s = useGame.getState();
        if (s.placing) { s.confirmPlace(); return; }
        if (s.layoutMode) {
          if (s.movingSpot != null) s.confirmSpot();
          else s.selectSpot(null);
          return;
        }
        s.selectCar(null);
        s.selectStation(null);
      }}
    >
      <planeGeometry args={[g.w + 40, g.h + 44]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ---------- root ---------- */
export default function GarageScene() {
  const stations = useGame((s) => s.stations);
  const selStation = useGame((s) => s.selStation);
  const movingStation = useGame((s) => s.movingStation);
  const level = useGame((s) => s.garageLevel);

  // fit camera on garage change
  useEffect(() => {
    const g = GARAGES[level];
    cam.zoomT = Math.min(2.6, 34 / Math.max(g.w, g.h * 1.15));
    camApi.focus(g.w / 2, g.h / 2);
  }, [level]);

  return (
    <Canvas
      shadows
      orthographic
      dpr={[1, 1.75]}
      camera={{ position: [30, 40, 30], zoom: 2, near: -100, far: 300 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#23282e"]} />
      <fog attach="fog" args={["#23282e", 110, 260]} />
      <CameraRig />
      <hemisphereLight args={["#c8d4e0", "#3a4046", 0.85]} />
      <directionalLight
        position={[30, 36, 22]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <directionalLight position={[-12, 14, -10]} intensity={0.25} color="#9db4c8" />
      <Garage />
      <BayMarkings />
      {stations.map((st) =>
        st.id === movingStation ? null : (
          <StationMesh key={st.id} st={st} selected={selStation === st.id} />
        ),
      )}
      <Cars />
      <Workers />
      <PlacementGhost />
      <SpotGhost />
      <Interaction />
    </Canvas>
  );
}
