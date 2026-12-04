// A card's rarity: a small square in the rarity's colour with its letter, and
// the word beside it where there is room (D93 in docs/design/decisions.md,
// Ixian-Works/dracolich-mtg-ui#5). The letter means the colour is never the
// only thing that tells two rarities apart.

import { Text, View } from "react-native";

import { RING_WIDTH, rarityMark } from "@/lib/color-identity";
import { palette, radii } from "@/lib/tokens";

/** The mark's side in points. */
export const RARITY_MARK_SIZE = 16;

interface RarityMarkProps {
  rarity?: string | null;
  /** The word beside the mark. Without it, the word is the mark's label. */
  withWord?: boolean;
}

export function RarityMark({ rarity, withWord = false }: RarityMarkProps) {
  const mark = rarityMark(rarity);
  if (!mark) return null;

  const square = (
    <View
      style={{
        width: RARITY_MARK_SIZE,
        height: RARITY_MARK_SIZE,
        borderRadius: radii.sm,
        alignItems: "center",
        justifyContent: "center",
        ...(mark.fill
          ? { backgroundColor: mark.fill }
          : { borderWidth: RING_WIDTH, borderColor: palette.bone }),
      }}
    >
      <Text className="text-caption" style={{ color: mark.letterColor }}>
        {mark.letter}
      </Text>
    </View>
  );

  return (
    <View
      accessible
      accessibilityRole={withWord ? "text" : "image"}
      accessibilityLabel={mark.word}
      className="flex-row items-center"
      style={{ gap: 6 }}
    >
      {square}
      {withWord && <Text className="text-bone-dim text-caption">{mark.word}</Text>}
    </View>
  );
}
