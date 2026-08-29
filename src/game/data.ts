import type {
  BodyId, Car, CarFlags, Listing, ListingKind, ModelId, Staff, StationDefId, SystemId, TrimId,
} from "./types";

/* ---------- RNG ---------- */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rnd = (r: () => number, a: number, b: number) => a + r() * (b - a);
export const ri = (r: () => number, a: number, b: number) => Math.round(rnd(r, a, b));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const fmt = (n: number) => `${Math.round(n).toLocaleString("de-DE")} DM`;

/* ---------- The cars ---------- */
export interface ModelSpec {
  id: ModelId; brand: string; name: string; years: string;
  trims: TrimId[]; bodies: BodyId[]; colors: { hex: string; name: string }[];
}
export const BODY_DEFS: Record<BodyId, { label: string; short: string; mult: number }> = {
  hatch:  { label: "3-door hatch",   short: "HATCH",  mult: 1.0 },
  estate: { label: "Estate",         short: "ESTATE", mult: 1.06 },
  sedan:  { label: "4-door sedan",   short: "SEDAN",  mult: 1.0 },
  wagon:  { label: "Wagon",          short: "WAGON",  mult: 1.05 },
  ute:    { label: "Ute",            short: "UTE",    mult: 1.12 },
  coupe:  { label: "Fastback coupe", short: "COUPE",  mult: 1.0 },
  spider: { label: "Spider (open)",  short: "SPIDER", mult: 1.16 },
};
export const bodyOf = (c: { model: ModelId; body?: BodyId }): BodyId =>
  c.body ?? (c.model === "meridian" ? "sedan" : c.model === "corsaro" ? "coupe" : "hatch");
export interface TrimSpec {
  id: TrimId; model: ModelId; name: string; engine: string; hp: number; base: number; newPrice: number;
}
export const MODELS: Record<ModelId, ModelSpec> = {
  fuchs: {
    id: "fuchs", brand: "Fuchs", name: "Fuchs 110", years: "1981–1989",
    trims: ["S", "GL", "GTi"], bodies: ["hatch", "estate"],
    colors: [
      { hex: "#d8dadc", name: "Alpine White" }, { hex: "#a62f24", name: "Mars Red" },
      { hex: "#2f5d8a", name: "Kolibri Blue" }, { hex: "#b9bec2", name: "Atlas Silver" },
      { hex: "#2e5339", name: "Forest Green" }, { hex: "#23252a", name: "Night Black" },
      { hex: "#c25e2e", name: "Inca Orange" }, { hex: "#7a3b52", name: "Damson Violet" },
    ],
  },
  meridian: {
    id: "meridian", brand: "Meridian", name: "Meridian 390", years: "1983–1990",
    trims: ["LX", "Executive", "Regent"], bodies: ["sedan", "wagon", "ute"],
    colors: [
      { hex: "#e8eae7", name: "Arctic White" }, { hex: "#2e5d8f", name: "Reef Blue" },
      { hex: "#b9cfc2", name: "Cool Mint" }, { hex: "#cbb98f", name: "Champagne" },
      { hex: "#6e1f2a", name: "Bordeaux Red" }, { hex: "#4a4e54", name: "Gunmetal Grey" },
      { hex: "#3a7ca5", name: "Sorrento Blue" }, { hex: "#23252a", name: "Night Black" },
    ],
  },
  corsaro: {
    id: "corsaro", brand: "Corsaro", name: "Corsaro Sprint", years: "1980–1988",
    trims: ["1300", "Sprint", "Trofeo"], bodies: ["coupe", "spider"],
    colors: [
      { hex: "#a3271d", name: "Rosso Monza" }, { hex: "#d9b23d", name: "Giallo Fly" },
      { hex: "#4a6fa5", name: "Blu Pervinca" }, { hex: "#e8e6e0", name: "Bianco Avus" },
      { hex: "#2e5339", name: "Verde Pino" }, { hex: "#23252a", name: "Nero Daytona" },
      { hex: "#b9bec2", name: "Grigio Nardo" }, { hex: "#c25e2e", name: "Arancio Vega" },
    ],
  },
};
export const TRIMS: Record<TrimId, TrimSpec> = {
  S:         { id: "S",         model: "fuchs",    name: "Fuchs 110 S",          engine: "1.0 carb", hp: 40,  base: 3200, newPrice: 9400 },
  GL:        { id: "GL",        model: "fuchs",    name: "Fuchs 110 GL",         engine: "1.2 carb", hp: 55,  base: 4200, newPrice: 11900 },
  GTi:       { id: "GTi",       model: "fuchs",    name: "Fuchs 110 GTi",        engine: "1.3 inj.", hp: 72,  base: 6400, newPrice: 15600 },
  LX:        { id: "LX",        model: "meridian", name: "Meridian 390 LX",        engine: "3.9 carb", hp: 118, base: 4600, newPrice: 19800 },
  Executive: { id: "Executive", model: "meridian", name: "Meridian 390 Executive", engine: "3.9 EFI",  hp: 128, base: 5700, newPrice: 24900 },
  Regent:    { id: "Regent",    model: "meridian", name: "Meridian 390 Regent",    engine: "3.9 EFI",  hp: 139, base: 7200, newPrice: 30400 },
  "1300":    { id: "1300",      model: "corsaro",  name: "Corsaro 1300",           engine: "1.3 OHV",  hp: 65,  base: 3800, newPrice: 12800 },
  Sprint:    { id: "Sprint",    model: "corsaro",  name: "Corsaro Sprint",         engine: "1.5 carb", hp: 82,  base: 4900, newPrice: 16900 },
  Trofeo:    { id: "Trofeo",    model: "corsaro",  name: "Corsaro Sprint Trofeo",  engine: "1.6 twin-cam", hp: 105, base: 7600, newPrice: 23500 },
};
/** Flagship trims attract collectors. */
export const isFlagship = (t: TrimId) => t === "GTi" || t === "Regent" || t === "Trofeo";
export const TRIM_SHORT: Record<TrimId, string> = {
  S: "S", GL: "GL", GTi: "GTi", LX: "LX", Executive: "EXE", Regent: "REG",
  "1300": "1300", Sprint: "SPR", Trofeo: "TRF",
};

export const SYSTEMS: { id: SystemId; label: string; weight: number }[] = [
  { id: "engine",     label: "Engine",     weight: 0.20 },
  { id: "structure",  label: "Structure",  weight: 0.16 },
  { id: "body",       label: "Body panels",weight: 0.13 },
  { id: "paint",      label: "Paint",      weight: 0.13 },
  { id: "interior",   label: "Interior",   weight: 0.10 },
  { id: "suspension", label: "Suspension", weight: 0.08 },
  { id: "electrical", label: "Electrical", weight: 0.08 },
  { id: "brakes",     label: "Brakes",     weight: 0.07 },
  { id: "steering",   label: "Steering",   weight: 0.05 },
];



export const OPTION_DEFS: { key: keyof Car["options"]; label: string; add: number }[] = [
  { key: "sunroof",  label: "Sliding sunroof", add: 190 },
  { key: "alloys",   label: "Alloy wheels",    add: 280 },
  { key: "metallic", label: "Metallic paint",  add: 210 },
  { key: "sports",   label: "Sports seats",    add: 240 },
  { key: "radio",    label: "Cassette radio",  add: 110 },
];

/* ---------- Garages ---------- */
export interface GarageSpec {
  name: string; w: number; h: number; rent: number;
  spots: [number, number][]; bayCap: number; upgradeCost: number; reqRep: number;
}
export const GARAGES: GarageSpec[] = [
  { name: "Backyard lock-up", w: 0, h: 0, rent: 0, spots: [], bayCap: 0, upgradeCost: 0, reqRep: 0 },
  {
    name: "Yard lock-up", w: 12, h: 9, rent: 22,
    spots: [[2.7, 3.2], [9.3, 3.2]], bayCap: 4, upgradeCost: 0, reqRep: 0,
  },
  {
    name: "Rented workshop", w: 14, h: 12, rent: 75,
    spots: [[2.7, 2.9], [11.3, 2.9], [2.7, 8.0], [11.3, 8.0]],
    bayCap: 6, upgradeCost: 3800, reqRep: 10,
  },
  {
    name: "Proper workshop", w: 18, h: 12, rent: 190,
    spots: [[2.7, 2.9], [7, 2.9], [11.3, 2.9], [2.7, 8.6], [15.3, 8.6]],
    bayCap: 8, upgradeCost: 14500, reqRep: 30,
  },
  {
    name: "Restoration hall", w: 22, h: 14, rent: 420,
    spots: [[2.7, 2.9], [7.9, 2.9], [18.3, 2.9], [2.7, 9.1], [7.9, 9.1], [18.3, 9.1]],
    bayCap: 10, upgradeCost: 39000, reqRep: 60,
  },
];
export const DOOR_W = 4.4;
export const CAR_W = 3.0;   // tiles
export const CAR_L = 5.0;

/* ---------- Stations ---------- */
export interface StationDef {
  id: StationDefId; name: string; w: number; d: number;
  cost: number; minLevel: number; bay: boolean;
  tiers: [string, string, string]; upCost: [number, number, number]; // [t1 incl, t2, t3]
  desc: string;
}
export const STATION_DEFS: Record<StationDefId, StationDef> = {
  bench:   { id: "bench",   name: "Tool bench",        w: 2, d: 1, cost: 320,   minLevel: 1, bay: false, tiers: ["Basic toolbox", "Roll cabinet", "Pro wall system"], upCost: [320, 480, 1100], desc: "Hand work speed & quality for fitting jobs." },
  lift:    { id: "lift",    name: "Two-post lift",     w: 3, d: 5, cost: 1500,  minLevel: 1, bay: true,  tiers: ["2.5 t lift", "4 t lift", "Quick-lift 4 t"], upCost: [1500, 900, 2000], desc: "Underbody work: brakes, suspension, exhaust." },
  hoist:   { id: "hoist",   name: "Engine hoist & stand", w: 2, d: 2, cost: 850, minLevel: 1, bay: false, tiers: ["Chain hoist", "Hoist + assembly stand", "Engine crane + stand"], upCost: [850, 700, 1500], desc: "Pull engines; tier 2 enables full rebuilds." },
  weld:    { id: "weld",    name: "Welding bay",       w: 2, d: 2, cost: 1250,  minLevel: 2, bay: false, tiers: ["MIG welder", "MIG + panel tools", "MIG/TIG bench"], upCost: [1250, 950, 2100], desc: "Rust cutting and patch welding quality." },
  washer:  { id: "washer",  name: "Parts washer",      w: 1, d: 1, cost: 480,   minLevel: 2, bay: false, tiers: ["Cold washer", "Heated washer", "Ultrasonic bath"], upCost: [480, 380, 800], desc: "Speeds up strip-down and rebuild work." },
  blast:   { id: "blast",   name: "Blast cabinet",     w: 2, d: 1, cost: 1150,  minLevel: 2, bay: false, tiers: ["Small cabinet", "Walk-in cabinet", "Wheel blaster"], upCost: [1150, 750, 1600], desc: "Strips panels to bare metal, kills rust." },
  booth:   { id: "booth",   name: "Paint booth",       w: 5, d: 6, cost: 5400,  minLevel: 3, bay: true,  tiers: ["Spray zone + filters", "Heated booth", "Downdraught booth"], upCost: [5400, 2600, 5200], desc: "Primer, basecoat and clear quality." },
  scanner: { id: "scanner", name: "Diag terminal",     w: 1, d: 1, cost: 950,   minLevel: 3, bay: false, tiers: ["Code reader", "Dealer scanner", "Full diag suite"], upCost: [950, 600, 1200], desc: "Exact inspection results, reveals hidden faults." },
  align:   { id: "align",   name: "Alignment rig",     w: 3, d: 5, cost: 4300,  minLevel: 3, bay: true,  tiers: ["Laser rig", "CCD rig", "3D rig"], upCost: [4300, 1800, 3600], desc: "Factory-spec wheel alignment." },
  dyno:    { id: "dyno",    name: "Dyno cell",         w: 4, d: 5, cost: 12800, minLevel: 4, bay: true,  tiers: ["Hub dyno", "Rolling road", "4WD cell"], upCost: [12800, 4000, 8000], desc: "Tune & certify builds. Big value, big reputation." },
};

export function stationRect(s: { w: number; d: number; x: number; z: number; rot: number }) {
  const odd = s.rot % 2 === 1;
  return { x: s.x, z: s.z, w: odd ? s.d : s.w, d: odd ? s.w : s.d };
}
export function rectsHit(a: {x:number;z:number;w:number;d:number}, b: {x:number;z:number;w:number;d:number}, pad = 0) {
  return a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.z - pad < b.z + b.d && a.z + a.d + pad > b.z;
}
export function bayAnchor(s: { x: number; z: number; w: number; d: number; rot: number }) {
  return { x: s.x + s.w / 2, z: s.z + s.d / 2, rot: s.rot % 2 === 1 ? Math.PI / 2 : 0 };
}

/* ---------- Value model ---------- */
export function craftOf(c: Car): number {
  // a car you've never touched carries no restoration craft
  return c.craft.length ? c.craft.reduce((a, b) => a + b, 0) / c.craft.length : 35;
}
export function valueOf(c: Car): number {
  const t = TRIMS[c.trim];
  const effKm = c.flags.engineRebuilt ? c.km * 0.55 : c.km;
  const mileF = clamp(1.06 - effKm / 300000, 0.58, 1.06);
  let avg = 0;
  for (const s of SYSTEMS) avg += c.cond[s.id] * s.weight;
  const condF = 0.18 + 0.82 * (avg / 100);
  const q = craftOf(c);
  // craft rewards careful work but never cripples a fresh garage
  const craftF = 0.8 + (q / 100) * 0.55;
  let opt = 0;
  for (const o of OPTION_DEFS) if (c.options[o.key]) opt += o.add;
  let v = (t.base * BODY_DEFS[bodyOf(c)].mult) * mileF * condF * craftF + opt;
  if (c.flags.certified) v *= 1.18;
  return Math.max(320, Math.round(v / 10) * 10);
}
/** Scrap payout — below even junk purchase prices, so stripping is a last resort. */
export function stripValue(c: Car): number {
  const v = valueOf(c);
  let out = v * 0.16 + 60;
  if (c.options.alloys) out += 40; // wheels go to the scrap man separately
  return Math.round(out / 5) * 5;
}

/** Which job resolves which hidden fault (found by diagnosis). */
export const HIDDEN_FIX: Record<string, string> = {
  "Exhaust hanger cracked": "exhaust",
  "Gearbox bearing noisy": "rebuild",
  "Sills rotting inside": "patches",
  "Floor pans rotted": "floors",
  "Structural rot in rails": "floors",
  "Chassis leg kinked": "floors",
  "Rod knock, seized at 3 cylinders": "rebuild",
  "Mice nest in heater": "rinterior",
};

/** Weighted condition average, 0–100. */
export function condAvg(c: Car): number {
  let avg = 0;
  for (const s of SYSTEMS) avg += c.cond[s.id] * s.weight;
  return avg;
}

/**
 * What fraction of `valueOf` a buyer will actually pay.
 *
 * The base mirrors how the *market* prices cars by condition tier — the same
 * logic sellers use when they list. So a car resold untouched lands at roughly
 * what you paid for it: no free money for doing nothing.
 *
 * The premium is paid only for genuine restoration craft. The better the work,
 * the more buyers reach into their pockets — that's the whole profit engine.
 */
export function sellFraction(c: Car): { mult: number; kind: "collector" | "enthusiast" | "private" | "dealer" | "scrap" } {
  const avg = condAvg(c);
  const craft = craftOf(c);

  // as-is market appetite by condition tier (matches listing priceF tiers)
  const base = avg >= 68 ? 0.6 : avg >= 52 ? 0.46 : avg >= 38 ? 0.33 : 0.21;

  // non-runner / gutted shells scare off everyone but the scrap man
  let defect = 0;
  if (!c.flags.runs) defect += 0.12;
  if (c.flags.seized) defect += 0.05;
  if (!c.flags.engineIn) defect += 0.08;
  // every unrepaired known fault is warranty risk a buyer prices in
  defect += 0.035 * c.hidden.length;

  // craft premium — only earned by real work (craft sits at 35 untouched)
  const prem = craft > 42 ? Math.min(0.65, (craft - 42) * 0.016) : 0;
  // collectors pay a premium for flagship trims in good shape
  const flagship = isFlagship(c.trim) && avg >= 70 ? 0.08 : 0;

  const mult = clamp(base + prem + flagship - defect, 0.12, 1.3);

  let kind: "collector" | "enthusiast" | "private" | "dealer" | "scrap";
  if (mult >= 1.0) kind = "collector";
  else if (mult >= 0.72) kind = "enthusiast";
  else if (mult >= 0.5) kind = "private";
  else if (avg < 25 || !c.flags.runs) kind = "scrap";
  else kind = "dealer";
  return { mult, kind };
}

/* ---------- Quality & speed ---------- */
export function computeQuality(skill: number, tier: number | null, trait: Staff["trait"]): number {
  const t = trait === "careful" ? 8 : trait === "slow" ? -5 : 0;
  // even modest hands leave work clearly better than an untouched car (craft 35)
  const base = skill * 0.5 + (tier ? tier * 12 : 6) + 25 + t;
  return clamp(Math.round(base + (Math.random() * 10 - 5)), 15, 99);
}
export function workSpeed(skill: number, trait: Staff["trait"], hasWasher: boolean, washerTier: number, task: TaskDef): number {
  let s = 0.68 + (skill / 100) * 0.55;
  if (trait === "quick") s *= 1.25;
  if (trait === "slow") s *= 0.8;
  if (hasWasher && (task.group === "teardown" || task.id === "rebuild")) {
    s *= 1 + washerTier * 0.12;
  }
  return s;
}

/* ---------- Tasks ---------- */
export type TaskGroup =
  | "assessment" | "quick" | "teardown" | "body" | "paint"
  | "engine" | "mech" | "reassembly" | "cert" | "salvage";

export const GROUP_LABEL: Record<TaskGroup, string> = {
  assessment: "Assessment", quick: "Quick turnaround", teardown: "Strip down",
  body: "Bodywork", paint: "Paint", engine: "Engine", mech: "Underbody",
  reassembly: "Reassembly", cert: "Certification", salvage: "Salvage",
};

export interface TaskDef {
  id: string; name: string; group: TaskGroup;
  hours: number; parts: number;
  station?: StationDefId; tier?: number;
  domain: "mech" | "body" | "paint" | "gen";
  once: boolean;
  visible: (c: Car) => boolean;
  requires: (c: Car) => string | null;
  apply: (c: Car, q: number) => string;
}

const done = (c: Car, id: string) => c.done.includes(id);
const F = (c: Car) => c.flags;

const set = (c: Car, k: SystemId, v: number) => { c.cond[k] = clamp(Math.round(v), 0, 100); };
const bump = (c: Car, k: SystemId, v: number) => set(c, k, c.cond[k] + v);

export const TASKS: TaskDef[] = [
  /* --- assessment --- */
  {
    id: "inspect", name: "Visual inspection", group: "assessment", hours: 1, parts: 0, domain: "gen", once: true,
    visible: () => true, requires: () => null,
    apply: (c) => { F(c).inspected = true; return "Condition estimated by eye."; },
  },
  {
    id: "diagnose", name: "Full diagnosis", group: "assessment", hours: 2, parts: 25, station: "scanner", domain: "gen", once: true,
    visible: (c) => F(c).inspected, requires: (c) => (F(c).diagnosed ? "Already diagnosed" : null),
    apply: (c) => { F(c).diagnosed = true; return c.hidden.length ? `Found: ${c.hidden.join(", ")}` : "No hidden faults found."; },
  },
  /* --- quick turnaround --- */
  {
    id: "wash", name: "Wash & vacuum", group: "quick", hours: 1.5, parts: 8, domain: "gen", once: true,
    visible: () => true, requires: (c) => (F(c).interiorOut ? "Interior is stripped" : null),
    apply: (c) => { bump(c, "interior", 7); bump(c, "paint", 4); return "Presentable again."; },
  },
  {
    id: "oil", name: "Oil & filter change", group: "quick", hours: 1, parts: 24, station: "bench", domain: "mech", once: true,
    visible: () => true, requires: (c) => (!F(c).engineIn ? "Engine not fitted" : null),
    apply: (c) => { bump(c, "engine", 8); return "Fresh 15W-40."; },
  },
  {
    id: "battery", name: "New battery", group: "quick", hours: 0.5, parts: 45, station: "bench", domain: "gen", once: true,
    visible: () => true, requires: () => null,
    apply: (c) => { bump(c, "electrical", 15); return "36 Ah battery in."; },
  },
  {
    id: "plugs", name: "Plugs & leads", group: "quick", hours: 1, parts: 26, station: "bench", domain: "mech", once: true,
    visible: () => true, requires: (c) => (!F(c).engineIn ? "Engine not fitted" : null),
    apply: (c) => { bump(c, "engine", 6); bump(c, "electrical", 6); return "Clean spark."; },
  },
  {
    id: "carb", name: "Fuel system service", group: "quick", hours: 2.5, parts: 35, station: "bench", domain: "mech", once: true,
    visible: () => true,
    requires: (c) => (!F(c).engineIn ? "Engine not fitted" : F(c).seized ? "Engine is seized" : null),
    apply: (c) => { bump(c, "engine", 9); return c.model === "meridian" || c.trim === "GTi" ? "Injection serviced." : "Carburettor rebuilt."; },
  },
  {
    id: "pads", name: "Brake pads, front axle", group: "quick", hours: 2, parts: 40, station: "bench", domain: "mech", once: true,
    visible: () => true, requires: (c) => (F(c).wheelsOff ? "Wheels are off" : null),
    apply: (c) => { bump(c, "brakes", 26); return "Pads & discs front."; },
  },
  {
    id: "fluids", name: "Brake fluid flush", group: "quick", hours: 1.5, parts: 18, station: "lift", domain: "mech", once: true,
    visible: (c) => F(c).inspected, requires: () => null,
    apply: (c) => { bump(c, "brakes", 12); return "DOT4 flushed."; },
  },
  {
    id: "polish", name: "Machine polish", group: "quick", hours: 3, parts: 28, domain: "paint", once: true,
    visible: (c) => !F(c).basecoat && !F(c).primed, requires: (c) => (c.cond.paint < 40 ? "Paint too far gone — repaint" : null),
    apply: (c) => { bump(c, "paint", 12); return "Swirls cut out."; },
  },
  {
    id: "tires", name: "Tyre set", group: "quick", hours: 1, parts: 110, station: "bench", domain: "mech", once: true,
    visible: () => true, requires: (c) => (F(c).wheelsOff ? "Wheels are off — refit first" : null),
    apply: (c) => { bump(c, "suspension", 10); return "4 new 155/70 R13."; },
  },
  /* --- strip down --- */
  {
    id: "wheels", name: "Remove wheels", group: "teardown", hours: 0.5, parts: 0, domain: "gen", once: true,
    visible: (c) => !F(c).wheelsOff, requires: () => null,
    apply: (c) => { F(c).wheelsOff = true; return "Wheels stacked."; },
  },
  {
    id: "interior", name: "Strip interior", group: "teardown", hours: 3, parts: 0, domain: "gen", once: true,
    visible: (c) => !F(c).interiorOut, requires: () => null,
    apply: (c) => { F(c).interiorOut = true; return "Seats, carpet, trim out."; },
  },
  {
    id: "glass", name: "Remove glass & trim", group: "teardown", hours: 2, parts: 0, station: "bench", domain: "gen", once: true,
    visible: (c) => !F(c).glassOut, requires: () => null,
    apply: (c) => { F(c).glassOut = true; return "Glass and rubbers out."; },
  },
  {
    id: "pullEngine", name: "Pull engine & gearbox", group: "teardown", hours: 4, parts: 0, station: "hoist", domain: "mech", once: true,
    visible: (c) => F(c).engineIn, requires: () => null,
    apply: (c) => { F(c).engineIn = false; F(c).engineOnStand = true; F(c).hoodOpen = true; F(c).runs = false; return "Unit on the stand."; },
  },
  /* --- body --- */
  {
    id: "floors", name: "Cut out floors, weld sections", group: "body", hours: 6, parts: 70, station: "weld", domain: "body", once: true,
    visible: (c) => c.cond.structure < 70, requires: () => null,
    apply: (c, q) => { set(c, "structure", 30 + q * 0.5); F(c).floorsDone = true; return "New floor pans in."; },
  },
  {
    id: "patches", name: "Weld rust patches (arches, sills)", group: "body", hours: 5, parts: 48, station: "weld", domain: "body", once: true,
    visible: (c) => c.cond.body < 70, requires: (c) => (c.cond.structure < 45 ? "Fix the structure first" : null),
    apply: (c, q) => { set(c, "body", 28 + q * 0.42); return "Patches welded in."; },
  },
  {
    id: "fill", name: "Panel beat & filler", group: "body", hours: 4, parts: 30, station: "bench", domain: "body", once: true,
    visible: (c) => c.cond.body < 85 && !F(c).filled,
    requires: (c) => (F(c).blasted || F(c).sanded ? null : "Strip to bare metal first"),
    apply: (c, q) => { bump(c, "body", 16 + q * 0.14); F(c).filled = true; return "Panels true."; },
  },
  {
    id: "blast", name: "Blast shell to bare metal", group: "body", hours: 2, parts: 22, station: "blast", domain: "body", once: true,
    visible: (c) => !F(c).blasted, requires: (c) => (F(c).glassOut ? null : "Remove glass & trim first"),
    apply: (c, q) => { F(c).blasted = true; F(c).sanded = true; bump(c, "body", 6 + q * 0.08); return "Bare, clean metal."; },
  },
  {
    id: "sand", name: "Sand to bare metal", group: "body", hours: 3, parts: 12, station: "bench", domain: "body", once: true,
    visible: (c) => !F(c).sanded, requires: () => null,
    apply: (c) => { F(c).sanded = true; return "Keyed for primer."; },
  },
  /* --- paint --- */
  {
    id: "prime", name: "Prime & etch", group: "paint", hours: 2, parts: 40, station: "booth", domain: "paint", once: true,
    visible: (c) => !F(c).primed, requires: (c) => (!F(c).sanded ? "Strip to bare metal first" : F(c).glassOut ? null : "Remove glass first"),
    apply: (c, q) => { F(c).primed = true; set(c, "paint", 22 + q * 0.1); return "Etch + 2K primer."; },
  },
  {
    id: "base", name: "Basecoat", group: "paint", hours: 5, parts: 85, station: "booth", domain: "paint", once: true,
    visible: (c) => F(c).primed && !F(c).basecoat, requires: () => null,
    apply: (c, q) => { F(c).basecoat = true; set(c, "paint", 38 + q * 0.2); return "Colour on."; },
  },
  {
    id: "clear", name: "Clearcoat & bake", group: "paint", hours: 3, parts: 60, station: "booth", tier: 2, domain: "paint", once: true,
    visible: (c) => F(c).basecoat && !F(c).clearcoat, requires: () => null,
    apply: (c, q) => { F(c).clearcoat = true; set(c, "paint", 52 + q * 0.42); return "Glass under clear."; },
  },
  {
    id: "cut", name: "Colour sand & buff", group: "paint", hours: 2, parts: 22, station: "bench", domain: "paint", once: true,
    visible: (c) => F(c).clearcoat, requires: () => null,
    apply: (c, q) => { bump(c, "paint", 7 + q * 0.08); return "Mirror finish."; },
  },
  /* --- engine --- */
  {
    id: "rebuild", name: "Rebuild engine: measure, bearings, rings, gaskets", group: "engine", hours: 12, parts: 200, station: "hoist", tier: 2, domain: "mech", once: true,
    visible: (c) => F(c).engineOnStand, requires: () => null,
    apply: (c, q) => { set(c, "engine", 52 + q * 0.47); F(c).seized = false; F(c).engineRebuilt = true; c.engineKm = 0; return "Measured & zeroed."; },
  },
  {
    id: "refitEng", name: "Refit engine & gearbox", group: "engine", hours: 3, parts: 15, station: "hoist", domain: "mech", once: true,
    visible: (c) => F(c).engineOnStand, requires: () => null,
    apply: (c) => { F(c).engineIn = true; F(c).engineOnStand = false; F(c).hoodOpen = false; bump(c, "engine", 5); return "Unit back in."; },
  },
  /* --- underbody --- */
  {
    id: "susp", name: "Suspension & steering overhaul", group: "mech", hours: 7, parts: 150, station: "lift", domain: "mech", once: true,
    visible: (c) => F(c).inspected, requires: (c) => (F(c).wheelsOff ? null : "Pull the wheels first"),
    apply: (c, q) => { set(c, "suspension", 42 + q * 0.52); set(c, "steering", Math.max(c.cond.steering, 40 + q * 0.5)); return "Bushings, dampers & rack new."; },
  },
  {
    id: "brakesAll", name: "Brake overhaul", group: "mech", hours: 4, parts: 85, station: "lift", domain: "mech", once: true,
    visible: (c) => F(c).inspected, requires: (c) => (F(c).wheelsOff ? null : "Pull the wheels first"),
    apply: (c, q) => { set(c, "brakes", 42 + q * 0.52); return "Discs, drums, lines."; },
  },
  {
    id: "exhaust", name: "New exhaust system", group: "mech", hours: 2, parts: 60, station: "lift", domain: "mech", once: true,
    visible: (c) => F(c).inspected, requires: () => null,
    apply: (c) => { bump(c, "engine", 4); return "Stainless system on."; },
  },
  /* --- reassembly --- */
  {
    id: "rwheels", name: "Refit wheels, torque to spec", group: "reassembly", hours: 0.5, parts: 0, station: "bench", domain: "gen", once: true,
    visible: (c) => F(c).wheelsOff, requires: () => null,
    apply: (c) => { F(c).wheelsOff = false; return "60 Nm, cross pattern."; },
  },
  {
    id: "rinterior", name: "Refit interior, glass & trim", group: "reassembly", hours: 4, parts: 50, station: "bench", domain: "gen", once: true,
    visible: (c) => F(c).interiorOut || F(c).glassOut, requires: () => null,
    apply: (c, q) => { set(c, "interior", 40 + q * 0.5); F(c).interiorOut = false; F(c).glassOut = false; bump(c, "body", 3 + q * 0.04); return "Fresh inside, sealed tight."; },
  },
  {
    id: "firstStart", name: "All fluids & first start", group: "reassembly", hours: 1.5, parts: 25, station: "bench", domain: "mech", once: true,
    visible: (c) => !F(c).firstStart,
    requires: (c) => (!F(c).engineIn ? "Engine not fitted" : F(c).seized ? "Engine still seized" : null),
    apply: (c) => { F(c).firstStart = true; F(c).runs = true; bump(c, "engine", 4); bump(c, "electrical", 4); return "Fires on the second crank."; },
  },
  {
    id: "roadtest", name: "Road test & shakedown", group: "reassembly", hours: 1, parts: 0, domain: "gen", once: true,
    visible: (c) => F(c).firstStart && !F(c).roadTested, requires: (c) => (F(c).wheelsOff ? "Wheels are off — refit first" : null),
    apply: (c) => { F(c).roadTested = true; c.km += 25; bump(c, "steering", 4); bump(c, "suspension", 3); return "Tracks straight. +25 km."; },
  },
  /* --- certification --- */
  {
    id: "align", name: "Wheel alignment", group: "cert", hours: 1.5, parts: 35, station: "align", domain: "mech", once: true,
    visible: (c) => F(c).roadTested, requires: () => null,
    apply: (c, q) => { set(c, "steering", Math.max(c.cond.steering, 68) + q * 0.2); return "Set to factory spec."; },
  },
  {
    id: "dynoRun", name: "Dyno tune & certificate", group: "cert", hours: 2, parts: 45, station: "dyno", domain: "mech", once: true,
    visible: (c) => F(c).roadTested, requires: (c) => (c.cond.engine < 55 ? "Engine too tired for the dyno" : null),
    apply: (c, q) => { bump(c, "engine", 5 + q * 0.05); F(c).certified = true; return "Certified on the rollers."; },
  },
  {
    id: "detail", name: "Final detail & photos", group: "cert", hours: 3, parts: 35, domain: "gen", once: true,
    visible: () => true, requires: (c) => (F(c).interiorOut ? "Interior is stripped" : null),
    apply: (c) => { bump(c, "paint", 4); bump(c, "interior", 5); return "Show-ready."; },
  },
  /* --- salvage --- */
  {
    id: "strip", name: "Strip for parts & scrap shell", group: "salvage", hours: 4, parts: 0, domain: "gen", once: true,
    visible: () => true, requires: (c) => (c.queue.length > 0 ? "Finish queued jobs first" : null),
    apply: () => "Stripped to the shell.",
  },
];

export const taskById = (id: string) => TASKS.find((t) => t.id === id)!;

/* ---------- Market ---------- */
const CITIES = ["BN", "K", "M", "HB", "OL", "MS", "WI", "KI"];
export function plate(r: () => number) {
  return `${CITIES[ri(r, 0, CITIES.length - 1)]}-FU ${ri(r, 10, 989)}`;
}

function blankFlags(): CarFlags {
  return {
    inspected: false, diagnosed: false, seized: false, runs: true, engineIn: true,
    engineOnStand: false, engineRebuilt: false, hoodOpen: false, wheelsOff: false,
    interiorOut: false, glassOut: false, floorsDone: false, filled: false, sanded: false,
    blasted: false, primed: false, basecoat: false, clearcoat: false, firstStart: false,
    roadTested: false, certified: false, listed: false,
  };
}
export const defaultFlags = blankFlags;

interface Archetype {
  kind: ListingKind; title: string; sellers: string[];
  cond: Partial<Record<SystemId, [number, number]>>;
  priceF: [number, number]; pros: string[]; cons: string[];
  hidden: string[]; flags?: Partial<CarFlags>;
  models?: ModelId[];          // restrict to certain models
  kmRange?: [number, number];  // forced mileage band (fleet cars etc.)
}
const ARCH: Archetype[] = [
  {
    kind: "classified", title: "Single owner, garaged", sellers: ["Estate sale", "Pensioner's car", "Family hand-down"],
    cond: { engine: [55, 80], structure: [55, 78], body: [55, 76], paint: [38, 62], interior: [50, 75], suspension: [48, 70], brakes: [40, 65], steering: [50, 72], electrical: [50, 74] },
    priceF: [0.62, 0.78], pros: ["Single owner", "Service book", "Garage kept"], cons: ["Faded paint"], hidden: [],
  },
  {
    kind: "classified", title: "Honest daily driver", sellers: ["Private seller", "Second owner", "Commuter sale"],
    cond: { engine: [42, 62], structure: [45, 65], body: [42, 62], paint: [35, 55], interior: [40, 60], suspension: [38, 58], brakes: [32, 55], steering: [42, 60], electrical: [42, 62] },
    priceF: [0.52, 0.66], pros: ["Runs well", "New TÜV"], cons: ["Stone chips", "Worn seats"], hidden: ["Exhaust hanger cracked"],
  },
  {
    kind: "classified", title: "Motorway commuter", sellers: ["Company sale", "High-mile bargain", "Courier's old van-alternative"],
    cond: { engine: [24, 44], structure: [55, 75], body: [55, 74], paint: [42, 62], interior: [38, 58], suspension: [30, 50], brakes: [28, 48], steering: [40, 60], electrical: [45, 65] },
    priceF: [0.42, 0.54], pros: ["Rust-free shell", "Long-distance engine"], cons: ["Very high mileage", "Tired engine"], hidden: ["Gearbox bearing noisy"],
  },
  {
    kind: "classified", title: "Weekend project", sellers: ["Bought, never finished", "Barn sale", "Moving abroad"],
    cond: { engine: [40, 60], structure: [38, 58], body: [32, 52], paint: [25, 45], interior: [35, 55], suspension: [35, 55], brakes: [30, 50], steering: [38, 58], electrical: [38, 58] },
    priceF: [0.44, 0.56], pros: ["Solid base", "All parts present"], cons: ["Surface rust", "Stood 2 years"], hidden: ["Sills rotting inside"],
  },
  {
    kind: "classified", title: "Crash survivor", sellers: ["Insurance write-off", "Low-speed shunt", "Parking damage"],
    cond: { engine: [52, 72], structure: [28, 48], body: [10, 28], paint: [10, 26], interior: [45, 65], suspension: [35, 55], brakes: [40, 60], steering: [35, 55], electrical: [40, 60] },
    priceF: [0.36, 0.48], pros: ["Good engine", "Straight floor pans"], cons: ["Front-end damage", "Bent wing"], hidden: ["Chassis leg kinked"],
  },
  {
    kind: "junk", title: "Barn find", sellers: ["Junkyard row C", "Farm shed clear-out", "Inherited barn"],
    cond: { engine: [14, 32], structure: [30, 55], body: [35, 58], paint: [15, 35], interior: [12, 30], suspension: [25, 45], brakes: [18, 38], steering: [30, 50], electrical: [15, 35] },
    priceF: [0.3, 0.4], pros: ["Low mileage", "Original paint", "No winter salt"], cons: ["Engine seized", "Mouldy interior", "Flat tyres"], hidden: ["Floor pans rotted", "Mice nest in heater"],
    flags: { seized: true, runs: false },
  },
  {
    kind: "junk", title: "Rust shell", sellers: ["Junkyard row A", "Field car", "Salt-belt import"],
    cond: { engine: [28, 50], structure: [8, 26], body: [14, 34], paint: [10, 26], interior: [15, 35], suspension: [22, 42], brakes: [16, 36], steering: [28, 48], electrical: [25, 45] },
    priceF: [0.22, 0.3], pros: ["Runs", "Cheap"], cons: ["Heavy rust", "Floors soft"], hidden: ["Structural rot in rails"],
  },
  {
    kind: "junk", title: "Parts car", sellers: ["Junkyard row F", "Donor special", "Mechanic's spare"],
    cond: { engine: [6, 18], structure: [30, 52], body: [22, 42], paint: [12, 28], interior: [20, 40], suspension: [25, 45], brakes: [20, 40], steering: [25, 45], electrical: [22, 42] },
    priceF: [0.18, 0.26], pros: ["Cheap parts source", "Complete shell"], cons: ["Blown engine"], hidden: ["Rod knock, seized at 3 cylinders"],
    flags: { seized: true, runs: false },
  },
  /* --- Meridian-only archetypes (big six-cylinder sedans) --- */
  {
    kind: "classified", title: "Ex-fleet taxi", sellers: ["Fleet disposal", "Taxi stand sale", "Company auction"],
    cond: { engine: [45, 72], structure: [45, 65], body: [40, 60], paint: [20, 40], interior: [15, 35], suspension: [25, 45], brakes: [25, 45], steering: [38, 58], electrical: [40, 60] },
    priceF: [0.34, 0.44], pros: ["The six just keeps going", "Full service history"], cons: ["300k+ on the clock", "Taxi-worn interior"], hidden: ["Sagged rear springs"],
    models: ["meridian"], kmRange: [280000, 420000],
  },
  {
    kind: "classified", title: "Sunbelt survivor", sellers: ["Dry-state import", "Coastal garage sale", "One-family car"],
    cond: { engine: [45, 68], structure: [62, 82], body: [58, 78], paint: [12, 32], interior: [40, 62], suspension: [35, 55], brakes: [35, 55], steering: [45, 65], electrical: [42, 62] },
    priceF: [0.48, 0.6], pros: ["No winter salt — solid shell", "Original drivetrain"], cons: ["Sun-scorched paint", "Faded dash top"], hidden: ["Sun-rotted parcel shelf"],
    models: ["meridian"], kmRange: [90000, 210000],
  },
  {
    kind: "junk", title: "Highway patrol car", sellers: ["Government auction", "Pursuit vehicle", "Impound sale"],
    cond: { engine: [30, 55], structure: [35, 55], body: [28, 48], paint: [15, 35], interior: [18, 38], suspension: [20, 40], brakes: [18, 38], steering: [35, 55], electrical: [30, 50] },
    priceF: [0.26, 0.36], pros: ["Pursuit-spec drivetrain", "Straight body"], cons: ["Led a hard life", "Hole in the headliner"], hidden: ["Coolant seep at the head gasket"],
    models: ["meridian"], kmRange: [200000, 350000],
  },
  /* --- Corsaro-only archetypes (sporty RWD fastbacks) --- */
  {
    kind: "classified", title: "Weekend toy", sellers: ["Private collector", "Second-car sale", "Garage-kept classic"],
    cond: { engine: [55, 78], structure: [60, 82], body: [55, 78], paint: [30, 55], interior: [50, 75], suspension: [40, 62], brakes: [38, 60], steering: [48, 70], electrical: [48, 70] },
    priceF: [0.5, 0.62], pros: ["Barely driven", "Garage-kept", "Original paint patina"], cons: ["Sits for months at a time", "Perished seals"], hidden: ["Sticky brake caliper"],
    models: ["corsaro"], kmRange: [30000, 110000],
  },
  {
    kind: "junk", title: "Targa racer", sellers: ["Motorsport club sale", "Retired hillclimb car", "Track-day survivor"],
    cond: { engine: [22, 48], structure: [42, 66], body: [30, 52], paint: [10, 30], interior: [8, 28], suspension: [22, 42], brakes: [18, 38], steering: [35, 58], electrical: [32, 52] },
    priceF: [0.3, 0.42], pros: ["Roll cage history", "Straight, stiff shell"], cons: ["Competition wear throughout", "Stripped interior"], hidden: ["Cracked head from overheating"],
    models: ["corsaro"], kmRange: [90000, 220000],
  },
];

function rollListing(id: number, r: () => number, kind: ListingKind, rep: number): Listing {
  // model roll: Meridians dominate the junkyard rows (cheap big used sedans); Corsaros are the
  // sporty niche — rarer in the dirt, a little more common among private classified sellers.
  const corsaroP = kind === "junk" ? 0.16 : 0.24;
  const meridianP = kind === "junk" ? 0.42 : 0.22;
  const mRoll = r();
  const model: ModelId = mRoll < corsaroP ? "corsaro" : mRoll < corsaroP + meridianP ? "meridian" : "fuchs";

  // body roll — wagons/estates are the practical finds, utes & spiders are the rare ones
  const bRoll = r();
  const body: BodyId =
    model === "fuchs"
      ? (bRoll < 0.68 ? "hatch" : "estate")
      : model === "corsaro"
      ? (bRoll < 0.72 ? "coupe" : "spider")
      : (bRoll < 0.55 ? "sedan" : bRoll < 0.82 ? "wagon" : "ute");

  const pool = ARCH.filter((a) => a.kind === kind && (!a.models || a.models.includes(model)));
  const a = pool[ri(r, 0, pool.length - 1)];

  const trimRoll = r();
  let trim: TrimId;
  if (model === "fuchs") {
    const gtiP = 0.12 + Math.min(0.13, rep / 500);
    trim = trimRoll < gtiP ? "GTi" : trimRoll < gtiP + 0.35 ? "GL" : "S";
  } else if (model === "corsaro") {
    const trofeoP = 0.12 + Math.min(0.1, rep / 600);
    trim = trimRoll < trofeoP ? "Trofeo" : trimRoll < trofeoP + 0.42 ? "Sprint" : "1300";
  } else {
    const regentP = 0.14 + Math.min(0.12, rep / 500);
    trim = trimRoll < regentP ? "Regent" : trimRoll < regentP + 0.4 ? "Executive" : "LX";
  }
  const yrs: Record<ModelId, [number, number]> = { fuchs: [1981, 1989], meridian: [1983, 1990], corsaro: [1980, 1988] };
  const year = ri(r, yrs[model][0], yrs[model][1]);
  let km = kind === "junk" ? rnd(r, 60000, 190000) : rnd(r, 45000, 260000);
  if (model === "meridian") km = kind === "junk" ? rnd(r, 90000, 260000) : rnd(r, 70000, 240000); // sixes rack up miles
  if (model === "corsaro") km = kind === "junk" ? rnd(r, 70000, 200000) : rnd(r, 25000, 150000); // sporty cars sit in garages
  if (a.title === "Barn find") km = ri(r, 28, 84) * 1000;
  if (a.kmRange) km = rnd(r, a.kmRange[0], a.kmRange[1]);
  km = Math.round(km / 100) * 100;
  const palette = MODELS[model].colors;
  const color = palette[ri(r, 0, palette.length - 1)];
  const cond = {} as Record<SystemId, number>;
  const repBonus = Math.min(18, rep / 4);
  for (const s of SYSTEMS) {
    const range = a.cond[s.id] ?? [35, 60];
    cond[s.id] = clamp(Math.round(rnd(r, range[0], range[1]) + repBonus * 0.4), 4, 92);
  }
  const options: Car["options"] = {
    sunroof: model === "corsaro" ? body === "coupe" && r() < 0.3 : model === "meridian" ? trim !== "LX" && r() < 0.45 : r() < 0.25,
    alloys: trim === "GTi" || trim === "Regent" || trim === "Trofeo" ? true
      : model === "meridian" ? (trim === "Executive" ? r() < 0.6 : r() < 0.12)
      : model === "corsaro" ? (trim === "Sprint" ? r() < 0.35 : r() < 0.1)
      : r() < 0.18,
    metallic: r() < (model === "meridian" ? 0.55 : model === "corsaro" ? 0.35 : 0.3),
    sports: trim === "GTi" || trim === "Trofeo" ? true : trim === "Regent" ? r() < 0.55 : trim === "Sprint" ? r() < 0.3 : r() < 0.12,
    radio: r() < (model === "meridian" ? 0.8 : model === "corsaro" ? 0.6 : 0.5),
  };
  const fake: Car = {
    id: -1, model, body, trim, year, colorHex: color.hex, colorName: color.name, km, engineKm: km,
    plate: "", pricePaid: 0, invested: 0, options, cond, flags: { ...blankFlags(), ...(a.flags ?? {}) },
    hidden: [], done: [], craft: [], spot: 0, x: 0, z: 0, rot: 0, tx: 0, tz: 0, trot: 0,
    dockedStation: null, offers: [], offerTimer: 0, queue: [], history: [],
  };
  const hidden = a.hidden.filter(() => r() < 0.8);
  fake.hidden = hidden;
  const v = valueOf(fake);
  const price = Math.round((v * rnd(r, a.priceF[0], a.priceF[1])) / 10) * 10;
  // honest market window: what buyers actually pay for this state, ± tolerance
  const sf = sellFraction(fake);
  return {
    id, kind, title: a.title, seller: a.sellers[ri(r, 0, a.sellers.length - 1)],
    model, body, trim, year, km, colorHex: color.hex, colorName: color.name, price,
    lo: Math.round((v * sf.mult * 0.85) / 10) * 10, hi: Math.round((v * sf.mult * 1.25) / 10) * 10,
    pros: a.pros.filter(() => r() < 0.85).slice(0, 2),
    cons: a.cons.filter(() => r() < 0.85).slice(0, 2),
    hiddenCount: hidden.length, options, cond, hidden,
    flags: { ...blankFlags(), ...(a.flags ?? {}) },
  };
}

export function rollListings(day: number, rep: number): Listing[] {
  const r = mulberry32(day * 7919 + 13);
  const out: Listing[] = [];
  let id = day * 100;
  for (let i = 0; i < 4; i++) out.push(rollListing(id++, r, "classified", rep));
  for (let i = 0; i < 3; i++) out.push(rollListing(id++, r, "junk", rep));
  return out;
}

/* ---------- Staff ---------- */
const NAMES = ["M. Kowalski", "J. Brenner", "T. Öztürk", "R. Lindqvist", "P. Duarte", "K. Steiner", "A. Novak", "H. Berger", "S. Virtanen", "L. Moreau", "D. Janssen", "W. Król", "E. Fontaine", "G. Weber"];
export const TRAIT_LABEL: Record<Staff["trait"], string> = {
  none: "Steady", quick: "Quick hands +25% speed", careful: "Careful +8 quality", slow: "Cheap but slow",
};
export function rollStaff(id: number, r: () => number, rep: number): Staff {
  const skillBase = clamp(18 + rep / 3 + rnd(r, 0, 34), 12, 88);
  const mech = clamp(Math.round(skillBase + rnd(r, -12, 12)), 8, 92);
  const body = clamp(Math.round(skillBase + rnd(r, -14, 14)), 8, 92);
  const paint = clamp(Math.round(skillBase + rnd(r, -16, 10)), 8, 92);
  const tr = r();
  const trait: Staff["trait"] = tr < 0.22 ? "quick" : tr < 0.42 ? "careful" : tr < 0.58 ? "slow" : "none";
  let wage = Math.round(18 + ((mech + body + paint) / 3) * 1.05);
  if (trait === "slow") wage = Math.round(wage * 0.75);
  if (trait === "quick") wage = Math.round(wage * 1.15);
  return { id, name: NAMES[ri(r, 0, NAMES.length - 1)], mech, body, paint, wage, trait, xp: 0, job: null, hx: 0, hz: 0 };
}
export function rollCandidates(day: number, rep: number, nextId: number): Staff[] {
  const r = mulberry32(day * 104729 + 7);
  return [0, 1, 2].map((i) => rollStaff(nextId + i, r, rep));
}

export function skillFor(domain: TaskDef["domain"], w: { mech: number; body: number; paint: number }): number {
  return domain === "mech" ? w.mech : domain === "body" ? w.body : domain === "paint" ? w.paint : Math.round((w.mech + w.body + w.paint) / 3);
}
