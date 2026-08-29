export type ModelId = "fuchs" | "meridian" | "corsaro";
export type TrimId = "S" | "GL" | "GTi" | "LX" | "Executive" | "Regent" | "1300" | "Sprint" | "Trofeo";
export type BodyId = "hatch" | "estate" | "sedan" | "wagon" | "ute" | "coupe" | "spider";

export type SystemId =
  | "engine" | "structure" | "body" | "paint" | "suspension"
  | "brakes" | "steering" | "electrical" | "interior";

export interface CarFlags {
  inspected: boolean;      // visual check done -> estimate tightens
  diagnosed: boolean;      // scanner -> exact numbers + hidden faults
  seized: boolean;         // engine won't turn
  runs: boolean;           // starts & drives
  engineIn: boolean;
  engineOnStand: boolean;  // unit sits at the hoist station
  engineRebuilt: boolean;
  hoodOpen: boolean;
  wheelsOff: boolean;
  interiorOut: boolean;
  glassOut: boolean;
  floorsDone: boolean;     // structural rust cut out & welded
  filled: boolean;         // filler applied
  sanded: boolean;
  blasted: boolean;
  primed: boolean;
  basecoat: boolean;
  clearcoat: boolean;
  firstStart: boolean;
  roadTested: boolean;
  certified: boolean;      // dyno certified
  listed: boolean;
}

export interface Offer {
  id: number;
  buyer: string;
  kind: "dealer" | "private" | "enthusiast" | "collector" | "scrap";
  amount: number;
  expiresAt: number; // absolute game minutes
}

export interface Car {
  id: number;
  model: ModelId;
  body: BodyId;
  trim: TrimId;
  year: number;
  colorHex: string;
  colorName: string;
  km: number;
  engineKm: number; // km since rebuild
  plate: string;
  pricePaid: number;
  invested: number;
  options: { sunroof: boolean; alloys: boolean; metallic: boolean; sports: boolean; radio: boolean };
  cond: Record<SystemId, number>;
  flags: CarFlags;
  hidden: string[];
  done: string[];     // task ids completed (once-only tasks)
  craft: number[];    // quality of completed restoration tasks
  spot: number;
  x: number; z: number; rot: number;     // render position (lerped in scene)
  tx: number; tz: number; trot: number;  // target position
  dockedStation: number | null;
  offers: Offer[];
  offerTimer: number; // game minutes until next offer roll
  queue: number[];    // job ids, in order
  history: string[];
}

export interface Staff {
  id: number;
  name: string;
  mech: number; body: number; paint: number; // 0..100
  wage: number;
  trait: "none" | "quick" | "careful" | "slow";
  xp: number;
  job: number | null; // active job id
  hx: number; hz: number; // home position
}

export type StationDefId =
  | "bench" | "lift" | "hoist" | "weld" | "washer" | "blast"
  | "booth" | "scanner" | "align" | "dyno";

export interface PlacedStation {
  id: number;
  def: StationDefId;
  tier: number; // 1..3
  x: number; z: number; // tile origin (bottom-left)
  rot: 0 | 1 | 2 | 3;
  occupant: number | null; // car id docked
  invested: number;
}

export interface Job {
  id: number;
  carId: number;
  taskId: string;
  workerId: number; // 0 = you
  progress: number; // hours done
  stationId: number | null;
}

export type ListingKind = "classified" | "junk";

export interface Listing {
  id: number;
  kind: ListingKind;
  title: string;
  seller: string;
  model: ModelId;
  body: BodyId;
  trim: TrimId;
  year: number;
  km: number;
  colorHex: string;
  colorName: string;
  price: number;
  lo: number; hi: number; // hinted value range
  pros: string[];
  cons: string[];
  hiddenCount: number;
  options: Car["options"];
  cond: Record<SystemId, number>;
  hidden: string[];
  flags: Partial<CarFlags>;
}

export interface Toast {
  id: number;
  kind: "ok" | "warn" | "bad" | "info";
  text: string;
}

export interface LedgerLine { day: number; label: string; amt: number; }

export interface GameState {
  started: boolean;
  hasSave: boolean;
  cash: number;
  rep: number;
  day: number;
  minutes: number; // minutes from midnight
  speed: 0 | 1 | 2 | 4;
  garageLevel: number; // 1..4
  cars: Car[];
  stations: PlacedStation[];
  staff: Staff[];
  candidates: Staff[];
  listings: Listing[];
  jobs: Job[];
  ledger: LedgerLine[];
  you: { mech: number; body: number; paint: number; xp: number };
  stats: { bought: number; sold: number; profit: number; jobsDone: number };
  selCar: number | null;
  selStation: number | null;
  modal: null | "market" | "shop" | "garage";
  placing: StationDefId | null;
  placingRot: 0 | 1 | 2 | 3;
  placeX: number; placeZ: number; placeOk: boolean;
  movingStation: number | null; // station id being relocated (reuses placing flow)
  layoutMode: boolean;          // bay layout mode
  movingSpot: number | null;    // index of bay being relocated
  spotX: number; spotZ: number; spotOk: boolean;
  spots: [number, number][];    // live parking bay centers (bay layout is player-editable)
  toasts: Toast[];
  nextId: number;
}
