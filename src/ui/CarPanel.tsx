import { useMemo, useState } from "react";
import { useGame } from "../game/store";
import {
  BODY_DEFS, GROUP_LABEL, HIDDEN_FIX, OPTION_DEFS, SYSTEMS, STATION_DEFS, TASKS, TRIMS,
  computeQuality, fmt, isFlagship, sellFraction, skillFor, taskById, valueOf,
  type TaskGroup,
} from "../game/data";
import type { Car } from "../game/types";
import { Btn, CondBar, I, SectionHead, SkillPips, Tag } from "./Bits";

const GROUPS: TaskGroup[] = ["assessment", "quick", "teardown", "body", "paint", "engine", "mech", "reassembly", "cert", "salvage"];
type TabId = "over" | "work" | "sell" | "log";

export function CarPanel() {
  const selCar = useGame((s) => s.selCar);
  const cars = useGame((s) => s.cars);
  const car = cars.find((c) => c.id === selCar);
  if (!car) return null;
  // keying by car id resets tab/worker state when switching vehicles
  return <Panel key={car.id} car={car} />;
}

function Panel({ car }: { car: Car }) {
  const selectCar = useGame((s) => s.selectCar);
  const staff = useGame((s) => s.staff);
  const you = useGame((s) => s.you);
  const jobs = useGame((s) => s.jobs);
  const stations = useGame((s) => s.stations);
  const startTask = useGame((s) => s.startTask);
  const cancelQueued = useGame((s) => s.cancelQueued);
  const toggleList = useGame((s) => s.toggleList);
  const acceptOffer = useGame((s) => s.acceptOffer);
  const quickSell = useGame((s) => s.quickSell);
  const minutes = useGame((s) => s.minutes);
  const day = useGame((s) => s.day);
  const [tab, setTab] = useState<TabId>("over");
  const [workerId, setWorkerId] = useState(0);

  const trim = TRIMS[car.trim];
  const v = valueOf(car);
  const sf = sellFraction(car);
  const quickPrice = Math.round((v * sf.mult * 0.85) / 10) * 10;
  const now = day * 1440 + minutes;

  const workers = [
    { id: 0, name: "You", mech: you.mech, body: you.body, paint: you.paint },
    ...staff.map((w) => ({ id: w.id, name: w.name, mech: w.mech, body: w.body, paint: w.paint })),
  ];
  const worker = workers.find((w) => w.id === workerId) ?? workers[0];

  // live busy map — jobs array identity changes every tick, so this stays fresh
  const busyOf = useMemo(() => {
    const m = new Map<number, string>();
    for (const j of jobs) m.set(j.workerId, taskById(j.taskId).name);
    return m;
  }, [jobs]);

  const carJobs = jobs.filter((j) => j.carId === car.id);
  const pendingCount = TASKS.filter((t) => t.visible(car) && !(t.once && car.done.includes(t.id))).length;

  const previewTier = (t: (typeof TASKS)[number]) => {
    if (!t.station) return null;
    const list = stations.filter((s) => s.def === t.station && s.tier >= (t.tier ?? 1));
    if (!list.length) return null;
    return Math.max(...list.map((s) => s.tier));
  };

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: "over", label: "Overview" },
    { id: "work", label: "Work", badge: pendingCount },
    { id: "sell", label: "Sell", badge: car.offers.length },
    { id: "log", label: "Log" },
  ];

  return (
    <div className="slide-left pointer-events-auto absolute bottom-0 right-[52px] top-[49px] z-20 flex w-[368px] flex-col border-l border-line2 bg-panel/95 shadow-2xl backdrop-blur-sm">
      {/* ---- pinned header ---- */}
      <div className="border-b border-line2 px-3.5 pb-0 pt-3">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 shrink-0 border border-black/40" style={{ background: car.colorHex }} />
              <span className="truncate font-display text-[16px] font-bold tracking-wide text-snow">{trim.name}</span>
              <Tag tone="cy">{BODY_DEFS[car.body].label}</Tag>
              <Tag tone={isFlagship(car.trim) ? "amber" : "fog"}>{car.trim}</Tag>
            </div>
            <div className="mt-0.5 truncate text-[11px] text-fog">
              {car.year} · {car.colorName} · <span className="num">{Math.round(car.km / 1000)}k km</span> · {car.plate}
            </div>
          </div>
          <button onClick={() => selectCar(null)} className="ml-2 mt-0.5 shrink-0 text-fog transition-colors hover:text-bad" title="Close (Esc)">
            <I n="x" size={17} />
          </button>
        </div>

        {/* live jobs strip — always visible, any tab */}
        {carJobs.length > 0 && (
          <div className="mt-2 space-y-1">
            {carJobs.map((j) => {
              const t = taskById(j.taskId);
              const w = j.workerId === 0 ? "You" : staff.find((x) => x.id === j.workerId)?.name ?? "—";
              const pct = Math.min(100, (j.progress / t.hours) * 100);
              return (
                <div key={j.id} className="flex items-center gap-2 border border-cy/40 bg-cy/5 px-2 py-1">
                  <span className={`h-[7px] w-[7px] shrink-0 rounded-full ${j.progress > 0 ? "dot-pulse bg-cy" : "bg-fog/50"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-semibold text-snow">{t.name}</div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-[3px] flex-1 bg-ink">
                        <div className={`h-full bg-cy transition-all duration-300 ${j.progress > 0 ? "bar-live" : ""}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="num text-[9px] text-fog">{w}</span>
                    </div>
                  </div>
                  <button onClick={() => cancelQueued(car.id, j.id)} className="shrink-0 text-fog transition-colors hover:text-bad" title="Cancel job">
                    <I n="x" size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* tabs */}
        <div className="mt-2 flex">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex flex-1 items-center justify-center gap-1 border-b-2 px-1 pb-1.5 pt-1 font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                tab === t.id ? "border-amber text-amber2" : "border-transparent text-fog hover:text-snow"
              }`}
            >
              {t.label}
              {t.badge != null && t.badge > 0 && (
                <span className={`num px-1 text-[9px] leading-4 ${tab === t.id ? "bg-amber text-ink" : "bg-line2 text-fog"}`}>{t.badge}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ---- tab body ---- */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-2.5">
        {tab === "over" && <OverviewTab car={car} v={v} sf={sf} />}
        {tab === "work" && (
          <WorkTab
            car={car}
            workers={workers}
            worker={worker}
            busyOf={busyOf}
            onSelect={setWorkerId}
            previewTier={previewTier}
            startTask={startTask}
            skill={(d) => skillFor(d, worker)}
          />
        )}
        {tab === "sell" && (
          <SellTab car={car} now={now} v={v} sf={sf} quickPrice={quickPrice} toggleList={toggleList} acceptOffer={acceptOffer} quickSell={quickSell} />
        )}
        {tab === "log" && (
          <div className="space-y-1 pb-4">
            {[...car.history].reverse().map((h, i) => (
              <div key={i} className="border-l-2 border-line pl-2 text-[11px] leading-snug text-fog">{h}</div>
            ))}
            {car.history.length === 0 && <div className="text-[11px] italic text-fog/60">No work logged yet.</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ================= Overview ================= */
function OverviewTab({ car, v, sf }: { car: Car; v: number; sf: ReturnType<typeof sellFraction> }) {
  const unknown = !car.flags.inspected && !car.flags.diagnosed;
  return (
    <div className="rise">
      <div className="grid grid-cols-3 gap-1.5">
        <div className="border border-line bg-panel2 px-2 py-1">
          <div className="text-[9px] uppercase tracking-widest text-fog">Paid</div>
          <div className="num text-[13px] font-bold text-snow">{fmt(car.pricePaid)}</div>
        </div>
        <div className="border border-line bg-panel2 px-2 py-1">
          <div className="text-[9px] uppercase tracking-widest text-fog">Invested</div>
          <div className="num text-[13px] font-bold text-snow">{fmt(car.invested)}</div>
        </div>
        <div className="border border-line bg-panel2 px-2 py-1">
          <div className="text-[9px] uppercase tracking-widest text-fog">Est. value</div>
          <div className="num text-[13px] font-bold text-amber2">
            {car.flags.diagnosed ? fmt(v) : `${fmt(v * 0.85)}–${fmt(v * 1.15)}`}
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {car.flags.seized && <Tag tone="bad">seized engine</Tag>}
        {!car.flags.runs && !car.flags.seized && <Tag tone="warn">non-runner</Tag>}
        {car.flags.runs && <Tag tone="ok">runs</Tag>}
        {!car.flags.engineIn && <Tag tone="warn">engine out</Tag>}
        {car.flags.engineRebuilt && <Tag tone="ok">engine zeroed</Tag>}
        {car.flags.certified && <Tag tone="amber">certified</Tag>}
        {car.flags.listed && <Tag tone="cy">for sale</Tag>}
        {car.hidden.length > 0 &&
          (car.flags.diagnosed
            ? car.hidden.map((h) => (
                <Tag key={h} tone="bad">
                  {h} → {taskById(HIDDEN_FIX[h])?.name ?? "specialist"}
                </Tag>
              ))
            : <Tag tone="warn">{car.hidden.length} hidden fault{car.hidden.length > 1 ? "s" : ""}? (buyers discount unknowns)</Tag>)}
      </div>

      <SectionHead>Condition{unknown && <span className="ml-2 normal-case tracking-normal text-fog">— inspect to refine</span>}</SectionHead>
      <div>{SYSTEMS.map((s) => <CondBar key={s.id} label={s.label} v={car.cond[s.id]} unknown={unknown} />)}</div>

      <SectionHead>Market appetite</SectionHead>
      <div className="flex items-center justify-between border border-line bg-panel2 px-2.5 py-1.5">
        <span className="text-[11px] text-fog">Buyers currently pay around</span>
        <span className="num text-[13px] font-bold text-amber2">{sf.kind} · ×{sf.mult.toFixed(2)}</span>
      </div>

      {car.options && (
        <>
          <SectionHead>Factory options</SectionHead>
          <div className="flex flex-wrap gap-1 pb-2">
            {OPTION_DEFS.filter((o) => car.options[o.key]).map((o) => <Tag key={o.key} tone="fog">{o.label}</Tag>)}
            {OPTION_DEFS.every((o) => !car.options[o.key]) && <span className="text-[11px] italic text-fog/60">Base spec.</span>}
          </div>
        </>
      )}
    </div>
  );
}

/* ================= Work ================= */
function WorkTab({ car, workers, worker, busyOf, onSelect, previewTier, startTask, skill }: {
  car: Car;
  workers: { id: number; name: string; mech: number; body: number; paint: number }[];
  worker: { id: number; name: string; mech: number; body: number; paint: number };
  busyOf: Map<number, string>;
  onSelect: (id: number) => void;
  previewTier: (t: (typeof TASKS)[number]) => number | null;
  startTask: (carId: number, taskId: string, workerId: number) => void;
  skill: (d: Parameters<typeof skillFor>[0]) => number;
}) {
  const jobs = useGame((s) => s.jobs);
  const queuedJob = (taskId: string) => jobs.find((j) => j.carId === car.id && j.taskId === taskId);

  return (
    <div className="rise">
      <SectionHead>Crew</SectionHead>
      <div className="space-y-1">
        {workers.map((w) => {
          const busy = busyOf.get(w.id);
          const active = worker.id === w.id;
          return (
            <button
              key={w.id}
              onClick={() => onSelect(w.id)}
              className={`flex w-full items-center gap-2 border px-2 py-1.5 text-left transition-all duration-100 ${
                active ? "border-amber bg-amber/10" : "border-line bg-panel2 hover:border-line2"
              }`}
            >
              <span className={`h-[9px] w-[9px] shrink-0 rounded-full border ${active ? "border-amber bg-amber" : "border-fog bg-transparent"}`} />
              <span className="w-[76px] shrink-0 truncate text-[12px] font-semibold text-snow">{w.name}</span>
              <SkillPips mech={w.mech} body={w.body} paint={w.paint} />
              <span className={`ml-auto shrink-0 text-[9px] ${busy ? "text-cy" : "text-fog/60"}`}>{busy ? busy : "free"}</span>
            </button>
          );
        })}
      </div>

      {GROUPS.map((g) => {
        const tasks = TASKS.filter((t) => t.group === g && t.visible(car));
        if (!tasks.length) return null;
        const open = tasks.filter((t) => !(t.once && car.done.includes(t.id)));
        const doneN = tasks.length - open.length;
        return (
          <div key={g}>
            <SectionHead>{GROUP_LABEL[g]}</SectionHead>
            <div className="space-y-1">
              {open.map((t) => (
                <TaskRow
                  key={t.id}
                  t={t}
                  car={car}
                  workerSkill={skill(t.domain)}
                  tier={previewTier(t)}
                  queued={queuedJob(t.id)}
                  onStart={() => startTask(car.id, t.id, worker.id)}
                />
              ))}
              {doneN > 0 && (
                <div className="flex items-center gap-1.5 px-1 text-[10px] text-ok/80">
                  <I n="check" size={11} /> {doneN} done
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div className="h-4" />
    </div>
  );
}

function TaskRow({ t, car, workerSkill, tier, queued, onStart }: {
  t: (typeof TASKS)[number];
  car: Car;
  workerSkill: number;
  tier: number | null;
  queued?: { id: number; taskId: string; workerId: number; progress: number };
  onStart: () => void;
}) {
  const reason = t.requires(car);
  const missingStation = !!t.station && tier === null;
  const q = computeQuality(workerSkill, tier, "none");
  const disabled = !!reason || missingStation;

  return (
    <div className="border border-line bg-panel2 px-2 py-1.5 transition-colors hover:border-line2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[12px] font-semibold text-snow">{t.name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-fog">
            <span className="num">{t.hours}h</span>
            {t.parts > 0 && <span className="num">· {fmt(t.parts)} parts</span>}
            {t.station && (
              <Tag tone={missingStation ? "bad" : "fog"}>
                {STATION_DEFS[t.station].name}{t.tier && t.tier > 1 ? ` T${t.tier}+` : ""}
              </Tag>
            )}
            {!missingStation && <Tag tone={q >= 70 ? "ok" : q >= 45 ? "warn" : "bad"}>Q ≈{q}</Tag>}
          </div>
          {reason && <div className="mt-0.5 text-[10px] text-warn">{reason}</div>}
          {missingStation && <div className="mt-0.5 text-[10px] text-bad">Station not built yet</div>}
        </div>
        {queued ? (
          <Tag tone="cy">queued</Tag>
        ) : (
          <Btn small kind="solid" disabled={disabled} onClick={onStart} title={reason ?? (missingStation ? "Station missing" : "Queue this job for the selected worker")}>
            Queue
          </Btn>
        )}
      </div>
    </div>
  );
}

/* ================= Sell ================= */
function SellTab({ car, now, v, sf, quickPrice, toggleList, acceptOffer, quickSell }: {
  car: Car;
  now: number;
  v: number;
  sf: ReturnType<typeof sellFraction>;
  quickPrice: number;
  toggleList: (id: number) => void;
  acceptOffer: (carId: number, offerId: number) => void;
  quickSell: (carId: number) => void;
}) {
  return (
    <div className="rise space-y-2 pb-4">
      <div className="border border-line bg-panel2 px-2.5 py-2 text-[11px] leading-relaxed text-fog">
        Listed cars attract offers while the garage is open. Better craft draws better buyer classes.
        Current appetite: <span className="font-semibold text-amber2">{sf.kind} ×{sf.mult.toFixed(2)}</span> of {fmt(v)}.
      </div>

      <div className="flex items-center gap-1.5">
        <Btn kind={car.flags.listed ? "ghost" : "solid"} small onClick={() => toggleList(car.id)} disabled={car.queue.length > 0}>
          {car.flags.listed ? "Withdraw listing" : "List for sale"}
        </Btn>
        <Btn
          small
          kind="ghost"
          onClick={() => quickSell(car.id)}
          disabled={car.queue.length > 0}
          title="Instant dealer sale — market price for the car's state, minus a walk-in haircut"
        >
          Quick-sell · {fmt(quickPrice)}
        </Btn>
      </div>

      {car.flags.listed && car.offers.length === 0 && (
        <div className="border border-line bg-panel2 px-2.5 py-2 text-[11px] text-fog">Listed — waiting for buyers to call…</div>
      )}

      {car.offers.map((o) => {
        const left = Math.max(0, o.expiresAt - now);
        const pct = Math.min(100, (left / 2880) * 100);
        return (
          <div key={o.id} className="border border-line2 bg-panel2 px-2.5 py-1.5 transition-colors hover:border-amber/50">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[12px] font-semibold text-snow">{o.buyer}</div>
                <div className="text-[10px] text-fog">{o.kind} offer</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="num text-[14px] font-bold text-amber2">{fmt(o.amount)}</span>
                <Btn small kind="ok" onClick={() => acceptOffer(car.id, o.id)}>Accept</Btn>
              </div>
            </div>
            <div className="mt-1 h-[3px] bg-ink">
              <div className="h-full bg-fog/60 transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-0.5 text-right text-[9px] text-fog">expires in {Math.ceil(left / 60)}h</div>
          </div>
        );
      })}
    </div>
  );
}
