import { useState } from "react";
import { useGame } from "../game/store";
import { GARAGES, TRAIT_LABEL, fmt } from "../game/data";
import { Btn, I, Modal, SectionHead, Tag } from "./Bits";

function SkillDots({ v, label }: { v: number; label: string }) {
  const col = v >= 70 ? "#4cc07d" : v >= 40 ? "#e0a33c" : "#e05555";
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-9 text-[9px] uppercase tracking-wider text-fog">{label}</span>
      <div className="h-[5px] w-16 bg-ink"><div className="h-full" style={{ width: `${v}%`, background: col }} /></div>
      <span className="num text-[10px] text-fog">{Math.round(v)}</span>
    </div>
  );
}

export function GarageModal() {
  const openModal = useGame((s) => s.openModal);
  const [tab, setTab] = useState<"staff" | "finance" | "premises">("staff");
  return (
    <Modal title="Garage office" sub="Crew, books and premises" onClose={() => openModal(null)} wide>
      <div className="flex gap-px border-b border-line2 bg-ink/60">
        {([["staff", "Crew"], ["finance", "Books"], ["premises", "Premises"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`relative px-6 py-2.5 font-display text-[13px] font-bold uppercase tracking-widest transition-colors ${tab === k ? "bg-panel2 text-amber2" : "text-fog hover:text-snow"}`}>
            {label}
            {tab === k && <span className="absolute inset-x-0 top-0 h-[2px] bg-amber" />}
          </button>
        ))}
      </div>
      <div className="p-3.5">{tab === "staff" ? <StaffTab /> : tab === "finance" ? <FinanceTab /> : <PremisesTab />}</div>
    </Modal>
  );
}

function StaffTab() {
  const staff = useGame((s) => s.staff);
  const candidates = useGame((s) => s.candidates);
  const you = useGame((s) => s.you);
  const jobs = useGame((s) => s.jobs);
  const hire = useGame((s) => s.hire);
  const fire = useGame((s) => s.fire);
  const taskName = (jobId: number | null) => {
    if (jobId == null) return null;
    const j = jobs.find((x) => x.id === jobId);
    return j?.taskId ?? null;
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <SectionHead>Your crew</SectionHead>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between border border-amber/40 bg-amber/5 px-2.5 py-2">
            <div>
              <div className="text-[13px] font-bold text-amber2">You — the owner</div>
              <div className="mt-1 flex gap-3">
                <SkillDots v={you.mech} label="mech" /> <SkillDots v={you.body} label="body" /> <SkillDots v={you.paint} label="paint" />
              </div>
              <div className="mt-1 text-[10px] text-fog">Skills grow with every job you finish yourself.</div>
            </div>
          </div>
          {staff.map((w) => {
            const busy = taskName(w.job);
            return (
              <div key={w.id} className="flex items-center justify-between border border-line bg-panel2 px-2.5 py-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-snow">{w.name}</span>
                    {busy && <Tag tone="cy">working</Tag>}
                    <Tag tone={w.trait === "slow" ? "warn" : w.trait === "none" ? "fog" : "ok"}>{TRAIT_LABEL[w.trait]}</Tag>
                  </div>
                  <div className="mt-1 flex gap-3">
                    <SkillDots v={w.mech} label="mech" /> <SkillDots v={w.body} label="body" /> <SkillDots v={w.paint} label="paint" />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="num text-[12px] font-semibold text-snow">{fmt(w.wage)}/day</span>
                  <Btn small kind="danger" disabled={w.job != null} onClick={() => fire(w.id)}>Fire</Btn>
                </div>
              </div>
            );
          })}
          {staff.length === 0 && <div className="border border-line bg-panel2 px-3 py-3 text-[12px] text-fog">No employees yet — you're a one-man band. Hire help to run jobs in parallel.</div>}
        </div>
      </div>
      <div>
        <SectionHead>Applicants — refresh each morning</SectionHead>
        <div className="space-y-1.5">
          {candidates.map((c) => (
            <div key={c.id} className="flex items-center justify-between border border-line bg-panel2 px-2.5 py-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-snow">{c.name}</span>
                  <Tag tone={c.trait === "slow" ? "warn" : c.trait === "none" ? "fog" : "ok"}>{TRAIT_LABEL[c.trait]}</Tag>
                </div>
                <div className="mt-1 flex gap-3">
                  <SkillDots v={c.mech} label="mech" /> <SkillDots v={c.body} label="body" /> <SkillDots v={c.paint} label="paint" />
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="num text-[12px] font-semibold text-snow">{fmt(c.wage)}/day</span>
                <Btn small onClick={() => hire(c.id)} disabled={staff.length >= 6}>Hire</Btn>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FinanceTab() {
  const cash = useGame((s) => s.cash);
  const ledger = useGame((s) => s.ledger);
  const stats = useGame((s) => s.stats);
  const rep = useGame((s) => s.rep);
  const day = useGame((s) => s.day);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <SectionHead>Lifetime</SectionHead>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            ["Cash", fmt(cash), cash < 0 ? "#e05555" : "#e8edf2"],
            ["Reputation", String(rep), "#ffc95e"],
            ["Cars bought", String(stats.bought), "#e8edf2"],
            ["Cars sold", String(stats.sold), "#e8edf2"],
            ["Jobs finished", String(stats.jobsDone), "#e8edf2"],
            ["Trading profit", fmt(stats.profit), stats.profit >= 0 ? "#4cc07d" : "#e05555"],
          ].map(([k, val, col]) => (
            <div key={k} className="border border-line bg-panel2 px-2.5 py-1.5">
              <div className="text-[9px] uppercase tracking-widest text-fog">{k}</div>
              <div className="num text-[16px] font-bold" style={{ color: col }}>{val}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 border border-line bg-panel2 px-3 py-2 text-[11px] leading-relaxed text-fog">
          Money drains nightly: rent and wages at 18:00. Quality work raises reputation — reputation brings better cars to the market, richer buyers, and unlocks bigger premises.
        </div>
      </div>
      <div>
        <SectionHead>Ledger — day {day}</SectionHead>
        <div className="max-h-[330px] space-y-px overflow-y-auto border border-line bg-panel2">
          {[...ledger].reverse().map((l, i) => (
            <div key={i} className="flex items-center justify-between px-2.5 py-1 text-[12px] odd:bg-ink/40">
              <span className="text-fog"><span className="num mr-1.5 text-fog/60">D{l.day}</span>{l.label}</span>
              <span className={`num font-semibold ${l.amt >= 0 ? "text-ok" : "text-bad"}`}>{l.amt >= 0 ? "+" : ""}{fmt(l.amt)}</span>
            </div>
          ))}
          {ledger.length === 0 && <div className="px-3 py-4 text-[12px] text-fog">No transactions yet.</div>}
        </div>
      </div>
    </div>
  );
}

function PremisesTab() {
  const level = useGame((s) => s.garageLevel);
  const cash = useGame((s) => s.cash);
  const rep = useGame((s) => s.rep);
  const upgradeGarage = useGame((s) => s.upgradeGarage);
  return (
    <div>
      <SectionHead>Premises ladder</SectionHead>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((lv) => {
          const g = GARAGES[lv];
          const current = lv === level;
          const next = lv === level + 1;
          const repOk = rep >= g.reqRep;
          const cashOk = cash >= g.upgradeCost;
          return (
            <div key={lv} className={`flex flex-col border p-3 ${current ? "border-amber/70 bg-amber/5" : next ? "border-line2 bg-panel2" : "border-line bg-panel2 opacity-50"}`}>
              <div className="flex items-center justify-between">
                <span className="font-display text-[12px] font-bold uppercase tracking-widest text-snow">Lv {lv} — {g.name}</span>
                {current && <Tag tone="amber">current</Tag>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-fog">
                <span>{g.w}×{g.h} m floor</span>
                <span>{g.spots.length} parking bays</span>
                <span className="num">rent {fmt(g.rent)}/day</span>
                <span>{lv >= 2 ? "3-phase power" : "single phase"}</span>
              </div>
              <div className="mt-2 text-[11px] leading-snug text-fog">
                {lv === 1 && "Hand tools only. Quick flip runners to build capital."}
                {lv === 2 && "Power for welding, blasting and washing. Real bodywork begins."}
                {lv === 3 && "Paint booth, alignment and diagnostics — full restorations."}
                {lv === 4 && "The restoration hall. Dyno certification and collector money."}
              </div>
              <div className="mt-auto pt-2.5">
                {current && <div className="text-[11px] text-amber2">You operate from here.</div>}
                {next && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={cashOk ? "text-ok" : "text-bad"}>{fmt(g.upgradeCost)}</span>
                      <span className={repOk ? "text-ok" : "text-bad"}><I n="rep" size={10} className="mr-0.5 inline" />{g.reqRep} rep (you: {rep})</span>
                    </div>
                    <Btn small disabled={!cashOk || !repOk} onClick={upgradeGarage}>Move up</Btn>
                  </div>
                )}
                {lv > level + 1 && <div className="text-[11px] text-fog">Reach level {lv - 1} first.</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
