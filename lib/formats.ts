// The deck formats and their names, as deck-builder spells the codes.

export interface FormatOption {
  code: string;
  label: string;
}

/** Offered first when a deck is made. The rest sit behind "More formats". */
export const POPULAR_FORMATS: FormatOption[] = [
  { code: "COMMANDER", label: "Commander" },
  { code: "STANDARD", label: "Standard" },
  { code: "MODERN", label: "Modern" },
  { code: "PAUPER", label: "Pauper" },
  { code: "LEGACY", label: "Legacy" },
];

export const OTHER_FORMATS: FormatOption[] = [
  { code: "PIONEER", label: "Pioneer" },
  { code: "VINTAGE", label: "Vintage" },
  { code: "BRAWL", label: "Brawl" },
  { code: "STANDARD_BRAWL", label: "Standard Brawl" },
  { code: "HISTORIC_BRAWL", label: "Historic Brawl" },
  { code: "PAUPER_COMMANDER", label: "Pauper Commander" },
  { code: "HISTORIC", label: "Historic" },
  { code: "ALCHEMY", label: "Alchemy" },
  { code: "EXPLORER", label: "Explorer" },
  { code: "TIMELESS", label: "Timeless" },
  { code: "PENNY", label: "Penny" },
  { code: "GLADIATOR", label: "Gladiator" },
  { code: "OATHBREAKER", label: "Oathbreaker" },
  { code: "DUEL", label: "Duel Commander" },
  { code: "OLDSCHOOL", label: "Old School" },
  { code: "PREMODERN", label: "Premodern" },
  { code: "FUTURE", label: "Future Standard" },
  { code: "PRE_DH", label: "Pre-DH" },
];

const ALL_FORMATS = [...POPULAR_FORMATS, ...OTHER_FORMATS];

/** The formats deck-builder checks rules for (its FormatRuleSetRegistry). */
const CHECKED = ["COMMANDER", "STANDARD", "MODERN", "PIONEER", "PAUPER"];
export const CHECKED_FORMATS = ALL_FORMATS.filter((f) => CHECKED.includes(f.code));
export const UNCHECKED_FORMATS = ALL_FORMATS.filter((f) => !CHECKED.includes(f.code));

/** "Pauper Commander" for PAUPER_COMMANDER, or undefined for a code that isn't a format. */
export function formatLabel(code: string | undefined): string | undefined {
  return ALL_FORMATS.find((f) => f.code === code)?.label;
}

/**
 * How many cards a finished deck has: exactly 100 in Commander, at least 60 in
 * the 60-card formats. Null for a format whose rules aren't checked.
 */
export function targetDeckSize(format?: string): number | null {
  switch (format) {
    case "COMMANDER":
      return 100;
    case "STANDARD":
    case "MODERN":
    case "PIONEER":
    case "PAUPER":
      return 60;
    default:
      return null;
  }
}
