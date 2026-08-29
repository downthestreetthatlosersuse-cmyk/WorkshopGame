import { useGame } from "../game/store";
import { TRIMS, TRIM_SHORT, condAvg, fmt, valueOf } from "../game/data";
import { camApi } from "../scene/GarageScene";
import { I } from "./Bits";

/** Persistent fleet roster pinned to the right edge. */
export function CarRail() {
  const cars = useGame((s) => s.cars);
  const selCar = useGame((s) => s.selCar);
  const selectCar = useGame((s) => s.selectCar);
  const jobs = useGame((s) => s.jobs);
  const spots = useGame((s) => s.spots.length);
  const openModal = useGame((s) => s.openModal);

  const working = new Set<number>();
  for (const j of jobs) working.add(j.carId);

  return (
    <div className="pointer-events-auto absolute bottom-0 right-0 top-[49px] z-20 flex w-[52px] flex-col items-center gap-1.5 border-l border-line2 bg-panel/85 py-2 backdrop-blur-sm">
      <span className="mb-0.5 font-display text-[9px] font-bold uppercase tracking-[0.14em] text-fog/70 [writing-mode:vertical-rl] rotate-180">
        Fleet {cars.length}/{spots}
      </span>

      {cars.map((c) => {
        const sel = selCar === c.id;
        const hasOffer = c.offers.length > 0;
        const isWorking = working.has(c.id);
        const avg = Math.round(condAvg(c));
        const col = avg >= 70 ? "#4cc07d" : avg >= 40 ? "#e0a33c" : "#e05555";
        return (
          <button
            key={c.id}
            onClick={() => {
              selectCar(c.id);
              camApi.focus(c.x, c.z);
            }}
            title={`${TRIMS[c.trim].name} · ${c.plate} · ${fmt(valueOf(c))}${isWorking ? " · in work" : ""}${hasOffer ? " · has offer" : ""}`}
            className={`group relative w-[42px] border transition-all duration-150 hover:-translate-y-px ${
              sel ? "border-amber bg-amber/10 shadow-[0_0_12px_rgba(245,165,36,.25)]" : "border-line2 bg-panel2 hover:border-fog"
            }`}
          >
            <span
              className="block h-[3px] w-full"
              style={{
                background: c.model === "meridian" ? "#58b7c9" : c.model === "corsaro" ? "#d95f4c" : "#f5a524",
              }}
            />
            <span className="block h-[23px] w-full border-b border-black/30" style={{ background: c.colorHex }} />
            <span className="flex items-center justify-center gap-0.5 py-[3px]">
              <span className="font-display text-[9px] font-bold tracking-tight text-snow">{TRIM_SHORT[c.trim]}</span>
            </span>
            <span className="block h-[3px] w-full" style={{ background: col }} />
            {isWorking && <span className="dot-pulse absolute left-[3px] top-[3px] h-[6px] w-[6px] rounded-full bg-cy" />}
            {hasOffer && <span className="absolute right-[3px] top-[3px] h-[6px] w-[6px] rounded-full bg-amber" />}
          </button>
        );
      })}

      {cars.length === 0 && (
        <button
          onClick={() => openModal("market")}
          title="No cars — browse the market"
          className="mt-1 flex w-[42px] flex-col items-center gap-1 border border-dashed border-line2 px-1 py-2 text-fog transition-colors hover:border-amber hover:text-amber2"
        >
          <I n="cart" size={14} />
          <span className="text-[8px] font-bold uppercase">Buy</span>
        </button>
      )}

      <div className="mt-auto flex flex-col items-center gap-0.5 border-t border-line pt-1.5">
        <span className="num text-[10px] font-bold text-fog">{spots - cars.length}</span>
        <span className="text-[8px] uppercase text-fog/60">free</span>
      </div>
    </div>
  );
}
