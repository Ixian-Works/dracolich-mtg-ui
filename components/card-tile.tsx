// Single-card visualization. Atomic unit reused across:
// - Card carousel (mode="carousel"): full card-shaped, image-first
// - Search results / deck contents (mode="list"): the card strip (components/card-strip.tsx)
//
// Tolerant of missing fields — falls back to a text-only card if no image art
// is available, so the search seed-state never crashes the UI.

import { Image } from "expo-image";
import { Platform, Pressable, Text, View } from "react-native";

import { CardStrip } from "@/components/card-strip";
import { ManaCost } from "@/components/mana-cost";
import type { CardDto } from "@/lib/queries/cards";
import { alpha, legacy, palette, radii } from "@/lib/tokens";

// Standard MTG card aspect ratio: 63mm × 88mm
const CARD_ASPECT = 63 / 88;

interface CardTileProps {
  card: CardDto;
  mode: "carousel" | "list";
  onPress?: () => void;
  // Carousel-mode width (height is derived from aspect ratio)
  width?: number;
}

export function CardTile({ card, mode, onPress, width = 240 }: CardTileProps) {
  if (mode === "carousel") {
    return <CarouselTile card={card} onPress={onPress} width={width} />;
  }
  return (
    <View className="mb-2">
      <CardStrip card={card} onPress={onPress} />
    </View>
  );
}

// ---------- Carousel mode ----------
//
// Shows the card image full-size with the MTG card aspect ratio.
// Name + cost overlay at the bottom of the image (Pokemon-TCG-Pocket style).
// Border tinted with the card's color identity for a subtle MTG flavor.

function CarouselTile({
  card,
  onPress,
  width,
}: {
  card: CardDto;
  onPress?: () => void;
  width: number;
}) {
  const imageUri =
    card.default_art?.image_uris?.normal ??
    card.default_art?.image_uris?.large ??
    card.default_art?.image_uris?.small;

  const accent = colorIdentityAccent(
    card.default_face?.gameplay_property?.color_identity
  );
  const manaCost = card.default_face?.gameplay_property?.mana_cost;

  const rarity = card.default_art?.rarity;

  return (
    <Pressable
      onPress={onPress}
      style={{
        width,
        // Subtle mystical halo around every card. The CardCarousel layers a
        // stronger gold glow on the active card on top of this baseline.
        shadowColor: palette.soulfire,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        ...(Platform.OS === "web"
          ? ({ boxShadow: `0 0 18px ${alpha(palette.soulfire, 0.25)}` } as object)
          : {}),
      }}
    >
      <View
        style={{
          aspectRatio: CARD_ASPECT,
          borderWidth: 2,
          borderColor: accent,
          borderRadius: 16,
          overflow: "hidden",
          // Inner surface for the fallback path — image-loaded path is
          // covered by the <Image> below.
          backgroundColor: palette.lair800,
        }}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={{ flex: 1 }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        ) : (
          // Fallback when no art — shows a styled "card back" with the name
          <View className="flex-1 items-center justify-center bg-lair-700 p-4">
            <Text
              className="text-center text-bone text-label"
              numberOfLines={3}
            >
              {card.name}
            </Text>
            {manaCost && (
              <View className="mt-2">
                <ManaCost cost={manaCost} size={16} />
              </View>
            )}
          </View>
        )}

        {/* Rarity indicator — small dot in the bottom-right corner.
            Common omitted (no dot) so common cards don't carry noise. */}
        {rarity && rarity !== "common" && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              bottom: 6,
              right: 6,
              width: 8,
              height: 8,
              borderRadius: radii.full,
              backgroundColor: rarityColor(rarity),
              borderWidth: 1,
              borderColor: alpha(palette.black, 0.5),
            }}
          />
        )}
      </View>
    </Pressable>
  );
}

// Rarity pip colors — match the MTG community convention (silver/gold/orange).
function rarityColor(rarity: string): string {
  switch (rarity.toLowerCase()) {
    case "uncommon":
      return palette.rarityUncommon;
    case "rare":
      return palette.rarityRare;
    case "mythic":
    case "mythic rare":
      return palette.rarityMythic;
    case "special":
      return palette.soulfire;
    case "bonus":
      return legacy.rarityBonus;
    default:
      return palette.rarityCommon;
  }
}

// ---------- Color identity accent ----------
//
// Returns a hex color for the border based on the card's color identity:
// - Single color: the corresponding MTG color
// - Multi-color: gold (accent) — same convention MTG uses for its gold cards
// - Colorless / no identity: neutral border color

function colorIdentityAccent(colors?: string[]): string {
  if (!colors || colors.length === 0) return palette.hairline; // border (colorless)
  if (colors.length > 1) return palette.hoardGold; // accent (gold for multi-color)

  // tailwind tokens (mirrors tailwind.config.js → mtg.*)
  switch (colors[0]) {
    case "W":
      return palette.manaWhite;
    case "U":
      return palette.manaBlue;
    case "B":
      return palette.manaBlack;
    case "R":
      return palette.manaRed;
    case "G":
      return palette.manaGreen;
    default:
      return palette.hairline;
  }
}
