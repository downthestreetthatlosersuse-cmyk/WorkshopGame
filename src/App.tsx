import { useEffect } from "react";
import GarageScene, { camApi } from "./scene/GarageScene";
import { useGame } from "./game/store";
import { TopBar, JobTicker, StationPopover, PlacementHint, PausedBanner } from "./ui/HUD";
import { CarPanel } from "./ui/CarPanel";
import { CarRail } from "./ui/CarRail";
import { MarketModal } from "./ui/MarketModal";
import { ShopModal } from "./ui/ShopModal";
import { GarageModal } from "./ui/GarageModal";
import { Btn, I, Toasts } from "./ui/Bits";
import { fmt } from "./game/data";

function StartScreen() {
  const started = useGame((s) => s.started);
  const hasSave = useGame((s) => s.hasSave);
  const newGame = useGame((s) => s.newGame);
  const continueGame = useGame((s) => s.continueGame);
  if (started) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-ink">
      <div className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 39px, #8b98a6 39px 40px), repeating-linear-gradient(90deg, transparent 0 39px, #8b98a6 39px 40px)" }} />
      <div className="pop-in relative w-full max-w-[620px] px-6">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-fog">
          <span className="h-px w-8 bg-amber" /> Restoration workshop · 1992
        </div>
        <h1 className="mt-2 font-display text-[54px] font-bold leading-[0.95] tracking-tight text-snow">
          RUST<span className="text-amber2">LINE</span>
        </h1>
        <p className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-fog">
          Buy tired Fuchs 110 hatchbacks and big Meridian 390 sedans off the classifieds and the junkyard rows. Strip, weld, paint and
          rebuild them by hand — then grow from a backyard lock-up into a high-tech restoration hall with a
          crew, a paint booth and a dyno cell.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-px border border-line2 bg-line2 sm:grid-cols-2">
          {[
            ["cart", "Source cars", "Every listing has pros, cons and hidden faults. Junkyard shells are cheap but seized and rotten."],
            ["wrench", "Work the steps", "Inspect → strip → weld → paint → rebuild. Every task needs the right station and hands."],
            ["users", "Scale up", "Hire mechanics, queue jobs in parallel, upgrade stations to lift work quality."],
            ["rep", "Sell high", "List cars and field offers. Certified GTi builds reach collectors."],
          ].map(([icon, title, body]) => (
            <div key={title} className="bg-panel px-3.5 py-3">
              <div className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-widest text-amber2">
                <I n={icon} size={14} /> {title}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-fog">{body}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2.5">
          {hasSave && <Btn onClick={() => continueGame()}>Continue saved workshop</Btn>}
          <Btn kind={hasSave ? "ghost" : "solid"} onClick={() => newGame()}>New workshop · {fmt(3500)}</Btn>
        </div>
        <div className="mt-4 text-[10.5px] uppercase tracking-wider text-fog/70">
          Drag to pan · Wheel to zoom · R rotate view · Space pause · Click cars & stations
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const modal = useGame((s) => s.modal);
  const started = useGame((s) => s.started);
  const placing = useGame((s) => s.placing);

  // simulation loop — 10 ticks per second
  useEffect(() => {
    const h = setInterval(() => useGame.getState().tick(0.1), 100);
    return () => clearInterval(h);
  }, []);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.code === "Space") { e.preventDefault(); s.setSpeed(s.speed === 0 ? 1 : 0); }
      else if (e.key === "r" || e.key === "R") {
        if (s.placing) s.rotatePlacing();
        else camApi.rotate();
      } else if (e.key === "Escape") {
        if (s.placing) s.cancelPlacing();
        else if (s.movingSpot != null) s.selectSpot(null);
        else if (s.layoutMode) s.toggleLayout();
        else if (s.modal) s.openModal(null);
        else if (s.selCar != null) s.selectCar(null);
        else if (s.selStation != null) s.selectStation(null);
      } else if (e.key === "1") s.setSpeed(1);
      else if (e.key === "2") s.setSpeed(2);
      else if (e.key === "3") s.setSpeed(4);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="relative h-full w-full select-none overflow-hidden bg-ink"
      onWheel={(e) => camApi.zoomBy(e.deltaY > 0 ? 0.9 : 1.11)}
    >
      <GarageScene />
      <TopBar />
      <Toasts />
      <PausedBanner />
      <JobTicker />
      <StationPopover />
      <PlacementHint />
      <CarRail />
      <CarPanel />
      {modal === "market" && <MarketModal />}
      {modal === "shop" && <ShopModal />}
      {modal === "garage" && <GarageModal />}
      {!started && <StartScreen />}
      <div className="pointer-events-none absolute bottom-1 left-1/2 z-10 -translate-x-1/2 text-[9px] uppercase tracking-[0.2em] text-fog/40">
        {started && !placing ? "drag pan · wheel zoom · R rotate" : ""}
      </div>
    </div>
  );
}
