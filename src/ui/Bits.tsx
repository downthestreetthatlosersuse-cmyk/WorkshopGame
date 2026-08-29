import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useGame } from "../game/store";
import { fmt } from "../game/data";
import type { Toast } from "../game/types";

/* ---------- icons ---------- */
const PATHS: Record<string, string> = {
  cash: "M2 7h20v10H2zM12 10a2 2 0 100 4 2 2 0 000-4zM5 10v4M19 10v4",
  clock: "M12 3a9 9 0 109 9 9 9 0 00-9-9zm0 4v5l3 2",
  rep: "M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z",
  wrench: "M21 6.5a5 5 0 01-6.6 4.7L7 18.6a2 2 0 01-2.8-2.8l7.4-7.4A5 5 0 0118.5 2l-2.8 2.8 2.5 2.5z",
  users: "M9 11a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0zM17 11a3.5 3.5 0 100-7M21 20a6 6 0 00-4-5.7",
  cart: "M3 4h2l2.6 12h11.2L21 8H7M9 20a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm9 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  garage: "M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 15h10",
  rotate: "M4 10a8 8 0 111 5M4 10V4m0 6h6",
  x: "M6 6l12 12M18 6L6 18",
  play: "M7 4l13 8-13 8z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  fast: "M3 4l9 8-9 8zM12 4l9 8-9 8z",
  check: "M4 12l5 5L20 7",
  alert: "M12 3l10 18H2zm0 7v4m0 3v.5",
  hammer: "M14 4l6 6-2 2-6-6zM12 6L3 15l3 3 9-9",
  key: "M14 10a4 4 0 10-4 4m4-4l7-7m-7 7l-1.5 1.5M17 7l2 2",
  up: "M12 20V4m0 0l-6 6m6-6l6 6",
  layout: "M12 4v16M4 12h16M12 4L9.5 6.5M12 4l2.5 2.5M12 20l-2.5-2.5M12 20l2.5-2.5M4 12l2.5-2.5M4 12l2.5 2.5M20 12l-2.5-2.5M20 12l-2.5 2.5",
  plus: "M12 5v14M5 12h14",
  trash: "M4 7h16M9 7V4h6v3m-9 0l1 13h10l1-13M10 11v6m4-6v6",
};
export function I({ n, size = 15, className = "" }: { n: keyof typeof PATHS & string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={PATHS[n]} />
    </svg>
  );
}

/* ---------- atoms ---------- */
export function Btn({
  children, onClick, disabled, kind = "solid", small, title, className = "",
}: {
  children: ReactNode; onClick?: () => void; disabled?: boolean;
  kind?: "solid" | "ghost" | "danger" | "ok"; small?: boolean; title?: string; className?: string;
}) {
  const base = small ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]";
  const pal =
    kind === "solid" ? "bg-amber text-ink hover:bg-amber2 disabled:bg-line2 disabled:text-fog font-semibold" :
    kind === "ok" ? "bg-ok/90 text-ink hover:bg-ok font-semibold" :
    kind === "danger" ? "bg-bad/15 text-bad border border-bad/40 hover:bg-bad/30" :
    "bg-panel2 text-snow border border-line2 hover:border-amber/70 hover:text-amber2 disabled:text-fog disabled:hover:border-line2";
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`clip-btn font-body tracking-wide transition-all duration-100 active:translate-y-px disabled:opacity-60 ${base} ${pal} ${className}`}
    >
      {children}
    </button>
  );
}

export function Tag({ children, tone = "fog" }: { children: ReactNode; tone?: "ok" | "bad" | "warn" | "fog" | "cy" | "amber" }) {
  const c =
    tone === "ok" ? "text-ok border-ok/40 bg-ok/10" :
    tone === "bad" ? "text-bad border-bad/40 bg-bad/10" :
    tone === "warn" ? "text-warn border-warn/40 bg-warn/10" :
    tone === "cy" ? "text-cy border-cy/40 bg-cy/10" :
    tone === "amber" ? "text-amber2 border-amber/40 bg-amber/10" :
    "text-fog border-line2 bg-panel2";
  return <span className={`clip-tag inline-flex items-center gap-1 border px-1.5 py-[1px] text-[11px] font-medium leading-4 ${c}`}>{children}</span>;
}

export function CondBar({ label, v, unknown }: { label: string; v: number; unknown?: boolean }) {
  const col = v >= 70 ? "#4cc07d" : v >= 40 ? "#e0a33c" : "#e05555";
  return (
    <div className="flex items-center gap-2 py-[3px]">
      <div className="w-[86px] shrink-0 text-[11px] uppercase tracking-wider text-fog">{label}</div>
      <div className="h-[7px] flex-1 bg-ink border border-line/70 overflow-hidden">
        {!unknown && <div className="h-full transition-all duration-500" style={{ width: `${v}%`, background: col }} />}
        {unknown && <div className="h-full w-full hazard opacity-40" />}
      </div>
      <div className="num w-7 shrink-0 text-right text-[11px] font-semibold" style={{ color: unknown ? "#5c6874" : col }}>
        {unknown ? "?" : v}
      </div>
    </div>
  );
}

export function Modal({ title, sub, onClose, children, wide }: { title: string; sub?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/70 p-4" onClick={onClose}>
      <div
        className={`pop-in relative flex max-h-[88vh] w-full flex-col border border-line2 bg-panel shadow-[0_24px_80px_rgba(0,0,0,.55)] ${wide ? "max-w-5xl" : "max-w-3xl"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hazard flex items-center justify-between border-b border-line2 px-4 py-2.5">
          <div>
            <div className="font-display text-[15px] font-bold uppercase tracking-[0.14em] text-amber2">{title}</div>
            {sub && <div className="text-[11px] text-fog">{sub}</div>}
          </div>
          <button onClick={onClose} className="text-fog transition-colors hover:text-bad"><I n="x" size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function SectionHead({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 mb-1 flex items-center gap-2 first:mt-0">
      <span className="h-[2px] w-3 bg-amber" />
      <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-fog">{children}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/* ---------- schematic top-view car (market cards) ---------- */
export function CarTop({ color, alloys, sunroof, gti, rust = 0.3, size = 64, model = "fuchs" }: {
  color: string; alloys: boolean; sunroof: boolean; gti: boolean; rust?: number; size?: number; model?: "fuchs" | "meridian";
}) {
  if (model === "meridian") {
    const rustSpots = rust > 0.15 ? (
      <g opacity={Math.min(0.85, rust)}>
        <ellipse cx="28" cy="200" rx="9" ry="15" fill="#6b3f22" />
        <ellipse cx="100" cy="90" rx="8" ry="12" fill="#7a4522" />
        <ellipse cx="38" cy="70" rx="7" ry="9" fill="#6b3f22" />
        <ellipse cx="96" cy="250" rx="8" ry="11" fill="#7a4522" />
      </g>
    ) : null;
    return (
      <svg width={size} height={size * 2.2} viewBox="0 0 128 282" className="shrink-0">
        {/* wheels */}
        {[[18, 62], [110, 62], [18, 214], [110, 214]].map(([x, y], i) => (
          <rect key={i} x={x - 8} y={y - 18} width="16" height="36" rx="5" fill="#181a1d" />
        ))}
        {alloys && [[18, 62], [110, 62], [18, 214], [110, 214]].map(([x, y], i) => (
          <rect key={`a${i}`} x={x - 5} y={y - 13} width="10" height="26" rx="4" fill="#9aa1a8" />
        ))}
        {/* long three-box body */}
        <path d="M26 12 Q64 2 102 12 L106 70 L104 150 L104 220 L102 258 Q64 274 26 258 L24 220 L24 150 L22 70 Z" fill={color} stroke="#14171b" strokeWidth="3" />
        {/* chrome bumpers */}
        <rect x="28" y="4" width="72" height="6" rx="2" fill="#c9ced3" stroke="#14171b" strokeWidth="1.5" />
        <rect x="28" y="262" width="72" height="6" rx="2" fill="#c9ced3" stroke="#14171b" strokeWidth="1.5" />
        {/* grille + headlights */}
        <rect x="40" y="13" width="48" height="8" rx="2" fill="#20262c" stroke="#14171b" strokeWidth="1.5" />
        <rect x="26" y="14" width="12" height="7" rx="2" fill="#e8e3c8" />
        <rect x="90" y="14" width="12" height="7" rx="2" fill="#e8e3c8" />
        {/* hood shut line */}
        <path d="M30 52 Q64 46 98 52" fill="none" stroke="#14171b" strokeWidth="2" opacity="0.6" />
        {/* windshield */}
        <path d="M32 88 L96 88 L88 116 L40 116 Z" fill="#20262c" stroke="#14171b" strokeWidth="2" />
        {/* roof */}
        <rect x="38" y="118" width="52" height="62" fill={color} stroke="#14171b" strokeWidth="2" />
        {sunroof && <rect x="48" y="126" width="32" height="26" rx="3" fill="#1a2026" stroke="#14171b" strokeWidth="2" />}
        {/* rear glass */}
        <path d="M40 182 L88 182 L96 206 L32 206 Z" fill="#20262c" stroke="#14171b" strokeWidth="2" />
        {/* boot shut line */}
        <path d="M30 224 Q64 218 98 224" fill="none" stroke="#14171b" strokeWidth="2" opacity="0.6" />
        {/* taillights */}
        <rect x="26" y="252" width="20" height="8" rx="2" fill="#8c1f1a" />
        <rect x="82" y="252" width="20" height="8" rx="2" fill="#8c1f1a" />
        {/* chrome beltline */}
        <rect x="24" y="108" width="3" height="120" fill="#c9ced3" opacity="0.85" />
        <rect x="101" y="108" width="3" height="120" fill="#c9ced3" opacity="0.85" />
        {rustSpots}
      </svg>
    );
  }
  const rustSpots = rust > 0.15 ? (
    <g opacity={Math.min(0.85, rust)}>
      <ellipse cx="30" cy="150" rx="9" ry="14" fill="#6b3f22" />
      <ellipse cx="94" cy="70" rx="8" ry="11" fill="#7a4522" />
      <ellipse cx="40" cy="55" rx="7" ry="9" fill="#6b3f22" />
      <ellipse cx="86" cy="178" rx="8" ry="10" fill="#7a4522" />
    </g>
  ) : null;
  return (
    <svg width={size} height={size * 1.75} viewBox="0 0 120 210" className="shrink-0">
      <rect x="0" y="0" width="120" height="210" fill="none" />
      {/* wheels */}
      {[[16, 42], [104, 42], [16, 168], [104, 168]].map(([x, y], i) => (
        <rect key={i} x={x - 7} y={y - 16} width="14" height="32" rx="5" fill="#181a1d" />
      ))}
      {alloys && [[16, 42], [104, 42], [16, 168], [104, 168]].map(([x, y], i) => (
        <rect key={`a${i}`} x={x - 4} y={y - 12} width="8" height="24" rx="3" fill="#8b929b" />
      ))}
      {/* body */}
      <path d="M22 14 Q60 2 98 14 L102 60 L100 150 Q99 196 60 202 Q21 196 20 150 L18 60 Z" fill={color} stroke="#14171b" strokeWidth="3" />
      {/* windshield */}
      <path d="M30 66 L90 66 L84 92 L36 92 Z" fill="#20262c" stroke="#14171b" strokeWidth="2" />
      {/* roof */}
      <rect x="34" y="94" width="52" height="52" fill={color} stroke="#14171b" strokeWidth="2" />
      {sunroof && <rect x="44" y="102" width="32" height="24" rx="3" fill="#1a2026" stroke="#14171b" strokeWidth="2" />}
      {/* rear glass (hatch) */}
      <path d="M36 148 L84 148 L90 170 L30 170 Z" fill="#20262c" stroke="#14171b" strokeWidth="2" />
      {/* lights */}
      <rect x="26" y="8" width="20" height="7" rx="2" fill="#e8e3c8" />
      <rect x="74" y="8" width="20" height="7" rx="2" fill="#e8e3c8" />
      <rect x="26" y="192" width="18" height="8" rx="2" fill="#8c1f1a" />
      <rect x="76" y="192" width="18" height="8" rx="2" fill="#8c1f1a" />
      {gti && <><rect x="40" y="16" width="8" height="180" fill="#a3271d" opacity="0.9" /><rect x="72" y="16" width="8" height="180" fill="#a3271d" opacity="0.9" /></>}
      {rustSpots}
    </svg>
  );
}

/* ---------- live cash readout ---------- */
export function CashBox({ cash, big }: { cash: number; big?: boolean }) {
  const prev = useRef(cash);
  const [flash, setFlash] = useState<"" | "cash-up" | "cash-down">("");
  useEffect(() => {
    if (cash === prev.current) return;
    setFlash(cash > prev.current ? "cash-up" : "cash-down");
    prev.current = cash;
    const h = setTimeout(() => setFlash(""), 900);
    return () => clearTimeout(h);
  }, [cash]);
  if (big) {
    return (
      <div className="flex items-center gap-2 border-r border-line2 px-4" title="Cash — flashes green on income, red on spend">
        <I n="cash" size={16} className={cash < 0 ? "text-bad" : "text-ok"} />
        <div className="leading-none">
          <div className={`num font-cond text-[21px] font-bold ${cash < 0 ? "text-bad" : "text-snow"} ${flash}`}>{fmt(cash)}</div>
          <div className="text-[9px] uppercase tracking-[0.18em] text-fog">Cash</div>
        </div>
      </div>
    );
  }
  return (
    <span className={`flex items-center gap-1 border border-line2 bg-panel2 px-2.5 py-1 ${flash}`}>
      <I n="cash" size={13} className="text-amber" />
      <span className="num text-[13px] font-bold text-snow">{fmt(cash)}</span>
    </span>
  );
}

/* ---------- tiny skill bars ---------- */
export function SkillPips({ mech, body, paint }: { mech: number; body: number; paint: number }) {
  const row = (label: string, v: number, col: string) => (
    <span className="flex items-center gap-1" title={`${label} skill ${Math.round(v)}`}>
      <span className="text-[9px] font-bold text-fog">{label}</span>
      <span className="inline-block h-[5px] w-9 overflow-hidden border border-line/70 bg-ink">
        <span className="block h-full transition-all duration-500" style={{ width: `${v}%`, background: col }} />
      </span>
    </span>
  );
  return (
    <span className="flex items-center gap-2">
      {row("M", mech, "#58b7c9")}
      {row("B", body, "#e08f3c")}
      {row("P", paint, "#c96a8a")}
    </span>
  );
}

/* ---------- toasts ---------- */
function ToastItem({ t }: { t: Toast }) {
  const dismiss = useGame((s) => s.dismissToast);
  useEffect(() => {
    const h = setTimeout(() => dismiss(t.id), t.kind === "bad" ? 7000 : 4600);
    return () => clearTimeout(h);
  }, [t.id, t.kind, dismiss]);
  const col = t.kind === "ok" ? "border-l-ok" : t.kind === "bad" ? "border-l-bad" : t.kind === "warn" ? "border-l-warn" : "border-l-cy";
  return (
    <button
      onClick={() => dismiss(t.id)}
      className={`toast-in w-full border border-line2 border-l-[3px] bg-panel2/95 px-3 py-2 text-left text-[12px] leading-snug text-snow shadow-lg backdrop-blur-sm ${col}`}
    >
      {t.text}
    </button>
  );
}
export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute right-3 top-14 z-50 flex w-[330px] flex-col gap-1.5">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto"><ToastItem t={t} /></div>
      ))}
    </div>
  );
}
