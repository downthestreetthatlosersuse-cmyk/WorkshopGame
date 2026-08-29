import type { BodyId, ModelId } from "../game/types";

/* Pixel-art top view sprites — one cell per voxel column, matching the 3D models.
   Chars: b body · w glass · g grille · h headlight · t taillight · m mirror
           k wheel · s sunroof · x GTi stripe · d roof · e roof rail · o open bed
           r rust-prone                                                                    */

const FUCHS_HATCH = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbwwwwwwbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".xrbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbssssbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbrx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  ".bbwwwwwwwwbb.",
  ".bbwwwwwwwwbb.",
  "k.bbbbbbbbbb.k",
  "k.bbtbbbbtbb.k",
  ".bbbbbbbbbbbb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

const FUCHS_ESTATE = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbwwwwwwbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".xbbbbbbbbbbx.",
  ".xbbbbssssbbx.",
  ".xbebbbbbebx.",
  ".xbbwwwwwwbbx.",
  ".xbbwwwwwwbbx.",
  ".xbbwwwwwwbbx.",
  ".xbbwwwwwwbbx.",
  ".xbebbbbbebx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  "k.bbbbbbbbbb.k",
  ".bbwwwwwwwwbb.",
  ".btbbbbbbbbtb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

const MERIDIAN_SEDAN = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbbbbbbbbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".brbbbbbbbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbssssbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbbbbbbbbb.",
  ".bbbbbbbbbbbb.",
  ".bbbbbbbbbrbb.",
  ".bbbbbbbbbbbb.",
  ".bbwwwwwwwwbb.",
  "k.bbbbbbbbbb.k",
  "k.bbtbbbbtbb.k",
  ".bbbbbbbbbbbb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

const MERIDIAN_WAGON = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbbbbbbbbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".bbbbddddbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbbbbbbrbb.",
  ".bbwwwwwwwwbb.",
  "k.bbbbbbbbbb.k",
  "k.bbtbbbbtbb.k",
  ".bbbbbbbbbbbb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

const MERIDIAN_UTE = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbbbbbbbbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".bbbbddddbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbwwwwbbbb.",
  ".bbbbddddbbbb.",
  ".bbbbbbbbbbbb.",
  ".bboooooooobb.",
  "k.bboooooobb.k",
  "k.bboooooobb.k",
  ".bboooooooobb.",
  ".bboooooooobb.",
  ".bboooooooobb.",
  ".bttbbbbbbttb.",
  "..bbbbbbbbbb..",
];

/* Corsaro Sprint — low, wide, raked fastback coupe. Big rear glass. */
const CORSARO_COUPE = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbwwwwwwbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".xbbbbbbbbbbx.",
  ".xbbbbssssbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbbbbbbbbbx.",
  ".xbbwwwwwwbbx.",
  ".xbbwwwwwwbbx.",
  ".xbbwwwwwwbbx.",
  "k.xbwwwwwwbx.k",
  "k.bbtbbbbtbb.k",
  ".bbbbbbbbbbbb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

/* Corsaro Spider — open cockpit (o), folded soft top stacked behind the seats (f). */
const CORSARO_SPIDER = [
  "....bbbbbb....",
  "...bbbbbbbb...",
  "..bhbbbbbbhb..",
  ".bbbbggggbbbb.",
  "k.bbwwwwwwbb.k",
  "k.bbwwwwwwbb.k",
  "m.bbbbbbbbbb.m",
  ".xbbwwwwwwbbx.",
  ".xbboooooobbx.",
  ".xbboooooobbx.",
  ".xbboooooobbx.",
  ".xbboooooobbx.",
  ".xbbffffffbbx.",
  ".xbbffffffbbx.",
  ".xbbbbbbbbbbx.",
  "k.bbbbbbbbbb.k",
  "k.bbtbbbbtbb.k",
  ".bbbbbbbbbbbb.",
  "..bbbbbbbbbb..",
  "...bbbbbbbb...",
];

const GRIDS: Record<BodyId, string[]> = {
  hatch: FUCHS_HATCH,
  estate: FUCHS_ESTATE,
  sedan: MERIDIAN_SEDAN,
  wagon: MERIDIAN_WAGON,
  ute: MERIDIAN_UTE,
  coupe: CORSARO_COUPE,
  spider: CORSARO_SPIDER,
};

const RUST2 = new Set(["7,2", "3,14", "10,9", "5,17", "11,11", "2,16", "7,19"]);

export function CarTop({ color, alloys, sunroof, gti, rust = 0.3, size = 58, model = "fuchs", body = "hatch" }: {
  color: string; alloys: boolean; sunroof: boolean; gti: boolean; rust?: number; size?: number;
  model?: ModelId; body?: BodyId;
}) {
  const grid = GRIDS[body] ?? (model === "meridian" ? MERIDIAN_SEDAN : FUCHS_HATCH);
  const cols = 14;
  const rows = grid.length;
  const cell = (ch: string, r: number, c: number): string | null => {
    switch (ch) {
      case ".": return null;
      case "w": return "#20262c";
      case "g": return "#22262b";
      case "h": return "#e8e3c8";
      case "t": return "#8c1f1a";
      case "m": return "#1d2126";
      case "o": return "#2a2620";
      case "e": return "#14161a";
      case "k": return alloys ? "#454b52" : "#17191c";
      case "s": return sunroof ? "#1a2026" : color;
      case "x": return gti ? (model === "corsaro" ? "#c9a227" : "#a3271d") : color;
      case "d": return gti ? "#23252a" : color;
      case "f": return "#23252a";
      case "r": {
        if (rust > 0.42) return "#6b3f22";
        if (rust > 0.22 && RUST2.has(`${c},${r}`)) return "#7a4522";
        return color;
      }
      default: return color;
    }
  };

  return (
    <svg
      width={size}
      height={(size * rows) / cols}
      viewBox={`0 0 ${cols} ${rows}`}
      shapeRendering="crispEdges"
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
    >
      {grid.map((row, r) =>
        row.split("").map((ch, c) => {
          const fill = cell(ch, r, c);
          if (!fill) return null;
          return <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill={fill} />;
        }),
      )}
    </svg>
  );
}
