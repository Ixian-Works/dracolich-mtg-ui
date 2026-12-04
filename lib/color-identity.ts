// Colour identity and rarity: the one place the interface turns a colour letter
// or a rarity into something drawn (Ixian-Works/dracolich-mtg-ui#5, D90 to D93
// in docs/design/decisions.md). Every value comes from lib/tokens.js.
//
// A colour is never shown by colour alone. The mana symbols carry a glyph
// (components/color-identity.tsx), a flat colour on a bar or a swatch carries
// its letter, and flat black always has its ring, because `manaBlack` itself is
// 1.2:1 against the cards it sits on.

import { palette } from "./tokens";

export type ColorCode = "W" | "U" | "B" | "R" | "G";

/** The game's own order. An identity is always drawn in it. */
export const WUBRG: readonly ColorCode[] = ["W", "U", "B", "R", "G"];

export const COLOR_NAMES: Readonly<Record<ColorCode, string>> = {
  W: "White",
  U: "Blue",
  B: "Black",
  R: "Red",
  G: "Green",
};

/** In the game's spelling, as the app's screens write "Favorites" (D92). */
export const COLORLESS = "Colorless";

const FILLS: Readonly<Record<ColorCode, string>> = {
  W: palette.manaWhite,
  U: palette.manaBlue,
  B: palette.manaBlack,
  R: palette.manaRed,
  G: palette.manaGreen,
};

/** Points of ring inside the edge: `manaBlackRing` on flat black (D91), `bone` on a special card's mark (D93). */
export const RING_WIDTH = 1.5;

const isColor = (code: string): code is ColorCode => (WUBRG as readonly string[]).includes(code);

/** The colours among `colors`, once each, in WUBRG order. Anything else is left out. */
export function inWubrgOrder(colors?: readonly string[] | null): ColorCode[] {
  const present = new Set((colors ?? []).filter(isColor));
  return WUBRG.filter((code) => present.has(code));
}

/** A colour's name, "Colorless" for `C`, or the code itself for anything else. */
export function colorName(code: string): string {
  if (isColor(code)) return COLOR_NAMES[code];
  return code === "C" ? COLORLESS : code;
}

/**
 * Sorts colour codes for a chart: WUBRG, then colourless, then anything else
 * as it came. A share bar keeps the game's order, not the order of size.
 */
export function byColorOrder(a: string, b: string): number {
  const order = [...WUBRG, "C"] as readonly string[];
  const rank = (code: string) => (order.includes(code) ? order.indexOf(code) : order.length);
  return rank(a) - rank(b);
}

/** What a screen reader hears for an identity: "White, blue, black", or "Colorless". */
export function identityLabel(colors?: readonly string[] | null): string {
  const names = inWubrgOrder(colors).map((code, i) => (i === 0 ? COLOR_NAMES[code] : COLOR_NAMES[code].toLowerCase()));
  return names.length > 0 ? names.join(", ") : COLORLESS;
}

/**
 * A shape filled with one colour: its fill, and for black the ring inside its
 * edge. React Native draws a border inside the box, so the shape keeps its size.
 */
export function flatColor(code: string): { backgroundColor: string; borderWidth?: number; borderColor?: string } {
  if (code === "B") return { backgroundColor: palette.manaBlack, borderWidth: RING_WIDTH, borderColor: palette.manaBlackRing };
  if (isColor(code)) return { backgroundColor: FILLS[code] };
  return { backgroundColor: palette.manaColorless };
}

/** The letter on a flat colour: `bone` on black, `lair900` on every other. */
export const letterOn = (code: string): string => (code === "B" ? palette.bone : palette.lair900);

/**
 * A card's or a deck's border in its colours: one colour is that colour, more
 * than one is gold, none is `none`. A border is too thin for a ring inside it,
 * so black's is drawn in its ring colour.
 */
export function identityBorder(colors?: readonly string[] | null, none: string = palette.hairline): string {
  const codes = inWubrgOrder(colors);
  if (codes.length === 0) return none;
  if (codes.length > 1) return palette.hoardGold;
  return codes[0] === "B" ? palette.manaBlackRing : FILLS[codes[0]];
}

/**
 * Whether a deck holds any card. A deck with cards and no colours is
 * colourless; a deck with no cards has no identity to show (D92).
 */
export function deckHasCards(deck: { card_count?: number; cards?: readonly unknown[]; commander?: readonly unknown[] }): boolean {
  return (deck.card_count ?? 0) > 0 || (deck.cards?.length ?? 0) > 0 || (deck.commander?.length ?? 0) > 0;
}

// ---------- Rarity (D93) ----------

export interface RarityMark {
  /** C, U, R, M, or S for special and bonus cards. */
  letter: string;
  /** Beside the mark, or its accessibility label where there is no room. */
  word: string;
  /** The mark's fill, or null for the neutral mark, which has a ring instead. */
  fill: string | null;
  letterColor: string;
}

const RARITIES: Readonly<Record<string, RarityMark>> = {
  common: { letter: "C", word: "Common", fill: palette.rarityCommon, letterColor: palette.lair900 },
  uncommon: { letter: "U", word: "Uncommon", fill: palette.rarityUncommon, letterColor: palette.lair900 },
  rare: { letter: "R", word: "Rare", fill: palette.rarityRare, letterColor: palette.lair900 },
  mythic: { letter: "M", word: "Mythic", fill: palette.rarityMythic, letterColor: palette.lair900 },
  special: { letter: "S", word: "Special", fill: null, letterColor: palette.bone },
};

/** The library's rarity as a mark, or null for a value it doesn't know. */
export function rarityMark(rarity?: string | null): RarityMark | null {
  const key = rarity?.trim().toLowerCase();
  if (!key) return null;
  if (key === "mythic rare") return RARITIES.mythic;
  if (key === "bonus") return RARITIES.special;
  return RARITIES[key] ?? null;
}
