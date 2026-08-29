import { useState } from "react";
import { useGame } from "../game/store";
import {
  GROUP_LABEL, HIDDEN_FIX, OPTION_DEFS, SYSTEMS, STATION_DEFS, TASKS, TRIMS,
  computeQuality, fmt, sellFraction, skillFor, taskById, valueOf,
  type TaskGroup,
} from "../game/data";
import type { Car } from "../game/types";
import { Btn, CondBar, I, SectionHead, Tag } from "./Bits";

const GROUPS: TaskGroup[] = ["assessment", "quick", "teardown", "body", "paint", "engine", "mech", "reassembly", "cert", "salvage"];

export function CarPanel() {
  const selCar = useGame((s) => s.selCar);
  const cars = useGame((s) => s.cars);
  const car = cars.find((c) => c.id === selCar);
  if (!car) return null;
  return <Panel car={car} />;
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
  const [workerId, setWorkerId] = useState(0);

  const trim = TRIMS[car.trim];
  const v = valueOf(car);
  const quickPrice = Math.round((v * sellFraction(car).mult * 0.85) / 10) * 10;
  const now = day * 1440 + minutes;
  const unknownExact = !car.flags.diagnosed;

  const workers = [
    { id: 0, label: `You`, skill: (d: Parameters<typeof skillFor>[0]) => skillFor(d, you) },
    ...staff.map((w) => ({ id: w.id, label: w.name, skill: (d: Parameters<typeof skillFor>[0]) => skillFor(d, w) })),
  ];
  const worker = workers.find((w) => w.id === workerId) ?? workers[0];
  const effectiveWorkerId = worker.id;

  const previewTier = (t: (typeof TASKS)[number]) => {
    if (!t.station) return null;
    const list = stations.filter((s) => s.def === t.station && s.tier >= (t.tier ?? 1));
    if (!list.length) return null;
    return Math.max(...list.map((s) => s.tier));
  };

  const queuedJobs = car.queue.map((id) => jobs.find((j) => j.id === id)).filter(Boolean) as { id: number; taskId: string; workerId: number; progress: number }[];

  return (
    <div className="slide-left pointer-events-auto absolute bottom-0 right-0 top-[49px] z-20 flex w-[365px] flex-col border-l border-line2 bg-panel/95 shadow-2xl backdrop-blur-sm">
      {/* header */}
      <div className="border-b border-line2 px-3.5 pb-2.5 pt-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3.5 w-3.5 border border-black/40" style={{ background: car.colorHex }} />
              <span className="font-display text-[16px] font-bold tracking-wide text-snow">{trim.name}</span>
              <Tag tone={car.trim === "GTi" ? "amber" : "fog"}>{car.trim}</Tag>
            </div>
            <div className="mt-1 text-[11px] text-fog">
              {car.year} · {car.colorName} · <span className="num">{Math.round(car.km / 1000)}k km</span> · {car.plate}
              {car.flags.engineRebuilt && <span className="text-ok"> · engine {Math.round(car.engineKm / 100) / 10}k since rebuild</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {car.flags.seized && <Tag tone="bad">seized engine</Tag>}
              {!car.flags.runs && !car.flags.seized && <Tag tone="warn">non-runner</Tag>}
              {car.flags.runs && <Tag tone="ok">runs</Tag>}
              {!car.flags.engineIn && <Tag tone="warn">engine out</Tag>}
              {car.flags.certified && <Tag tone="amber">certified</Tag>}
              {car.flags.listed && <Tag tone="cy">for sale</Tag>}
              {car.hidden.length > 0 && (car.flags.diagnosed
                ? car.hidden.map((h) => (
                    <Tag key={h} tone="bad">
                      {h} → fix: {taskById(HIDDEN_FIX[h])?.name ?? "specialist"}
                    </Tag>
                  ))
                : <Tag tone="warn">{car.hidden.length} hidden fault{car.hidden.length > 1 ? "s" : ""}? (buyers discount unknowns)</Tag>)}
            </div>
          </div>
          <button onClick={() => selectCar(null)} className="mt-0.5 text-fog hover:text-bad"><I n="x" size={17} /></button>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5">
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
        {car.options && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {OPTION_DEFS.filter((o) => car.options[o.key]).map((o) => <Tag key={o.key} tone="fog">{o.label}</Tag>)}
          </div>
        )}
      </div>

      {/* scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-2.5">
        <SectionHead>Condition{unknownExact && <span className="ml-2 normal-case tracking-normal text-fog">— inspect to refine</span>}</SectionHead>
        <div>
          {SYSTEMS.map((s) => (
            <CondBar key={s.id} label={s.label} v={car.cond[s.id]} unknown={!car.flags.inspected && !car.flags.diagnosed} />
          ))}
        </div>

        <SectionHead>Work orders</SectionHead>
        <div className="mb-2 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-widest text-fog">Worker</span>
          <select
            value={effectiveWorkerId}
            onChange={(e) => setWorkerId(Number(e.target.value))}
            className="min-w-0 flex-1 border border-line2 bg-panel2 px-2 py-1 text-[12px] text-snow outline-none focus:border-amber"
          >
            {workers.map((w) => (
              <option key={w.id} value={w.id}>{w.label}</option>
            ))}
          </select>
        </div>

        {GROUPS.map((g) => {
          const tasks = TASKS.filter((t) => t.group === g && t.visible(car));
          if (!tasks.length) return null;
          return (
            <div key={g} className="mb-2">
              <div className="mb-1 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-fog/80">{GROUP_LABEL[g]}</div>
              <div className="space-y-1">
                {tasks.map((t) => (
                  <TaskRow
                    key={t.id}
                    t={t}
                    car={car}
                    workerSkill={worker.skill(t.domain)}
                    tier={previewTier(t)}
                    queued={queuedJobs.find((j) => j.taskId === t.id)}
                    onStart={() => startTask(car.id, t.id, effectiveWorkerId)}
                    onCancel={(jid) => cancelQueued(car.id, jid)}
                  />
                ))}
              </div>
            </div>
          );
        })}

        <SectionHead>Sell</SectionHead>
        <div className="space-y-2 pb-3">
          <div className="flex items-center gap-1.5">
            <Btn kind={car.flags.listed ? "ghost" : "solid"} small onClick={() => toggleList(car.id)} disabled={car.queue.length > 0}>
              {car.flags.listed ? "Withdraw listing" : "List for sale"}
            </Btn>
            <Btn small kind="ghost" onClick={() => quickSell(car.id)} disabled={car.queue.length > 0} title="Instant dealer sale — market pays for the car's state, minus a walk-in haircut">
              Quick-sell · {fmt(quickPrice)}
            </Btn>
          </div>
          {car.flags.listed && car.offers.length === 0 && (
            <div className="border border-line bg-panel2 px-2.5 py-2 text-[11px] text-fog">Listed — waiting for buyers to call…</div>
          )}
          {car.offers.map((o) => {
            const left = Math.max(0, o.expiresAt - now);
            return (
              <div key={o.id} className="flex items-center justify-between border border-line2 bg-panel2 px-2.5 py-1.5">
                <div>
                  <div className="text-[12px] font-semibold text-snow">{o.buyer}</div>
                  <div className="text-[10px] text-fog">{o.kind} · expires in {Math.ceil(left / 60)}h</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="num text-[14px] font-bold text-amber2">{fmt(o.amount)}</span>
                  <Btn small kind="ok" onClick={() => acceptOffer(car.id, o.id)}>Accept</Btn>
                </div>
              </div>
            );
          })}
        </div>

        <SectionHead>History</SectionHead>
        <div className="space-y-1 pb-4">
          {[...car.history].reverse().map((h, i) => (
            <div key={i} className="border-l-2 border-line pl-2 text-[11px] leading-snug text-fog">{h}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TaskRow({ t, car, workerSkill, tier, queued, onStart, onCancel }: {
  t: (typeof TASKS)[number];
  car: Car;
  workerSkill: number;
  tier: number | null;
  queued?: { id: number; taskId: string; workerId: number; progress: number };
  onStart: () => void;
  onCancel: (jobId: number) => void;
}) {
  const reason = t.requires(car);
  const done = t.once && car.done.includes(t.id);
  const missingStation = !!t.station && tier === null;
  const q = computeQuality(workerSkill, tier, "none");
  const disabled = done || !!reason || missingStation || !!queued;

  return (
    <div className={`border px-2 py-1.5 transition-colors ${queued ? "border-cy/50 bg-cy/5" : done ? "border-line bg-panel opacity-55" : "border-line bg-panel2 hover:border-line2"}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`truncate text-[12px] font-semibold ${done ? "text-fog line-through" : "text-snow"}`}>{t.name}</span>
            {done && <I n="check" size={11} className="shrink-0 text-ok" />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-fog">
            <span className="num">{t.hours}h</span>
            {t.parts > 0 && <span className="num">· {fmt(t.parts)} parts</span>}
            {t.station && (
              <Tag tone={missingStation ? "bad" : "fog"}>
                {STATION_DEFS[t.station].name}{t.tier && t.tier > 1 ? ` T${t.tier}+` : ""}
              </Tag>
            )}
            {!done && !missingStation && <Tag tone={q >= 70 ? "ok" : q >= 45 ? "warn" : "bad"}>quality ≈{q}</Tag>}
          </div>
          {reason && !done && <div className="mt-0.5 text-[10px] text-warn">{reason}</div>}
          {missingStation && !done && <div className="mt-0.5 text-[10px] text-bad">Station not built yet</div>}
          {queued && (
            <div className="mt-1 flex items-center gap-2">
              <div className="h-[4px] flex-1 bg-ink">
                <div className="h-full bg-cy transition-all" style={{ width: `${Math.min(100, (queued.progress / t.hours) * 100)}%` }} />
              </div>
              <button onClick={() => onCancel(queued.id)} className="text-[10px] text-fog hover:text-bad">cancel</button>
            </div>
          )}
        </div>
        {!done && !queued && (
          <Btn small kind="solid" disabled={disabled} onClick={onStart} title={reason ?? (missingStation ? "Station missing" : "Start job")}>
            Start
          </Btn>
        )}
      </div>
    </div>
  );
}
