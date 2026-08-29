import { useState } from "react";
import { useGame } from "../game/store";
import { BODY_DEFS, TRIMS, fmt, isFlagship } from "../game/data";
import type { ModelId } from "../game/types";
import { Btn, CarTop, Modal, Tag } from "./Bits";

export function MarketModal() {
  const listings = useGame((s) => s.listings);
  const cash = useGame((s) => s.cash);
  const cars = useGame((s) => s.cars);
  const spots = useGame((s) => s.spots.length);
  const buyCar = useGame((s) => s.buyCar);
  const openModal = useGame((s) => s.openModal);
  const [tab, setTab] = useState<"classified" | "junk">("classified");
  const [modelFilter, setModelFilter] = useState<ModelId | "all">("all");

  const freeSpots = spots - cars.length;
  const pool = listings.filter((l) => l.kind === tab && (modelFilter === "all" || l.model === modelFilter));

  return (
    <Modal
      title="Car market"
      sub={`Day fresh listings · ${freeSpots} bay${freeSpots === 1 ? "" : "s"} free in your garage`}
      onClose={() => openModal(null)}
      wide
    >
      <div className="flex gap-px border-b border-line2 bg-ink/60">
        {([["classified", "Classifieds", "Private sellers — honest wear, fair prices"], ["junk", "Junkyard rows", "Cheap shells — seize the rust, seize the day"]] as const).map(([k, label, hint]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`relative px-5 py-2.5 text-left transition-colors ${tab === k ? "bg-panel2" : "hover:bg-panel2/50"}`}
          >
            <div className={`font-display text-[13px] font-bold uppercase tracking-widest ${tab === k ? "text-amber2" : "text-fog"}`}>{label}</div>
            <div className="text-[10px] text-fog">{hint}</div>
            {tab === k && <span className="absolute inset-x-0 top-0 h-[2px] bg-amber" />}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 border-b border-line bg-panel px-3 py-1.5">
        <span className="text-[9px] uppercase tracking-[0.18em] text-fog">Model</span>
        {([["all", "All"], ["fuchs", "Fuchs 110"], ["meridian", "Meridian 390"], ["corsaro", "Corsaro Sprint"]] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setModelFilter(k)}
            className={`clip-tag border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
              modelFilter === k ? "border-amber bg-amber text-ink" : "border-line2 bg-panel2 text-fog hover:text-amber2 hover:border-amber/60"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2.5 p-3 md:grid-cols-2 xl:grid-cols-3">
        {pool.map((l) => {
          const trim = TRIMS[l.trim];
          const rust = 1 - (l.cond.body + l.cond.structure) / 200;
          const affordable = cash >= l.price;
          return (
            <div key={l.id} className="rise flex flex-col border border-line bg-panel2 transition-colors hover:border-amber/50">
              <div className="flex gap-3 p-2.5 pb-1.5">
                <CarTop model={l.model} body={l.body} color={l.colorHex} alloys={l.options.alloys} sunroof={l.options.sunroof} gti={isFlagship(l.trim)} rust={rust} size={l.model === "meridian" ? 50 : 58} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[13px] font-bold text-snow">{trim.name}</span>
                    <span className="flex items-center gap-1">
                      <Tag tone="cy">{BODY_DEFS[l.body].short}</Tag>
                      <Tag tone={isFlagship(l.trim) ? "amber" : "fog"}>{l.trim}</Tag>
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-fog">
                    {l.year} · <span className="num">{Math.round(l.km / 1000)}k km</span> · {l.colorName}
                  </div>
                  <div className="mt-0.5 text-[11px] italic text-fog/80">“{l.title}” — {l.seller}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {l.pros.map((p) => <Tag key={p} tone="ok">{p}</Tag>)}
                    {l.cons.map((c) => <Tag key={c} tone="bad">{c}</Tag>)}
                    {l.hiddenCount > 0 && <Tag tone="warn">{l.hiddenCount}× unknown</Tag>}
                  </div>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-line px-2.5 py-2">
                <div className="leading-tight">
                  <div className="num font-cond text-[19px] font-bold text-amber2">{fmt(l.price)}</div>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="num text-[10px] text-fog">sells ~{fmt(l.lo)}–{fmt(l.hi)}</span>
                    <Tag tone={l.price < l.lo ? "ok" : l.price > l.hi ? "bad" : "fog"}>
                      {l.price < l.lo ? "bargain" : l.price > l.hi ? "overpriced" : "fair ask"}
                    </Tag>
                  </div>
                </div>
                <Btn small disabled={!affordable || freeSpots <= 0} onClick={() => buyCar(l.id)} title={!affordable ? "Not enough cash" : freeSpots <= 0 ? "No free bay" : "Buy & deliver"}>
                  Buy
                </Btn>
              </div>
            </div>
          );
        })}
      </div>
      {pool.length === 0 && (
        <div className="p-10 text-center text-[13px] text-fog">Nothing left in this section today. Come back tomorrow morning.</div>
      )}
    </Modal>
  );
}
