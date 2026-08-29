import type { ModelId } from "../game/types";

/* Pixel-art top view sprites — one cell per voxel column, matching the 3D models.
   Chars: b body · w glass · g grille · h headlight · t taillight · m mirror
          k wheel · s sunroof · x GTi stripe · d vinyl roof · r rust-prone   */

const FUCHS_GRID = [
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

const MERIDIAN_GRID = [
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

const RUST2 = new Set(["7,2", "3,14", "10,9", "5,17", "11,11", "2,16", "7,19"]);

export function CarTop({ color, alloys, sunroof, gti, rust = 0.3, size = 58, model = "fuchs" }: {
  color: string; alloys: boolean; sunroof: boolean; gti: boolean; rust?: number; size?: number; model?: ModelId;
}) {
  const grid = model === "meridian" ? MERIDIAN_GRID : FUCHS_GRID;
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
      case "k": return alloys ? "#454b52" : "#17191c";
      case "s": return sunroof ? "#1a2026" : color;
      case "x": return gti ? "#a3271d" : color;
      case "d": return gti && model === "meridian" ? "#23252a" : color;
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
