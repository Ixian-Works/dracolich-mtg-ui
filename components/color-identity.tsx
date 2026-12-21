// A colour identity: its mana symbols in WUBRG order, read by a screen reader
// as one image with one label, such as "White, blue, black" (D90 to D92 in
// docs/design/decisions.md, Ixian-Works/dracolich-mtg-ui#5).
//
// The symbols are the library's own (`/symbols`), loaded and cached as for a
// mana cost. Nothing about a colour is drawn here by hand.

import { View } from "react-native";

import { ManaSymbol } from "@/components/mana-cost";
import { COLORLESS, identityLabel, inWubrgOrder } from "@/lib/color-identity";

/** 16 in a strip, 20 in a header or on a control, 12 only beside words (D90). */
export type IdentitySize = 12 | 16 | 20;

interface ColorIdentityProps {
  colors?: readonly string[] | null;
  size: IdentitySize;
  /**
   * Whether the deck or card has any card at all. With cards and no colours
   * the identity is colourless and shows `{C}`; with no cards there is nothing
   * to show (D92).
   */
  hasCards: boolean;
}

export function ColorIdentity({ colors, size, hasCards }: ColorIdentityProps) {
  const codes = inWubrgOrder(colors);
  if (codes.length === 0 && !hasCards) return null;
  const symbols = codes.length > 0 ? codes.map((code) => `{${code}}`) : ["{C}"];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={codes.length > 0 ? identityLabel(codes) : COLORLESS}
      className="flex-row items-center"
      style={{ gap: size >= 20 ? 4 : 2 }}
    >
      {symbols.map((symbol) => (
        <ManaSymbol key={symbol} symbol={symbol} size={size} decorative />
      ))}
    </View>
  );
}
