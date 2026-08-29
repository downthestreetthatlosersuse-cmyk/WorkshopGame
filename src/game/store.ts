import { create } from "zustand";
import type {
  Car, GameState, Job, Listing, PlacedStation, Staff, StationDefId, Toast,
} from "./types";
import {
  CAR_L, CAR_W, DOOR_W, GARAGES, STATION_DEFS, TASKS, taskById,
  bayAnchor, clamp, computeQuality, fmt, mulberry32, ri, rollCandidates,
  rollListings, skillFor, stationRect, rectsHit, stripValue, valueOf, workSpeed,
  sellFraction, HIDDEN_FIX, defaultFlags, plate,
} from "./data";

const MIN_PER_SEC = 10; // game minutes per real second at 1x
const DAY_START = 480;  // 08:00
const DAY_END = 1080;   // 18:00
const SAVE_KEY = "rustline92-save-v1";

export interface Actions {
  newGame: () => void;
  continueGame: () => boolean;
  start: () => void;
  setSpeed: (s: 0 | 1 | 2 | 4) => void;
  tick: (realDt: number) => void;
  toast: (kind: Toast["kind"], text: string) => void;
  dismissToast: (id: number) => void;
  selectCar: (id: number | null) => void;
  selectStation: (id: number | null) => void;
  openModal: (m: GameState["modal"]) => void;
  startPlacing: (def: StationDefId) => void;
  startMoveStation: (id: number) => void;
  cancelPlacing: () => void;
  rotatePlacing: () => void;
  setPlaceCursor: (x: number, z: number) => void;
  confirmPlace: () => void;
  toggleLayout: () => void;
  selectSpot: (i: number | null) => void;
  setSpotCursor: (x: number, z: number) => void;
  confirmSpot: () => void;
  deleteSpot: () => void;
  upgradeStation: (id: number) => void;
  sellStation: (id: number) => void;
  buyCar: (listingId: number) => void;
  startTask: (carId: number, taskId: string, workerId: number) => void;
  cancelQueued: (carId: number, jobId: number) => void;
  toggleList: (carId: number) => void;
  acceptOffer: (carId: number, offerId: number) => void;
  quickSell: (carId: number) => void;
  hire: (id: number) => void;
  fire: (id: number) => void;
  upgradeGarage: () => void;
}

export type Store = GameState & { youJob: number | null } & Actions;

let toastId = 1;

function makeCar(id: number, l: Listing, spot: number, spotPos: [number, number], W: number, H: number): Car {
  return {
    id, model: l.model, body: l.body ?? (l.model === "meridian" ? "sedan" : "hatch"), trim: l.trim, year: l.year, colorHex: l.colorHex, colorName: l.colorName,
    km: l.km, engineKm: l.km, plate: plate(Math.random),
    pricePaid: l.price, invested: 0, options: { ...l.options },
    cond: { ...l.cond }, flags: { ...defaultFlags(), ...l.flags, runs: !(l.flags?.seized) && l.cond.engine > 18 },
    hidden: [...l.hidden], done: [], craft: [],
    spot, x: W / 2, z: H + 2.6, rot: 0,
    tx: spotPos[0], tz: spotPos[1], trot: 0,
    dockedStation: null, offers: [], offerTimer: 0, queue: [],
    history: [`Bought from ${l.seller.toLowerCase()} — ${l.title.toLowerCase()}`],
  };
}

function initState(): GameState & { youJob: number | null } {
  return {
    started: false, hasSave: typeof localStorage !== "undefined" && !!localStorage.getItem(SAVE_KEY),
    cash: 3500, rep: 5, day: 1, minutes: DAY_START, speed: 1,
    garageLevel: 1, cars: [], stations: [], staff: [], candidates: [],
    listings: [], jobs: [], ledger: [],
    you: { mech: 24, body: 14, paint: 8, xp: 0 },
    stats: { bought: 0, sold: 0, profit: 0, jobsDone: 0 },
    selCar: null, selStation: null, modal: null,
    placing: null, placingRot: 0, placeX: 0, placeZ: 0, placeOk: false,
    movingStation: null, layoutMode: false, movingSpot: null,
    spotX: 0, spotZ: 0, spotOk: false, spots: [],
    toasts: [], nextId: 100, youJob: null,
  };
}

function bootStations(level: number): PlacedStation[] {
  // every garage comes with a basic toolbox in the back-left corner, clear of bays and the door
  const g = GARAGES[level];
  return [{ id: 1, def: "bench", tier: 1, x: 0, z: g.h - 1, rot: 0, occupant: null, invested: 320 }];
}

export const useGame = create<Store>()((set, get) => {
  /* ---------- helpers ---------- */
  const pushToast = (kind: Toast["kind"], text: string) => {
    set((s) => ({ toasts: [...s.toasts.slice(-4), { id: toastId++, kind, text }] }));
  };
  const workerJob = (s: Store, id: number): number | null => (id === 0 ? s.youJob : s.staff.find((w) => w.id === id)?.job ?? null);
  const setWorkerJob = (s: Store, id: number, job: number | null) => {
    if (id === 0) s.youJob = job;
    else { const w = s.staff.find((x) => x.id === id); if (w) w.job = job; }
  };
  const workerSkills = (s: Store, id: number) =>
    id === 0 ? { mech: s.you.mech, body: s.you.body, paint: s.you.paint } : (() => { const w = s.staff.find((x) => x.id === id)!; return { mech: w.mech, body: w.body, paint: w.paint }; })();
  const workerTrait = (s: Store, id: number): Staff["trait"] =>
    id === 0 ? "none" : s.staff.find((x) => x.id === id)?.trait ?? "none";
  const workerName = (s: Store, id: number) => (id === 0 ? "You" : s.staff.find((x) => x.id === id)?.name ?? "?");

  const spotPos = (s: { garageLevel: number; spots: [number, number][] }, idx: number): [number, number] => {
    const g = GARAGES[s.garageLevel];
    return s.spots[idx] ?? g.spots[idx] ?? [g.w / 2, g.h / 2];
  };

  const sendCarHome = (s: Store, car: Car) => {
    if (car.dockedStation != null) {
      const st = s.stations.find((x) => x.id === car.dockedStation);
      if (st && st.occupant === car.id) st.occupant = null;
      car.dockedStation = null;
    }
    const [x, z] = spotPos(s, car.spot);
    car.tx = x; car.tz = z; car.trot = 0;
  };

  const tryDock = (s: Store, car: Car, station: PlacedStation): boolean => {
    if (station.occupant != null && station.occupant !== car.id) return false;
    const d = STATION_DEFS[station.def];
    station.occupant = car.id;
    car.dockedStation = station.id;
    const a = bayAnchor({ x: station.x, z: station.z, w: d.w, d: d.d, rot: station.rot });
    car.tx = a.x; car.tz = a.z; car.trot = a.rot;
    return true;
  };

  /** Attempt to make queue-head job active. Returns true if it runs. */
  const activate = (s: Store, car: Car, job: Job): boolean => {
    const task = taskById(job.taskId);
    if (workerJob(s, job.workerId) != null) return false;
    if (task.station) {
      const st = s.stations.find((x) => x.id === job.stationId);
      if (!st) return false;
      if (STATION_DEFS[st.def].bay) {
        if (car.dockedStation === st.id) { /* already there */ }
        else if (!tryDock(s, car, st)) return false;
      }
    }
    setWorkerJob(s, job.workerId, job.id);
    return true;
  };

  const removeCar = (s: Store, carId: number) => {
    const car = s.cars.find((c) => c.id === carId);
    if (!car) return;
    // free workers & stations tied to this car
    for (const j of s.jobs.filter((j) => j.carId === carId)) {
      if (workerJob(s, j.workerId) === j.id) setWorkerJob(s, j.workerId, null);
    }
    for (const st of s.stations) if (st.occupant === carId) st.occupant = null;
    s.jobs = s.jobs.filter((j) => j.carId !== carId);
    s.cars = s.cars.filter((c) => c.id !== carId);
    if (s.selCar === carId) s.selCar = null;
  };

  const gainSkill = (s: Store, workerId: number, task: ReturnType<typeof taskById>, hours: number) => {
    const g = hours * 0.4;
    if (workerId === 0) {
      const y = s.you;
      if (task.domain === "mech") y.mech = clamp(y.mech + g, 0, 96);
      else if (task.domain === "body") y.body = clamp(y.body + g, 0, 96);
      else if (task.domain === "paint") y.paint = clamp(y.paint + g, 0, 96);
      else { y.mech = clamp(y.mech + g * 0.4, 0, 96); y.body = clamp(y.body + g * 0.4, 0, 96); }
      y.xp += hours * 5;
    } else {
      const w = s.staff.find((x) => x.id === workerId);
      if (!w) return;
      w.xp += hours * 5;
      if (task.domain === "mech") w.mech = clamp(w.mech + g, 0, 96);
      else if (task.domain === "body") w.body = clamp(w.body + g, 0, 96);
      else if (task.domain === "paint") w.paint = clamp(w.paint + g, 0, 96);
    }
  };

  const completeJob = (s: Store, job: Job) => {
    const car = s.cars.find((c) => c.id === job.carId);
    const task = taskById(job.taskId);
    if (!car) { removeCar(s, job.carId); return; }
    const st = job.stationId != null ? s.stations.find((x) => x.id === job.stationId) : undefined;
    const skill = skillFor(task.domain, workerSkills(s, job.workerId));
    const q = computeQuality(skill, st ? st.tier : null, workerTrait(s, job.workerId));

    const note = task.apply(car, q);
    if (task.once && !car.done.includes(task.id)) car.done.push(task.id);
    const craftGroups = ["quick", "body", "paint", "engine", "mech", "reassembly", "cert"];
    if (craftGroups.includes(task.group)) car.craft.push(q);
    // the right repair clears discovered faults — buyers stop pricing in the risk
    const fixed = car.hidden.filter((h) => HIDDEN_FIX[h] === task.id);
    if (fixed.length) {
      car.hidden = car.hidden.filter((h) => HIDDEN_FIX[h] !== task.id);
      car.history.push(`Fault resolved: ${fixed.join(", ")}`);
    }
    car.history.push(`${task.name} — quality ${q} (${workerName(s, job.workerId)})`);
    gainSkill(s, job.workerId, task, task.hours);
    s.stats.jobsDone++;
    if (task.id === "dynoRun") s.rep += 3;

    // salvage special case
    if (task.id === "strip") {
      const v = stripValue(car);
      s.cash += v;
      s.ledger.push({ day: s.day, label: `Parts & scrap — ${car.plate}`, amt: v });
      pushToast("ok", `${car.plate} stripped: +${fmt(v)}`);
      removeCar(s, car.id);
    } else {
      pushToast("ok", `${task.name} done on ${car.plate} — quality ${q}. ${note}`);
      if (task.id === "diagnose" && car.hidden.length) pushToast("warn", `${car.plate} hidden faults: ${car.hidden.join(", ")}`);
    }

    // release worker, advance queue
    setWorkerJob(s, job.workerId, null);
    s.jobs = s.jobs.filter((j) => j.id !== job.id);
    car.queue = car.queue.filter((id) => id !== job.id);
    const next = car.queue.length ? s.jobs.find((j) => j.id === car.queue[0]) : undefined;
    const nextNeedsThisBay = next && taskById(next.taskId).station && next.stationId === job.stationId && job.stationId != null;
    if (next && nextNeedsThisBay) {
      activate(s, car, next);
    } else {
      sendCarHome(s, car);
      if (next) activate(s, car, next);
    }
  };

  /* ---------- store ---------- */
  return {
    ...initState(),

    newGame: () => {
      const base = initState();
      base.started = true;
      base.stations = bootStations(1);
      base.spots = GARAGES[1].spots.map((p) => [p[0], p[1]] as [number, number]);
      base.candidates = rollCandidates(1, 5, base.nextId);
      base.nextId += 10;
      base.listings = rollListings(1, 5);
      localStorage.removeItem(SAVE_KEY);
      set({ ...base, toasts: [{ id: toastId++, kind: "info", text: "Day 1. One bench, 3.500 DM, and a market full of tired Fuchs 110s." }] });
    },

    continueGame: () => {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      try {
        const data = JSON.parse(raw);
        set({ ...initState(), ...data, started: true, speed: 1, youJob: null, cars: (data.cars as Car[]).map((c) => {
          const model = ((c.model as string) === "falcon" ? "meridian" : c.model) ?? "fuchs";
          return { ...c, model, body: c.body ?? (model === "meridian" ? "sedan" : "hatch") };
        }), spots: ((data.spots?.length ? data.spots : GARAGES[data.garageLevel].spots) as [number, number][]).map((p) => [p[0], p[1]] as [number, number]), toasts: [{ id: toastId++, kind: "info", text: `Welcome back — day ${data.day}, ${fmt(data.cash)} in the till.` }], placing: null, movingStation: null, layoutMode: false, movingSpot: null, modal: null, selCar: null, selStation: null });
        return true;
      } catch {
        return false;
      }
    },

    start: () => set({ started: true }),
    setSpeed: (speed) => set({ speed }),

    toast: (kind, text) => pushToast(kind, text),
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    selectCar: (id) => set({ selCar: id, selStation: null }),
    selectStation: (id) => set({ selStation: id, selCar: id != null ? null : get().selCar }),
    openModal: (m) => set({ modal: m, placing: null }),

    /* ---------- placement ---------- */
    startPlacing: (def) => {
      const s = get();
      const d = STATION_DEFS[def];
      if (s.garageLevel < d.minLevel) { pushToast("bad", `${d.name} needs garage level ${d.minLevel}.`); return; }
      if (s.cash < d.cost) { pushToast("bad", `Need ${fmt(d.cost)} for ${d.name}.`); return; }
      set({ placing: def, placingRot: 0, modal: null, selCar: null, selStation: null, movingStation: null, layoutMode: false, movingSpot: null });
      // drop the ghost straight onto a valid tile so the player can just click
      const t = findFreeTile(get(), def);
      if (t) set({ placeX: t.x, placeZ: t.z, placeOk: true });
    },
    startMoveStation: (id) => {
      const s = get();
      const st = s.stations.find((x) => x.id === id);
      if (!st) return;
      const d = STATION_DEFS[st.def];
      if (st.occupant != null) { pushToast("bad", "A car is docked here — finish its jobs first."); return; }
      if (s.jobs.some((j) => j.stationId === id)) { pushToast("bad", "Jobs are queued for this station — cancel or finish them first."); return; }
      set({
        placing: st.def, movingStation: id, placingRot: st.rot, placeX: st.x, placeZ: st.z, placeOk: true,
        layoutMode: false, movingSpot: null, modal: null, selCar: null, selStation: null,
      });
      pushToast("info", `${d.name} lifted — click to set it down, R rotates, Esc cancels.`);
    },
    cancelPlacing: () => set({ placing: null, movingStation: null }),
    rotatePlacing: () => set((s) => ({ placingRot: ((s.placingRot + 1) % 4) as 0 | 1 | 2 | 3 })),
    setPlaceCursor: (x, z) => {
      const s = get();
      if (!s.placing) return;
      const d = STATION_DEFS[s.placing];
      const g = GARAGES[s.garageLevel];
      const odd = s.placingRot % 2 === 1;
      const w = odd ? d.d : d.w, h = odd ? d.w : d.d;
      // half-tile grid — lets wide equipment fit between bays
      const px = clamp(Math.round((x - w / 2) * 2) / 2, 0, g.w - w);
      const pz = clamp(Math.round((z - h / 2) * 2) / 2, 0, g.h - h);
      const ok = canPlaceHere(s, s.placing, px, pz, s.placingRot, {
        spots: s.spots, excludeId: s.movingStation ?? undefined, cars: s.cars,
      });
      set({ placeX: px, placeZ: pz, placeOk: ok });
    },
    confirmPlace: () => {
      const s = get();
      if (!s.placing) return;
      const d = STATION_DEFS[s.placing];
      if (!s.placeOk) { pushToast("bad", "Can't build there — blocked or out of bounds."); return; }
      // relocating an existing station — no money changes hands
      if (s.movingStation != null) {
        const mid = s.movingStation;
        set({
          stations: s.stations.map((x) => (x.id === mid ? { ...x, x: s.placeX, z: s.placeZ, rot: s.placingRot } : x)),
          placing: null, movingStation: null, selStation: mid,
        });
        pushToast("ok", `${d.name} repositioned.`);
        return;
      }
      if (s.cash < d.cost) { pushToast("bad", `Need ${fmt(d.cost)}.`); return; }
      const st: PlacedStation = { id: s.nextId, def: s.placing, tier: 1, x: s.placeX, z: s.placeZ, rot: s.placingRot, occupant: null, invested: d.cost };
      s.ledger.push({ day: s.day, label: `Bought ${d.name}`, amt: -d.cost });
      set({
        stations: [...s.stations, st], cash: s.cash - d.cost, nextId: s.nextId + 1,
        placing: null, selStation: st.id,
      });
      pushToast("ok", `${d.name} installed. Click it to upgrade.`);
    },

    /* ---------- bay layout ---------- */
    toggleLayout: () => {
      const s = get();
      if (s.layoutMode) { set({ layoutMode: false, movingSpot: null }); return; }
      set({ layoutMode: true, movingSpot: null, placing: null, movingStation: null, modal: null, selCar: null, selStation: null });
      pushToast("info", "Bay layout: click a marked bay, then click the floor to remark it.");
    },
    selectSpot: (i) => {
      const s = get();
      if (i == null) { set({ movingSpot: null }); return; }
      // -1 = mark a brand-new bay
      if (i === -1) {
        if (!s.layoutMode) return;
        const g = GARAGES[s.garageLevel];
        if (s.spots.length >= g.bayCap) { pushToast("bad", `${g.name} has room for ${g.bayCap} bays at most.`); return; }
        const cx = Math.round(g.w / 2), cz = Math.round(g.h / 2);
        set({ movingSpot: -1, spotX: cx, spotZ: cz, spotOk: canSpotHere(s, cx, cz, -1) });
        return;
      }
      if (!s.layoutMode) { set({ movingSpot: null }); return; }
      const p = s.spots[i];
      if (!p) return;
      set({ movingSpot: i, spotX: p[0], spotZ: p[1], spotOk: true });
    },
    setSpotCursor: (x, z) => {
      const s = get();
      if (!s.layoutMode || s.movingSpot == null) return;
      const g = GARAGES[s.garageLevel];
      const px = clamp(Math.round(x * 2) / 2, CAR_W / 2 + 0.35, g.w - CAR_W / 2 - 0.35);
      const pz = clamp(Math.round(z * 2) / 2, CAR_L / 2 + 0.35, g.h - CAR_L / 2 - 0.35);
      set({ spotX: px, spotZ: pz, spotOk: canSpotHere(s, px, pz, s.movingSpot) });
    },
    confirmSpot: () => {
      const s = get();
      if (!s.layoutMode || s.movingSpot == null) return;
      if (!s.spotOk) { pushToast("bad", "Can't park there — blocked."); return; }
      const idx = s.movingSpot;
      if (idx === -1) {
        const g = GARAGES[s.garageLevel];
        if (s.spots.length >= g.bayCap) { pushToast("bad", `${g.name} has room for ${g.bayCap} bays at most.`); return; }
        set({ spots: [...s.spots, [s.spotX, s.spotZ] as [number, number]], movingSpot: null });
        pushToast("ok", `New bay ${s.spots.length + 1} marked.`);
        return;
      }
      const spots = s.spots.map((p, i) => (i === idx ? ([s.spotX, s.spotZ] as [number, number]) : p));
      // a car resting in this bay drives over to the fresh marking
      const cars = s.cars.map((c) => (c.spot === idx && c.dockedStation == null ? { ...c, tx: s.spotX, tz: s.spotZ } : c));
      set({ spots, cars, movingSpot: null });
      pushToast("ok", `Bay ${idx + 1} remarked — cars will use the new line.`);
    },
    deleteSpot: () => {
      const s = get();
      if (s.movingSpot == null || s.movingSpot < 0) return;
      const idx = s.movingSpot;
      if (s.cars.some((c) => c.spot === idx)) { pushToast("bad", "A car is parked in this bay — sell or move it first."); return; }
      const spots = s.spots.filter((_, i) => i !== idx);
      // keep car → bay references consistent after the index shift
      const cars = s.cars.map((c) => (c.spot > idx ? { ...c, spot: c.spot - 1 } : c));
      set({ spots, cars, movingSpot: null });
      pushToast("info", `Bay ${idx + 1} deleted — the floor space is free now.`);
    },

    upgradeStation: (id) => {
      const s = get();
      const st = s.stations.find((x) => x.id === id);
      if (!st || st.tier >= 3) return;
      const cost = STATION_DEFS[st.def].upCost[st.tier]; // upCost[1] = tier1->2
      if (s.cash < cost) { pushToast("bad", `Upgrade costs ${fmt(cost)}.`); return; }
      s.ledger.push({ day: s.day, label: `Upgraded ${STATION_DEFS[st.def].name}`, amt: -cost });
      set({
        stations: s.stations.map((x) => (x.id === id ? { ...x, tier: x.tier + 1, invested: x.invested + cost } : x)),
        cash: s.cash - cost,
      });
      pushToast("ok", `${STATION_DEFS[st.def].name} → tier ${st.tier + 1}: ${STATION_DEFS[st.def].tiers[st.tier]}`);
    },
    sellStation: (id) => {
      const s = get();
      const st = s.stations.find((x) => x.id === id);
      if (!st) return;
      if (st.occupant != null) { pushToast("bad", "A car is docked here — finish its jobs first."); return; }
      if (s.jobs.some((j) => j.stationId === id)) { pushToast("bad", "Jobs are queued for this station."); return; }
      const refund = Math.round(st.invested * 0.6);
      s.ledger.push({ day: s.day, label: `Sold ${STATION_DEFS[st.def].name}`, amt: refund });
      set({ stations: s.stations.filter((x) => x.id !== id), cash: s.cash + refund, selStation: null });
      pushToast("info", `Sold for ${fmt(refund)}.`);
    },

    /* ---------- market ---------- */
    buyCar: (listingId) => {
      const s = get();
      const l = s.listings.find((x) => x.id === listingId);
      if (!l) return;
      if (s.cash < l.price) { pushToast("bad", `Not enough cash — need ${fmt(l.price)}.`); return; }
      const g = GARAGES[s.garageLevel];
      const taken = new Set(s.cars.map((c) => c.spot));
      const free = s.spots.map((_, i) => i).filter((i) => !taken.has(i));
      if (!free.length) { pushToast("bad", "No parking space left. Sell a car or upgrade the garage."); return; }
      const spot = free[0];
      const car = makeCar(s.nextId, l, spot, spotPos(s, spot), g.w, g.h);
      s.ledger.push({ day: s.day, label: `Bought ${l.year} ${car.plate}`, amt: -l.price });
      set({
        cars: [...s.cars, car], cash: s.cash - l.price, nextId: s.nextId + 1,
        listings: s.listings.filter((x) => x.id !== listingId),
        stats: { ...s.stats, bought: s.stats.bought + 1 },
        modal: null, selCar: car.id,
      });
      pushToast("ok", `${l.year} Fuchs ${l.trim} delivered to bay ${spot + 1}.`);
    },

    /* ---------- jobs ---------- */
    startTask: (carId, taskId, workerId) => {
      const s = get();
      const car = s.cars.find((c) => c.id === carId);
      const task = TASKS.find((t) => t.id === taskId);
      if (!car || !task) return;
      // fall back to "you" if the chosen mechanic no longer exists
      if (workerId !== 0 && !s.staff.some((w) => w.id === workerId)) workerId = 0;
      if (task.once && (car.done.includes(taskId) || car.queue.some((jid) => s.jobs.find((j) => j.id === jid)?.taskId === taskId))) {
        pushToast("warn", "Already done or queued."); return;
      }
      if (s.cash < task.parts) { pushToast("bad", `Parts cost ${fmt(task.parts)}.`); return; }
      let stationId: number | null = null;
      if (task.station) {
        const cands = s.stations
          .filter((st) => st.def === task.station && st.tier >= (task.tier ?? 1))
          .sort((a, b) => b.tier - a.tier);
        if (!cands.length) {
          pushToast("bad", `Needs ${STATION_DEFS[task.station].name}${task.tier && task.tier > 1 ? ` tier ${task.tier}+` : ""}.`);
          return;
        }
        const bay = STATION_DEFS[task.station].bay;
        const free = bay ? cands.find((st) => st.occupant == null || st.occupant === carId) : cands[0];
        if (!free) { pushToast("warn", `${STATION_DEFS[task.station].name} is occupied — job queued anyway.`); }
        stationId = (free ?? cands[0]).id;
      }
      const job: Job = { id: s.nextId, carId, taskId, workerId, progress: 0, stationId };
      car.queue.push(job.id);
      s.ledger.push({ day: s.day, label: `Parts: ${task.name} (${car.plate})`, amt: -task.parts });
      const next: Partial<Store> = { cash: s.cash - task.parts, nextId: s.nextId + 1, jobs: [...s.jobs, job] };
      set(next);
      if (car.queue[0] === job.id) activate(get(), car, job);
      const wName = workerName(get(), workerId);
      if (workerJob(get(), workerId) === job.id) pushToast("info", `${wName} started “${task.name}” on ${car.plate}.`);
      else pushToast("info", `Queued “${task.name}” for ${wName}.`);
    },

    cancelQueued: (carId, jobId) => {
      const s = get();
      const car = s.cars.find((c) => c.id === carId);
      const job = s.jobs.find((j) => j.id === jobId);
      if (!car || !job || !car.queue.includes(jobId)) return;
      if (workerJob(s, job.workerId) === job.id) { pushToast("warn", "Job already in progress."); return; }
      const task = taskById(job.taskId);
      car.queue = car.queue.filter((id) => id !== jobId);
      s.jobs = s.jobs.filter((j) => j.id !== jobId);
      // nothing left to do — send it back to its bay instead of leaving it stranded
      if (!car.queue.length) sendCarHome(s, car);
      s.ledger.push({ day: s.day, label: `Parts returned: ${task.name}`, amt: task.parts });
      set({ cash: s.cash + task.parts, cars: [...s.cars] });
      pushToast("info", `Cancelled “${task.name}” — parts refunded.`);
    },

    /* ---------- selling ---------- */
    toggleList: (carId) => {
      const s = get();
      const car = s.cars.find((c) => c.id === carId);
      if (!car) return;
      car.flags.listed = !car.flags.listed;
      if (car.flags.listed) {
        car.offerTimer = 40;
        car.offers = [];
        pushToast("info", `${car.plate} listed. Buyers will call.`);
      } else car.offers = [];
      set({ cars: [...s.cars] });
    },

    acceptOffer: (carId, offerId) => {
      const s = get();
      const car = s.cars.find((c) => c.id === carId);
      const offer = car?.offers.find((o) => o.id === offerId);
      if (!car || !offer) return;
      if (car.queue.length) { pushToast("bad", "Finish or cancel its jobs before selling."); return; }
      s.cash += offer.amount;
      const profit = offer.amount - car.pricePaid - car.invested;
      s.stats.sold++;
      s.stats.profit += profit;
      const repDelta = offer.kind === "collector" ? 5 : offer.kind === "enthusiast" ? 3 : offer.kind === "private" ? 1 : offer.kind === "dealer" ? 0 : -1;
      s.rep = Math.max(0, s.rep + repDelta);
      s.ledger.push({ day: s.day, label: `Sold ${car.plate} to ${offer.buyer}`, amt: offer.amount });
      pushToast("ok", `Sold ${car.plate} to ${offer.buyer} for ${fmt(offer.amount)} (${profit >= 0 ? "+" : ""}${fmt(profit)}).`);
      removeCar(s, car.id);
      set({ cash: s.cash, rep: s.rep, stats: { ...s.stats }, cars: [...s.cars] });
    },

    quickSell: (carId) => {
      const s = get();
      const car = s.cars.find((c) => c.id === carId);
      if (!car) return;
      if (car.queue.length) { pushToast("bad", "Finish or cancel its jobs before selling."); return; }
      // instant dealer sale: what the market pays for this state, minus the walk-in haircut
      const amt = Math.round((valueOf(car) * sellFraction(car).mult * 0.85) / 10) * 10;
      s.cash += amt;
      const profit = amt - car.pricePaid - car.invested;
      s.stats.sold++;
      s.stats.profit += profit;
      s.ledger.push({ day: s.day, label: `Quick-sold ${car.plate} (dealer)`, amt });
      pushToast("info", `Dealer took ${car.plate} for ${fmt(amt)}.`);
      removeCar(s, car.id);
      set({ cash: s.cash, stats: { ...s.stats }, cars: [...s.cars] });
    },

    /* ---------- staff & garage ---------- */
    hire: (id) => {
      const s = get();
      const c = s.candidates.find((x) => x.id === id);
      if (!c) return;
      if (s.staff.length >= 6) { pushToast("bad", "Crew is full (6)."); return; }
      const g = GARAGES[s.garageLevel];
      const idx = s.staff.length;
      const w: Staff = { ...c, job: null, hx: 1.2 + (idx % 3) * 1.0, hz: g.h - 1.3 - Math.floor(idx / 3) * 0.9 };
      set({ staff: [...s.staff, w], candidates: s.candidates.filter((x) => x.id !== id) });
      pushToast("ok", `${w.name} hired — ${fmt(w.wage)}/day.`);
    },
    fire: (id) => {
      const s = get();
      const w = s.staff.find((x) => x.id === id);
      if (!w) return;
      if (w.job != null) { pushToast("bad", `${w.name} is mid-job.`); return; }
      set({ staff: s.staff.filter((x) => x.id !== id), jobs: s.jobs });
      pushToast("info", `${w.name} let go.`);
    },
    upgradeGarage: () => {
      const s = get();
      const next = s.garageLevel + 1;
      if (next > 4) return;
      const g = GARAGES[next];
      if (s.rep < g.reqRep) { pushToast("bad", `Needs ${g.reqRep} reputation (you have ${s.rep}).`); return; }
      if (s.cash < g.upgradeCost) { pushToast("bad", `Move costs ${fmt(g.upgradeCost)}.`); return; }
      s.ledger.push({ day: s.day, label: `Moved to ${g.name}`, amt: -g.upgradeCost });
      // new premises ship with the stock bay layout; retarget cars onto it
      const spots = g.spots.map((p) => [p[0], p[1]] as [number, number]);
      const cars = s.cars.map((c) => {
        const [x, z] = spots[c.spot] ?? [g.w / 2, g.h / 2];
        return { ...c, tx: x, tz: z };
      });
      const staff = s.staff.map((w, i) => ({ ...w, hz: g.h - 1.3 - Math.floor(i / 3) * 0.9 }));
      set({ garageLevel: next, cash: s.cash - g.upgradeCost, cars, staff, spots, layoutMode: false, movingSpot: null });
      pushToast("ok", `Moved into ${g.name} — ${g.spots.length} bays, rent ${fmt(g.rent)}/day.`);
    },

    /* ---------- tick ---------- */
    tick: (realDt) => {
      const s = get();
      if (!s.started || s.speed === 0) return;
      try {
        runTick(s, realDt);
      } catch (err) {
        // never let a bad frame permanently freeze the sim
        // eslint-disable-next-line no-console
        console.error("[rustline] tick error:", err);
        set({ speed: 0 });
        pushToast("bad", "Simulation hiccup — paused. Press Space to resume.");
      }
    },
  };

  function runTick(s: Store, realDt: number) {
    const mins = realDt * MIN_PER_SEC * s.speed;
    const dtH = mins / 60;
    const now = s.day * 1440 + s.minutes;

    /* --- self-heal: never let a stale job/worker assignment wedge the sim --- */
    for (const job of [...s.jobs]) {
      const car = s.cars.find((c) => c.id === job.carId);
      if (!car) { removeCar(s, job.carId); continue; }
      // worker vanished (fired) → drop job
      if (job.workerId !== 0 && !s.staff.some((w) => w.id === job.workerId)) {
        s.jobs = s.jobs.filter((j) => j.id !== job.id);
        car.queue = car.queue.filter((id) => id !== job.id);
        continue;
      }
      // required station sold/missing → drop job, free worker
      if (job.stationId != null && !s.stations.some((x) => x.id === job.stationId)) {
        if (workerJob(s, job.workerId) === job.id) setWorkerJob(s, job.workerId, null);
        s.jobs = s.jobs.filter((j) => j.id !== job.id);
        car.queue = car.queue.filter((id) => id !== job.id);
        continue;
      }
    }
    // worker assignments must always reference a live job
    if (s.youJob != null && !s.jobs.some((j) => j.id === s.youJob)) s.youJob = null;
    for (const w of s.staff) if (w.job != null && !s.jobs.some((j) => j.id === w.job)) w.job = null;

      // move cars toward targets (car driving speed ~ tiles per game hour).
      // A car that can't drive — engine out, seized, dead, or on dollies — is
      // pushed/rolled by hand at walking pace instead of teleporting under power.
      for (const car of s.cars) {
        const dx = car.tx - car.x, dz = car.tz - car.z;
        const dist = Math.hypot(dx, dz);
        const canDrive = car.flags.engineIn && car.flags.runs && !car.flags.wheelsOff;
        const speed = canDrive ? 26 : 6;
        const step = Math.min(dist, speed * dtH);
        if (dist > 0.01) {
          car.x += (dx / dist) * step;
          car.z += (dz / dist) * step;
          car.rot = Math.atan2(dx, dz);
        } else {
          let dr = car.trot - car.rot;
          while (dr > Math.PI) dr -= Math.PI * 2;
          while (dr < -Math.PI) dr += Math.PI * 2;
          car.rot += dr * Math.min(1, 8 * dtH);
        }
      }

      const washer = s.stations.find((st) => st.def === "washer");

      // try activating queue heads
      for (const car of s.cars) {
        const head = car.queue.length ? s.jobs.find((j) => j.id === car.queue[0]) : undefined;
        if (head) {
          const busy = workerJob(s, head.workerId) != null && workerJob(s, head.workerId) !== head.id;
          if (!busy) activate(s, car, head);
        }
      }

      // progress active jobs
      for (const job of [...s.jobs]) {
        if (workerJob(s, job.workerId) !== job.id) continue;
        const car = s.cars.find((c) => c.id === job.carId);
        const task = taskById(job.taskId);
        if (!car) { removeCar(s, job.carId); continue; }
        // docked-bay travel gate (lenient: re-dock if needed, generous radius)
        if (job.stationId != null) {
          const st = s.stations.find((x) => x.id === job.stationId);
          if (st && STATION_DEFS[st.def].bay) {
            if (car.dockedStation !== st.id) tryDock(s, car, st);
            const arrived = Math.hypot(car.tx - car.x, car.tz - car.z) < 0.6;
            if (!arrived) continue;
          }
        }
        const skill = skillFor(task.domain, workerSkills(s, job.workerId));
        job.progress += dtH * workSpeed(skill, workerTrait(s, job.workerId), !!washer, washer?.tier ?? 0, task);
        if (job.progress >= task.hours) completeJob(s, job);
      }

      // offers on listed cars
      for (const car of s.cars) {
        if (!car.flags.listed) continue;
        car.offers = car.offers.filter((o) => o.expiresAt > now + mins);
        car.offerTimer -= mins;
        if (car.offerTimer <= 0) {
          car.offerTimer = ri(Math.random, 110, 300) - Math.min(90, s.rep);
          if (car.offers.length < 3 && Math.random() < 0.9) {
            const v = valueOf(car);
            // buyer appetite mirrors the car's state; only real craft earns a premium
            const sf = sellFraction(car);
            const kind: Car["offers"][number]["kind"] = sf.kind;
            const mult = clamp(sf.mult * (1 + Math.random() * 0.14 - 0.05), 0.12, 1.35);
            const buyers: Record<string, string[]> = {
              collector: ["Museum curator", "Collector H. Baumann", "Classic club"],
              enthusiast: ["Fuchs club member", "Young enthusiast", "Rally fan"],
              private: ["Neighbour", "First-car buyer", ["Family from " + ["Bonn", "Köln", "Münster"][ri(Math.random, 0, 2)]][0]],
              dealer: ["Used lot K&S", "Export dealer", "Cash buyer"],
              scrap: ["Scrapyard", "Parts picker"],
            };
            const pool = buyers[kind];
            const amount = Math.round((v * mult * (1 + s.rep * 0.0015)) / 10) * 10;
            car.offers.push({ id: s.nextId++, buyer: pool[ri(Math.random, 0, pool.length - 1)], kind, amount, expiresAt: now + mins + 2880 });
            pushToast("info", `Offer on ${car.plate}: ${fmt(amount)} (${car.offers[car.offers.length - 1].buyer}).`);
          }
        }
      }

      // advance clock
      let minutes = s.minutes + mins;
      let day = s.day;
      let cash = s.cash;
      if (minutes >= DAY_END) {
        day += 1;
        minutes = DAY_START;
        const g = GARAGES[s.garageLevel];
        let out = g.rent;
        s.ledger.push({ day, label: "Rent", amt: -g.rent });
        for (const w of s.staff) {
          out += w.wage;
          s.ledger.push({ day, label: `Wage — ${w.name}`, amt: -w.wage });
        }
        cash -= out;
        const nc = rollCandidates(day, s.rep, s.nextId);
        s.nextId += 10;
        set({ candidates: nc, listings: rollListings(day, s.rep) });
        pushToast(cash < 0 ? "bad" : "info", `Day ${day} opens. Overnight costs: ${fmt(out)}. ${cash < 0 ? "You're in the red!" : ""}`);
        // autosave
        try {
          const snap = snapshot(get());
          localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
        } catch { /* ignore */ }
      }
    set({ minutes, day, cash, cars: [...s.cars], jobs: [...s.jobs], stations: [...s.stations], toasts: [...s.toasts] });
  }
});

function snapshot(s: Store) {
  return {
    cash: s.cash, rep: s.rep, day: s.day, minutes: s.minutes, garageLevel: s.garageLevel,
    cars: s.cars, stations: s.stations, staff: s.staff, candidates: s.candidates,
    listings: s.listings, jobs: s.jobs, ledger: s.ledger.slice(-60), you: s.you,
    stats: s.stats, nextId: s.nextId, spots: s.spots, hasSave: true,
  };
}

/* ---------- placement validation (pure) ---------- */
export function canPlaceHere(
  s: Pick<GameState, "stations" | "garageLevel" | "cars">,
  def: StationDefId, x: number, z: number, rot: number,
  opts: { spots?: [number, number][]; excludeId?: number; cars?: Car[] } = {},
): boolean {
  const d = STATION_DEFS[def];
  const g = GARAGES[s.garageLevel];
  const r = stationRect({ w: d.w, d: d.d, x, z, rot });
  if (r.x < -0.01 || r.z < -0.01 || r.x + r.w > g.w + 0.01 || r.z + r.d > g.h + 0.01) return false;
  // door zone
  if (r.z + r.d > g.h - 1.8 && r.x < g.w / 2 + DOOR_W / 2 && r.x + r.w > g.w / 2 - DOOR_W / 2) return false;
  for (const st of s.stations) {
    if (opts.excludeId != null && st.id === opts.excludeId) continue;
    const d2 = STATION_DEFS[st.def];
    if (rectsHit(r, stationRect({ w: d2.w, d: d2.d, x: st.x, z: st.z, rot: st.rot }), 0.08)) return false;
  }
  for (const spot of opts.spots ?? g.spots) {
    if (rectsHit(r, { x: spot[0] - CAR_W / 2, z: spot[1] - CAR_L / 2, w: CAR_W, d: CAR_L }, 0.1)) return false;
  }
  // never drop equipment on a car
  if (opts.cars) {
    for (const c of opts.cars) {
      const cx = clamp(c.x, r.x, r.x + r.w);
      const cz = clamp(c.z, r.z, r.z + r.d);
      if (Math.hypot(c.x - cx, c.z - cz) < 1.9) return false;
    }
  }
  return true;
}

/** Find the free tile closest to the garage center where this station fits. */
function findFreeTile(s: Store, def: StationDefId, excludeId?: number): { x: number; z: number } | null {
  const d = STATION_DEFS[def];
  const g = GARAGES[s.garageLevel];
  let best: { x: number; z: number; dist: number } | null = null;
  for (let px = 0; px <= g.w - d.w; px += 0.5) {
    for (let pz = 0; pz <= g.h - d.d; pz += 0.5) {
      if (!canPlaceHere(s, def, px, pz, 0, { excludeId, spots: s.spots, cars: s.cars })) continue;
      const dist = Math.hypot(px + d.w / 2 - g.w / 2, pz + d.d / 2 - g.h / 2);
      if (!best || dist < best.dist) best = { x: px, z: pz, dist };
    }
  }
  return best;
}

/** Can a parking bay be remarked with its center at (x, z)? */
export function canSpotHere(
  s: Pick<GameState, "stations" | "garageLevel" | "spots">,
  x: number, z: number, excludeIdx: number,
): boolean {
  const g = GARAGES[s.garageLevel];
  const r = { x: x - CAR_W / 2, z: z - CAR_L / 2, w: CAR_W, d: CAR_L };
  if (r.x < 0.2 || r.z < 0.2 || r.x + r.w > g.w - 0.2 || r.z + r.d > g.h - 0.2) return false;
  // keep the roller door clear
  if (r.z + r.d > g.h - 1.6 && r.x < g.w / 2 + DOOR_W / 2 + 0.4 && r.x + r.w > g.w / 2 - DOOR_W / 2 - 0.4) return false;
  for (const st of s.stations) {
    const d2 = STATION_DEFS[st.def];
    if (rectsHit(r, stationRect({ w: d2.w, d: d2.d, x: st.x, z: st.z, rot: st.rot }), 0.15)) return false;
  }
  for (let i = 0; i < s.spots.length; i++) {
    if (i === excludeIdx) continue;
    const sp = s.spots[i];
    if (rectsHit(r, { x: sp[0] - CAR_W / 2, z: sp[1] - CAR_L / 2, w: CAR_W, d: CAR_L }, 0.35)) return false;
  }
  return true;
}
