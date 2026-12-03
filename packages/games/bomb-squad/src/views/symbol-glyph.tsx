import type { WireColor } from "../modules/wire";
import type { SymbolId } from "../modules/keypad";

/** Every symbol the UI can draw: the keypad set plus the extra shapes used to mark mixer vials. */
export type GlyphId = SymbolId | "circle" | "square" | "ring" | "hex";

export const KEYPAD_SYMBOL_NAME: Record<SymbolId, string> = {
  star: "Star",
  moon: "Moon",
  tri: "Triangle",
  diamond: "Diamond",
  spade: "Spade",
  cross: "Cross",
};

/**
 * Shape used to mark a mixer vial next to its colour name, so a vial never relies on colour alone.
 * It is derived from the public vial colour only, so Defuser and Expert always agree on it.
 */
export const VIAL_GLYPH: Record<WireColor, GlyphId> = {
  blue: "tri",
  red: "circle",
  yellow: "square",
  green: "diamond",
  white: "ring",
};

/** Inner geometry of one glyph on a 100x100 canvas; callers wrap it in their own `<svg>`. */
export function GlyphShape({ id }: { id: GlyphId }) {
  switch (id) {
    case "star":
      return <polygon points="50,6 62,38 95,38 68,58 78,92 50,72 22,92 32,58 5,38 38,38" />;
    case "moon":
      return <path d="M66 8A44 44 0 1 0 66 92A36 36 0 1 1 66 8Z" />;
    case "diamond":
      return <polygon points="50,5 88,50 50,95 12,50" />;
    case "spade":
      return (
        <path d="M50 6C30 34 9 44 13 64c4 16 25 17 33 6l-6 24h20l-6-24c8 11 29 10 33-6 4-20-17-30-37-58z" />
      );
    case "tri":
      return <polygon points="50,8 94,90 6,90" />;
    case "circle":
      return <circle cx="50" cy="50" r="42" />;
    case "square":
      return <rect x="10" y="10" width="80" height="80" rx="6" />;
    case "hex":
      return <polygon points="50,6 88,28 88,72 50,94 12,72 12,28" />;
    case "ring":
      return <path fillRule="evenodd" d="M50 6a44 44 0 1 0 .01 0zM50 28a22 22 0 1 1-.01 0z" />;
    case "cross":
      return <path d="M38 6h24v32h32v24H62v32H38V62H6V38h32z" />;
  }
}

/** A standalone decorative glyph; its meaning is always spelled out in text beside it. */
export function SymbolGlyph({ id, className = "sym" }: { id: GlyphId; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <GlyphShape id={id} />
    </svg>
  );
}
