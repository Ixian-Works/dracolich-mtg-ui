// A virtualised grid of deck boxes that loads further pages as it scrolls.
//
// The shared grid of Ixian-Works/dracolich-mtg-ui#45 replaces the FlatList in
// here, and #28 replaces the box (components/deck-tile.tsx).

import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Platform, RefreshControl, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";

import { WEB_MAX_CONTENT_WIDTH } from "@/components/page-content";
import type { DeckDto } from "@/lib/queries/decks";
import { palette } from "@/lib/tokens";

const MARGIN = 24;
const GAP = 16;
/** Two columns on a phone 360 wide: 148 + 16 + 148 (D82). */
const MIN_BOX = 148;
const IDEAL_BOX = 180;
/** The strip under the cover: its margin and its height (components/deck-tile.tsx). */
const STRIP = 4 + 44;

/**
 * The width between the margins. Guessed from the window, then measured: on the
 * web a scrollbar takes some of it.
 */
function useRoom() {
  const { width } = useWindowDimensions();
  const guess = (Platform.OS === "web" ? Math.min(width, WEB_MAX_CONTENT_WIDTH) : width) - MARGIN * 2;
  const [measured, setMeasured] = useState<number | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setMeasured(Math.floor(e.nativeEvent.layout.width));
  return { room: measured ?? guess, onLayout };
}

/** How many boxes fit in a row this wide, and how wide each one is. */
export function deckColumns(room: number): { columns: number; boxWidth: number } {
  const least = room >= MIN_BOX * 2 + GAP ? 2 : 1;
  const columns = Math.max(least, Math.floor((room + GAP) / (IDEAL_BOX + GAP)));
  return { columns, boxWidth: Math.min(220, Math.floor((room - GAP * (columns - 1)) / columns)) };
}

// Opening a deck unmounts the screen, so the place in the list is kept here. It
// is for the list it was taken from, and is used once.
let leftAt: { list: string; offset: number } | null = null;

interface DeckGridProps {
  /** Names the list: its view, sort and format. */
  list: string;
  decks: DeckDto[];
  /** Draws one box at this width. Calls `open` before leaving for the deck. */
  renderBox: (deck: DeckDto, width: number, open: () => void) => React.ReactElement;
  header: React.ReactElement;
  /** What shows in place of the boxes: placeholders, an empty or an error face. */
  face: React.ReactElement | null;
  footer: React.ReactElement | null;
  onEndReached: () => void;
  refreshing: boolean;
  onRefresh: () => void;
}

export function DeckGrid({
  list,
  decks,
  renderBox,
  header,
  face,
  footer,
  onEndReached,
  refreshing,
  onRefresh,
}: DeckGridProps) {
  const { room, onLayout } = useRoom();
  const { columns, boxWidth } = deckColumns(room);
  const ref = useRef<FlatList<DeckDto>>(null);
  const offset = useRef(0);
  const viewport = useRef(0);

  const remember = useCallback(() => {
    leftAt = { list, offset: offset.current };
  }, [list]);

  // Another list in the same grid starts at its top.
  const shown = useRef(list);
  useEffect(() => {
    if (shown.current === list) return;
    shown.current = list;
    ref.current?.scrollToOffset({ offset: 0, animated: false });
  }, [list]);

  // Once the list is tall enough to hold the place, go back to it.
  const restore = (_: number, height: number) => {
    if (leftAt?.list !== list || decks.length === 0) return;
    if (height < leftAt.offset + viewport.current) return;
    ref.current?.scrollToOffset({ offset: leftAt.offset, animated: false });
    leftAt = null;
  };

  return (
    <FlatList
      ref={ref}
      // A FlatList can't change its number of columns, so a new number is a new list.
      key={columns}
      className="flex-1"
      data={face ? [] : decks}
      numColumns={columns}
      keyExtractor={(deck) => deck.id}
      // The gap under a row is the box's own, so one column has it too:
      // columnWrapperStyle is only for several.
      renderItem={({ item }) => <View style={{ marginBottom: GAP }}>{renderBox(item, boxWidth, remember)}</View>}
      getItemLayout={(_, row) => {
        const length = (boxWidth * 88) / 63 + STRIP + GAP;
        return { length, offset: length * row, index: row };
      }}
      columnWrapperStyle={columns > 1 ? { gap: GAP } : undefined}
      ListHeaderComponent={<View onLayout={onLayout}>{header}</View>}
      ListEmptyComponent={face}
      ListFooterComponent={footer}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      onScroll={(e) => {
        offset.current = e.nativeEvent.contentOffset.y;
      }}
      onLayout={(e) => {
        viewport.current = e.nativeEvent.layout.height;
      }}
      onContentSizeChange={restore}
      scrollEventThrottle={64}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={{
        width: "100%",
        maxWidth: Platform.OS === "web" ? WEB_MAX_CONTENT_WIDTH : undefined,
        alignSelf: "center",
        paddingHorizontal: MARGIN,
        paddingBottom: 64,
      }}
    />
  );
}

/** Grey boxes in the grid's own shape, read as one thing. */
export function DeckGridPlaceholders({ count, label }: { count: number; label: string }) {
  const { room, onLayout } = useRoom();
  const { boxWidth } = deckColumns(room);
  return (
    <View accessible accessibilityLabel={label} onLayout={onLayout} className="flex-row flex-wrap" style={{ gap: GAP }}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{ width: boxWidth, aspectRatio: 63 / 88, borderRadius: 16, backgroundColor: palette.lair700 }}
        />
      ))}
    </View>
  );
}
