import {
  colorName,
  deckHasCards,
  flatColor,
  identityBorder,
  identityLabel,
  inWubrgOrder,
  letterOn,
  rarityMark,
  RING_WIDTH,
} from "./color-identity";
import { palette } from "./tokens";

/** WCAG 2 contrast ratio between two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("an identity", () => {
  it("is in WUBRG order, once each, with anything else left out", () => {
    expect(inWubrgOrder(["G", "B", "W", "G", "X", "C"])).toEqual(["W", "B", "G"]);
    expect(inWubrgOrder(undefined)).toEqual([]);
  });

  it("reads as one label", () => {
    expect(identityLabel(["B", "U", "W"])).toBe("White, blue, black");
    expect(identityLabel(["R"])).toBe("Red");
    expect(identityLabel([])).toBe("Colorless");
    expect(identityLabel(null)).toBe("Colorless");
  });

  it("names the colorless code too", () => {
    expect(colorName("C")).toBe("Colorless");
    expect(colorName("U")).toBe("Blue");
  });
});

describe("a deck", () => {
  it("has cards by its count, its cards or its commander", () => {
    expect(deckHasCards({})).toBe(false);
    expect(deckHasCards({ card_count: 0, cards: [], commander: [] })).toBe(false);
    expect(deckHasCards({ card_count: 3 })).toBe(true);
    expect(deckHasCards({ cards: [{}] })).toBe(true);
    expect(deckHasCards({ commander: [{}] })).toBe(true);
  });
});

describe("flat black", () => {
  it("always has its ring inside the edge", () => {
    expect(flatColor("B")).toEqual({
      backgroundColor: palette.manaBlack,
      borderWidth: RING_WIDTH,
      borderColor: palette.manaBlackRing,
    });
    expect(flatColor("R")).toEqual({ backgroundColor: palette.manaRed });
    expect(flatColor("C")).toEqual({ backgroundColor: palette.manaColorless });
  });

  it("has a ring of at least 3:1 against the cards and the page", () => {
    expect(contrast(palette.manaBlackRing, palette.lair900)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.manaBlackRing, palette.lair700)).toBeGreaterThanOrEqual(3);
  });
});

describe("a border", () => {
  it("is the colour, gold for several, the fallback for none, and black's ring for black", () => {
    expect(identityBorder(["U"])).toBe(palette.manaBlue);
    expect(identityBorder(["U", "R"])).toBe(palette.hoardGold);
    expect(identityBorder([])).toBe(palette.hairline);
    expect(identityBorder([], palette.edge)).toBe(palette.edge);
    expect(identityBorder(["B"])).toBe(palette.manaBlackRing);
  });
});

describe("the letter on a flat colour", () => {
  // Red's letter measures 4.48:1, short of 4.5 for 12-point text. It is held
  // for the designer's answer on ui#5 and listed here so a change shows.
  const KNOWN_SHORT = ["R"];

  it("reads at 4.5:1 or more on every colour but red", () => {
    for (const code of ["W", "U", "B", "G", "C"]) {
      const { backgroundColor } = flatColor(code);
      expect([code, contrast(letterOn(code), backgroundColor) >= 4.5]).toEqual([code, true]);
    }
    for (const code of KNOWN_SHORT) {
      expect(contrast(letterOn(code), flatColor(code).backgroundColor)).toBeCloseTo(4.48, 2);
    }
  });
});

describe("a rarity", () => {
  it("maps the library's values to a letter and a word", () => {
    expect(rarityMark("common")).toMatchObject({ letter: "C", word: "Common", fill: palette.rarityCommon });
    expect(rarityMark("Uncommon")).toMatchObject({ letter: "U", word: "Uncommon" });
    expect(rarityMark("rare")).toMatchObject({ letter: "R", word: "Rare", fill: palette.rarityRare });
    expect(rarityMark("mythic")).toMatchObject({ letter: "M", word: "Mythic" });
    expect(rarityMark("mythic rare")).toMatchObject({ letter: "M" });
  });

  it("shows special and bonus cards as the neutral mark", () => {
    expect(rarityMark("special")).toEqual({ letter: "S", word: "Special", fill: null, letterColor: palette.bone });
    expect(rarityMark("bonus")).toEqual(rarityMark("special"));
  });

  it("is nothing for a value it doesn't know", () => {
    expect(rarityMark("timeshifted")).toBeNull();
    expect(rarityMark("")).toBeNull();
    expect(rarityMark(undefined)).toBeNull();
  });

  it("has a letter of at least 4.5:1 on its fill", () => {
    for (const rarity of ["common", "uncommon", "rare", "mythic"]) {
      const mark = rarityMark(rarity)!;
      expect([rarity, contrast(mark.letterColor, mark.fill!) >= 4.5]).toEqual([rarity, true]);
    }
  });
});
