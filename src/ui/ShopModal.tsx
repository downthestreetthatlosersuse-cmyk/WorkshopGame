import { useGame } from "../game/store";
import { STATION_DEFS, fmt } from "../game/data";
import type { StationDefId } from "../game/types";
import { Btn, Modal, Tag } from "./Bits";

const ORDER: StationDefId[] = ["bench", "lift", "hoist", "weld", "washer", "blast", "booth", "scanner", "align", "dyno"];

function Footprint({ w, d, bay }: { w: number; d: number; bay: boolean }) {
  const s = 13;
  return (
    <svg width={w * s + 6} height={d * s + 6} className="shrink-0">
      <rect x={1} y={1} width={w * s + 4} height={d * s + 4} fill="none" stroke="#3a4552" strokeWidth={1} strokeDasharray="3 2" />
      <rect x={3} y={3} width={w * s} height={d * s} fill={bay ? "rgba(245,165,36,0.16)" : "rgba(88,183,201,0.12)"} stroke={bay ? "#f5a524" : "#58b7c9"} strokeWidth={1.4} />
      {bay && <rect x={3 + w * s * 0.2} y={3 + d * s * 0.18} width={w * s * 0.6} height={d * s * 0.64} fill="none" stroke="#f5a524" strokeWidth={1} strokeDasharray="2 2" />}
    </svg>
  );
}

export function ShopModal() {
  const level = useGame((s) => s.garageLevel);
  const cash = useGame((s) => s.cash);
  const stations = useGame((s) => s.stations);
  const startPlacing = useGame((s) => s.startPlacing);
  const openModal = useGame((s) => s.openModal);

  return (
    <Modal title="Workshop equipment" sub="Buy, place on the grid, upgrade in the field. Click a placed station to upgrade or sell it." onClose={() => openModal(null)} wide>
      <div className="grid grid-cols-1 gap-2.5 p-3 md:grid-cols-2 xl:grid-cols-3">
        {ORDER.map((id) => {
          const d = STATION_DEFS[id];
          const owned = stations.filter((s) => s.def === id);
          const locked = level < d.minLevel;
          const afford = cash >= d.cost;
          return (
            <div key={id} className={`rise flex flex-col border bg-panel2 p-2.5 transition-colors ${locked ? "border-line opacity-55" : "border-line hover:border-amber/50"}`}>
              <div className="flex items-start gap-3">
                <Footprint w={d.w} d={d.d} bay={d.bay} />
                <div className="min-w-0">
                  <div className="font-display text-[13px] font-bold uppercase tracking-wider text-snow">{d.name}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    <Tag tone={locked ? "bad" : "fog"}>{d.w}×{d.d} m</Tag>
                    {d.bay && <Tag tone="amber">car docks in</Tag>}
                    {owned.length > 0 && <Tag tone="cy">owned ×{owned.length}</Tag>}
                  </div>
                </div>
              </div>
              <div className="mt-1.5 text-[11px] leading-snug text-fog">{d.desc}</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {d.tiers.map((t, i) => (
                  <Tag key={t} tone={i === 0 ? "cy" : "fog"}>T{i + 1} {t}</Tag>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-line pt-2 mt-2">
                <span className="num font-cond text-[17px] font-bold text-amber2">{fmt(d.cost)}</span>
                {locked ? (
                  <span className="text-[11px] text-bad">Garage level {d.minLevel} required</span>
                ) : (
                  <Btn small disabled={!afford} onClick={() => startPlacing(id)}>Buy & place</Btn>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
