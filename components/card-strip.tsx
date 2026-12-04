// The card strip: the row that shows a card in every list (D94 to D96, issue
// #20). From the left: the count, a plain window on the art, the name over the
// type line, then the mana cost, or a stepper in the cost's place while a deck
// is being edited.
//
// The design's page is `docs/design/components/CardStrip/`.

import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, Platform, Pressable, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { countManaSymbols, ManaCost } from "@/components/mana-cost";
import type { CardDto } from "@/lib/queries/cards";
import type { DeckCardDto } from "@/lib/queries/decks";
import { palette, radii, space, strip, tabular } from "@/lib/tokens";

/** What a strip shows of a card, from a library card or a deck's card. */
export interface StripCard {
  id: string;
  name: string;
  typeLine?: string;
  manaCost?: string;
  /** The art alone, never the full card image (D96). */
  artCrop?: string;
  count?: number;
}

/** A deck's card carries `card_id`; a library card doesn't. */
function isDeckCard(card: CardDto | DeckCardDto): card is DeckCardDto {
  return "card_id" in card;
}

export function toStripCard(card: CardDto | DeckCardDto): StripCard {
  if (isDeckCard(card)) {
    return {
      id: card.card_id,
      name: card.name,
      typeLine: card.type_line,
      manaCost: card.mana_cost,
      artCrop: card.image_uri?.art_crop,
      count: card.count,
    };
  }
  return {
    id: card.id,
    name: card.name,
    typeLine: card.default_face?.full_type,
    manaCost: card.default_face?.gameplay_property?.mana_cost,
    artCrop: card.default_art?.image_uris?.art_crop,
  };
}

/** The stepper that takes the cost's place while a deck is being edited (D95). */
export interface StripStepper {
  onAdd: () => void;
  onRemove: () => void;
  /**
   * Set when the format allows no more copies: the plus stops, and this says
   * why, such as "A commander deck holds one of each card."
   */
  addBlockedReason?: string;
}

interface CardStripProps {
  card: CardDto | DeckCardDto;
  /** Shown at the left. A deck's card brings its own; a search result has none. */
  count?: number;
  /** Tap: opens the card. */
  onPress?: () => void;
  /** Hover on the web, or a long press: peeks at the card. */
  onPeek?: () => void;
  /** While the deck is being edited. */
  stepper?: StripStepper;
  /**
   * The rule this card breaks, in full words. It replaces the type line, and
   * is the problem icon's accessible description too.
   */
  problem?: string;
  /**
   * No art window, as in the 320-point rail (D108). A strip narrower than
   * ART_MIN_STRIP_WIDTH drops it by itself.
   */
  withoutArt?: boolean;
}

/** Up to five symbols to a row; over ten, smaller symbols (D94). */
const COST_PER_ROW = 5;
const COST_SIZE = 16;
const COST_SIZE_LONG = 12;

/** The name and type line never get narrower than this (D94). */
const WORDS_MIN_WIDTH = 84;

/**
 * A strip narrower than this has no art window, whatever its right side holds,
 * so the name and type line keep their 84 points (D94, amended for #20).
 */
export const ART_MIN_STRIP_WIDTH = 312;

/** The strip's own width, once laid out; until then the art window is kept. */
function useNarrow() {
  const [width, setWidth] = useState<number | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return { narrow: width != null && width < ART_MIN_STRIP_WIDTH, onLayout };
}

/** A control's smallest target. */
const TARGET = 44;

export function CardStrip({ card, count, onPress, onPeek, stepper, problem, withoutArt = false }: CardStripProps) {
  const shown = toStripCard(card);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const lit = hovered || pressed;
  const { narrow, onLayout } = useNarrow();
  const shownCount = count ?? shown.count;
  const symbols = countManaSymbols(shown.manaCost);

  return (
    <View
      testID="card-strip"
      onLayout={onLayout}
      className="flex-row items-center rounded-md"
      style={{
        height: strip.height,
        backgroundColor: lit ? palette.lair600 : palette.lair700,
        paddingRight: stepper ? 0 : space[3],
      }}
    >
      <Pressable
        onPress={onPress}
        onLongPress={onPeek}
        onHoverIn={() => {
          setHovered(true);
          onPeek?.();
        }}
        onHoverOut={() => setHovered(false)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={stripLabel(shown, shownCount, problem)}
        className="flex-1 flex-row items-center self-stretch"
        style={{ paddingLeft: space[2], gap: space[3] }}
      >
        {shownCount != null && (
          <Text className="text-bone text-label" style={[tabular, { minWidth: 12, textAlign: "center" }]}>
            {shownCount}
          </Text>
        )}

        {!withoutArt && !narrow && <ArtWindow uri={shown.artCrop} />}

        <View className="flex-1" style={{ minWidth: WORDS_MIN_WIDTH }}>
          <Text className="text-bone text-label" numberOfLines={1} ellipsizeMode="tail">
            {shown.name}
          </Text>
          {problem ? (
            <View className="flex-row items-center" style={{ gap: space[1] }}>
              <View accessible accessibilityRole="image" accessibilityLabel={problem} testID="strip-problem-icon">
                <Ionicons name="alert-circle-outline" size={12} color={palette.danger} />
              </View>
              <Text className="flex-1 text-danger text-caption" numberOfLines={1} ellipsizeMode="tail">
                {problem}
              </Text>
            </View>
          ) : (
            shown.typeLine && (
              <Text className="text-bone-dim text-caption" numberOfLines={1} ellipsizeMode="tail">
                {shown.typeLine}
              </Text>
            )
          )}
        </View>

        {!stepper && (
          <ManaCost
            cost={shown.manaCost}
            size={symbols > COST_PER_ROW * 2 ? COST_SIZE_LONG : COST_SIZE}
            maxPerRow={COST_PER_ROW}
          />
        )}
      </Pressable>

      {stepper && <Stepper name={shown.name} stepper={stepper} />}
    </View>
  );
}

/** What a screen reader says for the strip's main button. */
function stripLabel(card: StripCard, count: number | undefined, problem: string | undefined): string {
  const parts = [count != null ? `${count} ${card.name}` : card.name];
  if (problem) parts.push(problem);
  else if (card.typeLine) parts.push(card.typeLine);
  return parts.join(", ");
}

/** The art crop, or an empty window of the same size when there is none (D96). */
function ArtWindow({ uri }: { uri?: string }) {
  const frame = { width: strip.artWidth, height: strip.artHeight, borderRadius: radii.sm, overflow: "hidden" as const };
  if (!uri) {
    return (
      <View
        testID="strip-art-empty"
        style={{ ...frame, backgroundColor: palette.lair800, borderWidth: 1, borderColor: palette.hairline }}
      />
    );
  }
  return (
    <View style={frame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image
        testID="strip-art"
        source={{ uri }}
        style={{ flex: 1 }}
        contentFit="cover"
        transition={150}
        cachePolicy="memory-disk"
        accessible={false}
      />
    </View>
  );
}

function Stepper({ name, stepper }: { name: string; stepper: StripStepper }) {
  const blocked = !!stepper.addBlockedReason;
  return (
    <View className="flex-row items-center">
      <StepButton label={`Remove one ${name}`} glyph="remove" onPress={stepper.onRemove} />
      <StepButton
        label={`Add one ${name}`}
        glyph="add"
        onPress={stepper.onAdd}
        disabled={blocked}
        hint={stepper.addBlockedReason}
      />
    </View>
  );
}

function StepButton({
  label,
  glyph,
  onPress,
  disabled = false,
  hint,
}: {
  label: string;
  glyph: "add" | "remove";
  onPress: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      {...(Platform.OS === "web" ? { "aria-disabled": disabled, title: hint } : {})}
      className="items-center justify-center"
      style={{ width: TARGET, height: TARGET }}
    >
      <Ionicons name={glyph} size={20} color={disabled ? palette.boneFaint : palette.boneDim} />
    </Pressable>
  );
}

/**
 * A strip's shape while its card loads: the strip, an empty art window and two
 * bars, 60 and 40 percent wide. Only the bars pulse (D106).
 */
export function CardStripPlaceholder({ withoutArt = false }: { withoutArt?: boolean }) {
  const reduceMotion = useReducedMotion();
  const { narrow, onLayout } = useNarrow();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const bar = (width: `${number}%`, height: number) => (
    <Animated.View style={[{ width, height, borderRadius: radii.sm, backgroundColor: palette.lair800 }, pulse]} />
  );

  return (
    <View
      testID="card-strip-placeholder"
      onLayout={onLayout}
      className="flex-row items-center rounded-md"
      style={{ height: strip.height, backgroundColor: palette.lair700, paddingLeft: space[2], paddingRight: space[3], gap: space[3] }}
    >
      {!withoutArt && !narrow && <ArtWindow />}
      <View style={{ flex: 1, gap: space[2] }}>
        {bar("60%", 12)}
        {bar("40%", 10)}
      </View>
    </View>
  );
}
