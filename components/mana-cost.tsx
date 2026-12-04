// Renders a mana-cost string like "{2}{W}{U}" as a row of symbol icons.
// Falls back to the raw text token while the symbol is loading or on error,
// so a missing symbol never blanks out the card.

import { Image } from "expo-image";
import { Text, View } from "react-native";

import { useSymbol } from "@/lib/queries/symbols";

const SYMBOL_RE = /\{[^}]+\}/g;

interface ManaCostProps {
  cost?: string;
  size?: number;
  // alt text on the wrapping View — useful for screen readers
  accessibilityLabel?: string;
}

export function ManaCost({ cost, size = 14, accessibilityLabel }: ManaCostProps) {
  if (!cost) return null;
  const symbols = cost.match(SYMBOL_RE) ?? [];
  if (symbols.length === 0) return null;

  return (
    <View
      className="flex-row items-center"
      style={{ gap: 2 }}
      accessibilityLabel={accessibilityLabel ?? cost}
    >
      {symbols.map((s, i) => (
        <ManaSymbol key={`${s}-${i}`} symbol={s} size={size} />
      ))}
    </View>
  );
}

interface ManaSymbolProps {
  symbol: string;
  size: number;
  /**
   * Hidden from screen readers, for a symbol whose parent already says what it
   * means, such as a colour identity (components/color-identity.tsx).
   */
  decorative?: boolean;
}

export function ManaSymbol({ symbol, size, decorative = false }: ManaSymbolProps) {
  const { data } = useSymbol(symbol);
  const hidden = decorative
    ? ({ accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", "aria-hidden": true } as const)
    : {};

  if (!data?.svg_uri) {
    // Loading or error → keep the raw token so the cost stays readable
    return (
      <Text className="text-bone-dim text-caption" {...hidden}>{symbol}</Text>
    );
  }

  return (
    <Image
      source={{ uri: data.svg_uri }}
      style={{ width: size, height: size }}
      contentFit="contain"
      cachePolicy="memory-disk"
      {...(decorative ? hidden : { accessibilityLabel: data.plaintext })}
    />
  );
}
