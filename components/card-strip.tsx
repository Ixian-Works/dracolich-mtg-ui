// The card strip: the row that shows a card in every list (D94 to D96, issue
// #20). From the left: the count, a plain window on the art, the name over the
// type line, then the mana cost, or a stepper in the cost's place while a deck
// is being edited.
//
// The design's page is `docs/design/components/CardStrip/`.

import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { controlState } from "@/lib/a11y";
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
  /**
   * Peeks at the card: after the pointer has rested on the strip for
   * PEEK_REST_MS (D136), or on a long press.
   */
  onPeek?: () => void;
  /** The peek ends: the pointer has left, or the long press is let go. */
  onPeekEnd?: () => void;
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

/** `quick` in motion.md: how long the pointer rests on a strip before it peeks (D136). */
export const PEEK_REST_MS = 150;

/** Placeholders pulse between 60% and 100% opacity every 1.2 seconds (motion.md). */
export const PULSE_MIN_OPACITY = 0.6;
export const PULSE_PERIOD_MS = 1200;

/**
 * The peek's timing: a pointer that rests for PEEK_REST_MS opens it, and
 * leaving closes it; a long press opens it until it is let go.
 */
function usePeek(onPeek?: () => void, onPeekEnd?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const open = useRef(false);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const start = () => {
    if (open.current) return;
    open.current = true;
    onPeek?.();
  };
  const end = () => {
    clear();
    if (!open.current) return;
    open.current = false;
    onPeekEnd?.();
  };
  // A strip that goes while its peek is open, as when the list scrolls it
  // away or the card is removed, ends the peek too.
  const endRef = useRef(end);
  endRef.current = end;
  useEffect(() => () => endRef.current(), []);
  return {
    hoverIn: () => {
      clear();
      if (onPeek) timer.current = setTimeout(start, PEEK_REST_MS);
    },
    hoverOut: end,
    longPress: start,
    pressOut: end,
  };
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

/** What a View's host node offers for reading its size at once. */
export interface Measurable {
  getBoundingClientRect?: () => { width: number };
  measure?: (callback: (x: number, y: number, width: number) => void) => void;
}

/** Reads a laid-out node's width at once, on the web or on native, and hands it on. */
export function measureNow(node: Measurable | null, onWidth: (width: number) => void): void {
  if (!node) return;
  if (typeof node.getBoundingClientRect === "function") {
    const width = node.getBoundingClientRect().width;
    if (width > 0) onWidth(width);
    return;
  }
  node.measure?.((_x, _y, width) => {
    if (width > 0) onWidth(width);
  });
}

/**
 * Whether the strip is narrower than ART_MIN_STRIP_WIDTH, known before its first
 * paint, so a narrow strip never shows the art window, not for a frame, and a
 * wide one never loses it for a frame (Scytale's read of #76). A layout effect
 * runs after layout and before paint: on the web the node is a DOM element and
 * reports its width there; on native, with the new architecture, `measure`
 * answers in the same pass. `onLayout` follows later changes of width.
 */
function useNarrow() {
  const ref = useRef<View>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => measureNow(ref.current as unknown as Measurable | null, setWidth), []);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return { ref, narrow: width != null && width < ART_MIN_STRIP_WIDTH, onLayout };
}

/** A control's smallest target. */
const TARGET = 44;

export function CardStrip({ card, count, onPress, onPeek, onPeekEnd, stepper, problem, withoutArt = false }: CardStripProps) {
  const shown = toStripCard(card);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const lit = hovered || pressed;
  const { ref: stripRef, narrow, onLayout } = useNarrow();
  const peek = usePeek(onPeek, onPeekEnd);
  const shownCount = count ?? shown.count;
  const symbols = countManaSymbols(shown.manaCost);

  return (
    <View
      ref={stripRef}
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
        onLongPress={onPeek ? peek.longPress : undefined}
        onHoverIn={() => {
          setHovered(true);
          peek.hoverIn();
        }}
        onHoverOut={() => {
          setHovered(false);
          peek.hoverOut();
        }}
        onPressIn={() => setPressed(true)}
        onPressOut={() => {
          setPressed(false);
          peek.pressOut();
        }}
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
    // The art fades in over the empty window's own colour, so nothing shifts (#45).
    <View
      style={{ ...frame, backgroundColor: palette.lair800 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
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
      {...controlState({ disabled })}
      {...(Platform.OS === "web" ? { title: hint } : {})}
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
  const { ref: stripRef, narrow, onLayout } = useNarrow();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(PULSE_MIN_OPACITY, { duration: PULSE_PERIOD_MS / 2 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const bar = (width: `${number}%`, height: number) => (
    <Animated.View testID="strip-placeholder-bar" style={[{ width, height, borderRadius: radii.sm, backgroundColor: palette.lair800 }, pulse]} />
  );

  return (
    <View
      ref={stripRef}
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
