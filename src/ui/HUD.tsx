import { useGame } from "../game/store";
import { GARAGES, STATION_DEFS, taskById, fmt } from "../game/data";
import { Btn, I, Tag } from "./Bits";

function clock(mins: number) {
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function TopBar() {
  const cash = useGame((s) => s.cash);
  const rep = useGame((s) => s.rep);
  const day = useGame((s) => s.day);
  const minutes = useGame((s) => s.minutes);
  const speed = useGame((s) => s.speed);
  const setSpeed = useGame((s) => s.setSpeed);
  const modal = useGame((s) => s.modal);
  const openModal = useGame((s) => s.openModal);
  const level = useGame((s) => s.garageLevel);
  const cars = useGame((s) => s.cars.length);
  const spots = useGame((s) => s.spots.length);
  const layoutMode = useGame((s) => s.layoutMode);
  const toggleLayout = useGame((s) => s.toggleLayout);

  const NavBtn = ({ m, icon, label }: { m: "market" | "shop" | "garage"; icon: string; label: string }) => (
    <button
      onClick={() => openModal(modal === m ? null : m)}
      className={`clip-btn flex items-center gap-1.5 border px-3 py-1.5 text-[12px] font-semibold uppercase tracking-wider transition-colors ${
        modal === m ? "border-amber bg-amber text-ink" : "border-line2 bg-panel2 text-snow hover:border-amber/70 hover:text-amber2"
      }`}
    >
      <I n={icon} size={14} /> {label}
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
      <div className="pointer-events-auto flex items-stretch gap-px border-b border-line2 bg-panel/95 shadow-md backdrop-blur-sm">
        {/* brand */}
        <div className="flex items-center gap-2.5 border-r border-line2 px-3.5 py-2">
          <div className="flex h-8 w-8 items-center justify-center bg-amber font-display text-[15px] font-bold text-ink clip-btn">R</div>
          <div className="leading-none">
            <div className="font-display text-[15px] font-bold tracking-[0.12em] text-snow">RUSTLINE <span className="text-amber2">'92</span></div>
            <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-fog">Fuchs 110 works</div>
          </div>
        </div>
        {/* cash */}
        <div className="flex items-center gap-2 border-r border-line2 px-4">
          <I n="cash" size={16} className={cash < 0 ? "text-bad" : "text-ok"} />
          <div className="leading-none">
            <div className={`num font-cond text-[21px] font-bold ${cash < 0 ? "text-bad" : "text-snow"}`}>{fmt(cash)}</div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-fog">Cash</div>
          </div>
        </div>
        {/* rep */}
        <div className="flex items-center gap-2 border-r border-line2 px-4" title="Reputation — unlocks buyers, staff and garage upgrades">
          <I n="rep" size={15} className="text-amber2" />
          <div className="leading-none">
            <div className="num font-cond text-[21px] font-bold text-snow">{rep}</div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-fog">Rep</div>
          </div>
        </div>
        {/* day/clock */}
        <div className="flex items-center gap-2 border-r border-line2 px-4">
          <I n="clock" size={15} className="text-cy" />
          <div className="leading-none">
            <div className="num font-cond text-[21px] font-bold text-snow">Day {day} <span className="text-fog text-[15px]">· {clock(minutes)}</span></div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-fog">Shift 08:00–18:00</div>
          </div>
        </div>
        {/* speed */}
        <div className="flex items-center gap-1 border-r border-line2 px-3">
          {([0, 1, 2, 4] as const).map((sp) => (
            <button
              key={sp}
              onClick={() => setSpeed(sp)}
              title={sp === 0 ? "Pause (Space)" : `Speed ×${sp}`}
              className={`clip-btn flex h-7 w-8 items-center justify-center border text-[11px] font-bold transition-colors ${
                speed === sp ? "border-amber bg-amber text-ink" : "border-line2 bg-panel2 text-fog hover:text-amber2 hover:border-amber/60"
              }`}
            >
              {sp === 0 ? <I n="pause" size={11} /> : sp === 1 ? <I n="play" size={11} /> : sp === 2 ? <I n="fast" size={11} /> : "×4"}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        {/* garage info */}
        <div className="hidden items-center gap-2 border-l border-line2 px-4 lg:flex">
          <I n="garage" size={16} className="text-amber2" />
          <div className="leading-none">
            <div className="font-display text-[12px] font-semibold uppercase tracking-wider text-snow">{GARAGES[level].name}</div>
            <div className="mt-0.5 text-[10px] text-fog">{cars}/{spots} bays · rent {fmt(GARAGES[level].rent)}/day</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 border-l border-line2 px-3">
          <NavBtn m="market" icon="cart" label="Market" />
          <NavBtn m="shop" icon="grid" label="Workshop" />
          <NavBtn m="garage" icon="users" label="Office" />
          <button
            onClick={toggleLayout}
            title="Move parking bays around the floor"
            className={`clip-btn flex items-center gap-1.5 border px-3 py-1.5 text-[12px] font-semibold uppercase tracking-wider transition-colors ${
              layoutMode ? "border-cy bg-cy text-ink" : "border-line2 bg-panel2 text-snow hover:border-cy/70 hover:text-cy"
            }`}
          >
            <I n="layout" size={14} /> Layout
          </button>
        </div>
      </div>
    </div>
  );
}

export function JobTicker() {
  const jobs = useGame((s) => s.jobs);
  const cars = useGame((s) => s.cars);
  const staff = useGame((s) => s.staff);
  const youJob = useGame((s) => s.youJob);
  const selectCar = useGame((s) => s.selectCar);
  const speed = useGame((s) => s.speed);

  const wName = (id: number) => (id === 0 ? "You" : staff.find((w) => w.id === id)?.name ?? "?");
  const active = jobs.filter((j) => (j.workerId === 0 ? youJob === j.id : staff.find((w) => w.id === j.workerId)?.job === j.id));
  const queued = jobs.length - active.length;
  if (!jobs.length) return null;

  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 z-20 w-[300px] space-y-1.5">
      {active.map((j) => {
        const car = cars.find((c) => c.id === j.carId);
        const task = taskById(j.taskId);
        const pct = Math.min(100, (j.progress / task.hours) * 100);
        return (
          <button
            key={j.id}
            onClick={() => selectCar(j.carId)}
            className="block w-full border border-line2 bg-panel/95 px-2.5 py-1.5 text-left shadow-lg backdrop-blur-sm transition-colors hover:border-amber/60"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-snow">{task.name}</span>
              <span className="num text-fog">{Math.floor(pct)}%</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[10px] text-fog">
              <span>{car?.plate} · {wName(j.workerId)}</span>
              <span className="num">{j.progress.toFixed(1)}/{task.hours}h</span>
            </div>
            <div className="mt-1 h-[5px] w-full overflow-hidden bg-ink">
              <div className={`h-full bg-amber transition-all duration-300 ${speed > 0 ? "bar-live" : ""}`} style={{ width: `${pct}%` }} />
            </div>
          </button>
        );
      })}
      {queued > 0 && (
        <div className="border border-line bg-panel/80 px-2.5 py-1 text-[11px] text-fog backdrop-blur-sm">
          +{queued} job{queued > 1 ? "s" : ""} queued
        </div>
      )}
    </div>
  );
}

export function StationPopover() {
  const id = useGame((s) => s.selStation);
  const stations = useGame((s) => s.stations);
  const cash = useGame((s) => s.cash);
  const jobs = useGame((s) => s.jobs);
  const upgradeStation = useGame((s) => s.upgradeStation);
  const sellStation = useGame((s) => s.sellStation);
  const startMoveStation = useGame((s) => s.startMoveStation);
  const selectStation = useGame((s) => s.selectStation);
  const st = stations.find((x) => x.id === id);
  if (!st) return null;
  const def = STATION_DEFS[st.def];
  const upCost = st.tier < 3 ? def.upCost[st.tier] : null;
  const moveBlocked = st.occupant != null || jobs.some((j) => j.stationId === st.id);

  return (
    <div className="pop-in pointer-events-auto absolute bottom-3 right-3 z-20 w-[300px] border border-line2 bg-panel/95 shadow-xl backdrop-blur-sm">
      <div className="flex items-start justify-between border-b border-line px-3 py-2">
        <div>
          <div className="font-display text-[13px] font-bold uppercase tracking-wider text-snow">{def.name}</div>
          <div className="mt-0.5 flex gap-1">
            <Tag tone="amber">{def.tiers[st.tier - 1]}</Tag>
            {st.occupant != null && <Tag tone="cy">in use</Tag>}
          </div>
        </div>
        <button onClick={() => selectStation(null)} className="text-fog hover:text-bad"><I n="x" size={15} /></button>
      </div>
      <div className="px-3 py-2 text-[12px] leading-snug text-fog">{def.desc}</div>
      <div className="flex items-center gap-1.5 border-t border-line px-3 py-2">
        <Btn small disabled={!upCost || cash < upCost} onClick={() => upgradeStation(st.id)} title={upCost ? `Upgrade for ${fmt(upCost)}` : "Max tier"}>
          <span className="flex items-center gap-1"><I n="up" size={11} /> {upCost ? `Tier ${st.tier + 1} · ${fmt(upCost)}` : "Max tier"}</span>
        </Btn>
        <Btn
          small
          kind="ghost"
          disabled={moveBlocked}
          onClick={() => startMoveStation(st.id)}
          title={moveBlocked ? "Finish or cancel the jobs tied to this station first" : "Pick it up and set it down elsewhere — free"}
        >
          <span className="flex items-center gap-1"><I n="layout" size={11} /> Move</span>
        </Btn>
        <Btn small kind="danger" onClick={() => sellStation(st.id)} title="Sell for 60% of invested">
          Sell · {fmt(Math.round(st.invested * 0.6))}
        </Btn>
      </div>
    </div>
  );
}

export function PausedBanner() {
  const started = useGame((s) => s.started);
  const speed = useGame((s) => s.speed);
  const setSpeed = useGame((s) => s.setSpeed);
  const jobs = useGame((s) => s.jobs.length);
  if (!started || speed !== 0) return null;
  return (
    <div className="pointer-events-auto absolute left-1/2 top-14 z-30 -translate-x-1/2">
      <button
        onClick={() => setSpeed(1)}
        className="hazard pop-in flex items-center gap-3 border border-amber/70 bg-panel/95 px-5 py-2.5 shadow-xl backdrop-blur-sm transition-colors hover:border-amber"
      >
        <I n="pause" size={14} className="text-amber2" />
        <span className="font-display text-[13px] font-bold uppercase tracking-[0.2em] text-amber2">Paused</span>
        <span className="text-[11px] text-fog">{jobs ? `${jobs} job${jobs > 1 ? "s" : ""} waiting — click to resume` : "click or press Space to resume"}</span>
      </button>
    </div>
  );
}

export function PlacementHint() {
  const placing = useGame((s) => s.placing);
  const movingStation = useGame((s) => s.movingStation);
  const layoutMode = useGame((s) => s.layoutMode);
  const movingSpot = useGame((s) => s.movingSpot);
  const spots = useGame((s) => s.spots);
  const garageLevel = useGame((s) => s.garageLevel);
  const cars = useGame((s) => s.cars);
  const cancelPlacing = useGame((s) => s.cancelPlacing);
  const rotatePlacing = useGame((s) => s.rotatePlacing);
  const toggleLayout = useGame((s) => s.toggleLayout);
  const selectSpot = useGame((s) => s.selectSpot);
  const deleteSpot = useGame((s) => s.deleteSpot);
  const cap = GARAGES[garageLevel].bayCap;
  const pickedCar = movingSpot != null && movingSpot >= 0 && cars.some((c) => c.spot === movingSpot);

  if (placing) {
    const def = STATION_DEFS[placing];
    const moving = movingStation != null;
    return (
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-30 -translate-x-1/2">
        <div className="hazard flex items-center gap-3 border border-amber/60 bg-panel/95 px-4 py-2 shadow-xl backdrop-blur-sm">
          <span className="font-display text-[12px] font-bold uppercase tracking-widest text-amber2">
            {moving ? "Moving" : "Placing"} {def.name}
          </span>
          <button onClick={rotatePlacing} className="flex items-center gap-1 text-[11px] text-snow hover:text-amber2"><I n="rotate" size={13} /> Rotate (R)</button>
          <button onClick={cancelPlacing} className="flex items-center gap-1 text-[11px] text-snow hover:text-bad"><I n="x" size={12} /> Cancel (Esc)</button>
        </div>
      </div>
    );
  }

  if (layoutMode) {
    const label =
      movingSpot === -1 ? "New bay — click the floor to mark it" :
      movingSpot != null ? "Remark bay — click the floor" :
      "Bay layout — click a marked bay";
    return (
      <div className="pointer-events-auto absolute bottom-3 left-1/2 z-30 -translate-x-1/2">
        <div className="hazard flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border border-cy/60 bg-panel/95 px-4 py-2 shadow-xl backdrop-blur-sm">
          <span className="font-display text-[12px] font-bold uppercase tracking-widest text-cy">{label}</span>
          {movingSpot == null && (
            <button
              onClick={() => selectSpot(-1)}
              disabled={spots.length >= cap}
              className="flex items-center gap-1 text-[11px] text-snow hover:text-ok disabled:cursor-not-allowed disabled:opacity-40"
              title={spots.length >= cap ? `${GARAGES[garageLevel].name} is at its ${cap}-bay limit` : "Mark an extra parking bay"}
            >
              <I n="plus" size={12} /> New bay ({spots.length}/{cap})
            </button>
          )}
          {movingSpot != null && movingSpot >= 0 && (
            <button
              onClick={deleteSpot}
              disabled={pickedCar}
              className="flex items-center gap-1 text-[11px] text-snow hover:text-bad disabled:cursor-not-allowed disabled:opacity-40"
              title={pickedCar ? "A car is parked here — sell or move it first" : "Remove this bay and free the floor"}
            >
              <I n="trash" size={12} /> Delete bay
            </button>
          )}
          {movingSpot != null && (
            <button onClick={() => selectSpot(null)} className="flex items-center gap-1 text-[11px] text-snow hover:text-amber2"><I n="x" size={12} /> Drop (Esc)</button>
          )}
          <button onClick={toggleLayout} className="flex items-center gap-1 text-[11px] text-snow hover:text-bad"><I n="check" size={12} /> Done (Esc)</button>
        </div>
      </div>
    );
  }

  return null;
}


