// A virtualised grid of card faces (issue #45, D106). The columns share the
// width and a face follows its column, `space-4` apart: three columns on a
// phone, and on a wide screen as many as fit at `card-md` or wider. Only the
// rows near the screen exist, and nothing animates as it comes into view.
//
// The deck page (#21), the builders (#22, #23) and card search (#27) build
// their grids on this.

import { Image } from "expo-image";
import { type ReactElement, useCallback, useRef, useState } from "react";
import {
  FlatList,
  type LayoutChangeEvent,
  PixelRatio,
  Pressable,
  type StyleProp,
  View,
  type ViewStyle,
  useWindowDimensions,
} from "react-native";

import { toStripCard } from "@/components/card-strip";
import type { ListCard } from "@/components/card-list";
import {
  CARD_ASPECT,
  CARD_RADIUS_SHARE,
  type FaceImageUris,
  GRID_GAP,
  GUTTER,
  faceImageFor,
  gridShape,
} from "@/lib/card-layout";
import { useScrollToTop } from "@/lib/scroll-to-top";
import { palette } from "@/lib/tokens";

/** The window width from which the app is "wide", as in components/nav-shell.tsx. */
const WIDE = 768;

/** `quick` in motion.md: an image fades in over its placeholder. */
export const IMAGE_FADE_MS = 150;

/** How many face placeholders show while a grid loads. */
export const PLACEHOLDER_FACES = 12;

function faceUris(card: ListCard): FaceImageUris | undefined {
  return "card_id" in card ? card.image_uri : card.default_art?.image_uris;
}

/** One face: a 63:88 box on `lair-700`, the card's image fading in over it. */
export function CardFace({
  card,
  width,
  onPress,
}: {
  card?: ListCard;
  width: number;
  onPress?: () => void;
}) {
  const uri = card ? faceImageFor(faceUris(card), width, PixelRatio.get()) : undefined;
  const box = {
    width,
    height: width / CARD_ASPECT,
    borderRadius: width * CARD_RADIUS_SHARE,
    backgroundColor: palette.lair700,
    overflow: "hidden" as const,
  };
  if (!card) return <View testID="face-placeholder" style={box} />;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={toStripCard(card).name}
      testID="card-face"
      style={box}
    >
      {uri && (
        <Image
          testID="card-face-image"
          source={{ uri }}
          style={{ flex: 1 }}
          contentFit="cover"
          transition={IMAGE_FADE_MS}
          cachePolicy="memory-disk"
          accessible={false}
        />
      )}
    </Pressable>
  );
}

interface CardGridProps {
  cards: ListCard[];
  loading?: boolean;
  loadingLabel?: string;
  placeholderCount?: number;
  onCardPress?: (card: ListCard) => void;
  header?: ReactElement;
  empty?: ReactElement;
  footer?: ReactElement;
  onEndReached?: () => void;
  /** The navigation address whose item, pressed again, brings this grid to its top. */
  scrollToTopHref?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function CardGrid({
  cards,
  loading = false,
  loadingLabel = "Loading cards",
  placeholderCount = PLACEHOLDER_FACES,
  onCardPress,
  header,
  empty,
  footer,
  onEndReached,
  scrollToTopHref,
  contentContainerStyle,
}: CardGridProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [measured, setMeasured] = useState<number | null>(null);
  const room = (measured ?? windowWidth) - 2 * GUTTER;
  const { columns, faceWidth } = gridShape(room, windowWidth >= WIDE);
  const ref = useRef<FlatList<ListCard | null>>(null);

  const toTop = useCallback(() => ref.current?.scrollToOffset({ offset: 0, animated: true }), []);
  useScrollToTop(scrollToTopHref, toTop);

  const rowHeight = faceWidth / CARD_ASPECT + GRID_GAP;
  const data: (ListCard | null)[] = loading ? Array.from({ length: placeholderCount }, () => null) : cards;

  return (
    <FlatList
      ref={ref}
      // A FlatList can't change its number of columns, so a new number is a new list.
      key={columns}
      data={data}
      numColumns={columns}
      keyExtractor={(card, index) => (card ? `${toStripCard(card).id}-${index}` : `placeholder-${index}`)}
      renderItem={({ item }) => (
        <View style={{ marginBottom: GRID_GAP }}>
          <CardFace card={item ?? undefined} width={faceWidth} onPress={item && onCardPress ? () => onCardPress(item) : undefined} />
        </View>
      )}
      getItemLayout={(_, row) => ({ length: rowHeight, offset: rowHeight * row, index: row })}
      columnWrapperStyle={columns > 1 ? { gap: GRID_GAP } : undefined}
      onLayout={(e: LayoutChangeEvent) => setMeasured(Math.floor(e.nativeEvent.layout.width))}
      ListHeaderComponent={header ?? null}
      ListEmptyComponent={loading ? null : (empty ?? null)}
      ListFooterComponent={footer ?? null}
      accessibilityLabel={loading ? loadingLabel : undefined}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      initialNumToRender={columns * 4}
      windowSize={7}
      removeClippedSubviews
      style={{ flex: 1 }}
      contentContainerStyle={[{ paddingHorizontal: GUTTER }, contentContainerStyle]}
    />
  );
}
