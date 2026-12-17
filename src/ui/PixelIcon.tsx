import { GLYPHS, SHORTCUT, type GlyphName } from "./glyphs";

export type { GlyphName };

const cells = (rows: readonly string[], ch: string) =>
  rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === ch ? [`M${x} ${y}h1v1h-1z`] : []))).join("");

export function PixelIcon({ name, className, shortcut }: { name: GlyphName; className?: string; shortcut?: boolean }) {
  const rows = GLYPHS[name];
  const icon = (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} className={className} shapeRendering="crispEdges" aria-hidden="true">
      <path d={cells(rows, "+")} fill="currentColor" opacity={0.22} />
      <path d={cells(rows, "#")} fill="currentColor" />
    </svg>
  );
  if (!shortcut) return icon;
  return (
    <span className="relative inline-block">
      {icon}
      <svg viewBox="0 0 7 7" className="shortcut-badge" shapeRendering="crispEdges" aria-hidden="true">
        <rect width={7} height={7} fill="#010a04" />
        <path d={cells(SHORTCUT, "#")} fill="currentColor" />
      </svg>
    </span>
  );
}
