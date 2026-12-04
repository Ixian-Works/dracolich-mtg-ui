// A virtualised list of card strips, with sticky group headers (issue #45,
// D105, D106). Only the strips near the screen exist. Scrolling is the
// platform's own, and nothing animates as it comes into view.
//
// The deck page (#21) and the builders (#22, #23) build their lists on this.

import { type ReactElement, useCallback, useMemo, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  SectionList,
  StyleSheet,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";

import { CardStrip, CardStripPlaceholder, toStripCard } from "@/components/card-strip";
import { GroupHeader, type ListSurface, SURFACE_COLOR } from "@/components/group-header";
import { GUTTER, STRIP_GAP, groupOffsets, stuckGroup } from "@/lib/card-layout";
import type { CardDto } from "@/lib/queries/cards";
import type { DeckCardDto } from "@/lib/queries/decks";
import { useScrollToTop } from "@/lib/scroll-to-top";
import { strip } from "@/lib/tokens";

export type ListCard = CardDto | DeckCardDto;

export interface CardGroup {
  key: string;
  /** The header's words, such as "Creatures". */
  title: string;
  cards: ListCard[];
}

/** How many strip placeholders show while a list loads. */
export const PLACEHOLDER_STRIPS = 8;

interface CardListProps {
  /** Cards under group headers. */
  groups?: CardGroup[];
  /** Cards with no headers. Used when `groups` isn't given. */
  cards?: ListCard[];
  /** Shows strip placeholders in place of the cards (D106). */
  loading?: boolean;
  /** Read by a screen reader for the placeholders. */
  loadingLabel?: string;
  placeholderCount?: number;
  surface?: ListSurface;
  /** Side padding of every strip and header. */
  gutter?: number;
  onCardPress?: (card: ListCard) => void;
  /** Draws one card, in place of a plain strip, for a stepper or a problem. */
  renderStrip?: (card: ListCard) => ReactElement;
  /** What scrolls above the first group: the page's own header. */
  header?: ReactElement;
  /** Shown when there are no cards and nothing is loading. */
  empty?: ReactElement;
  footer?: ReactElement;
  onEndReached?: () => void;
  /** The navigation address whose item, pressed again, brings this list to its top. */
  scrollToTopHref?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement<RefreshControlProps>;
}

/** The top padding of a content style: `paddingTop`, else `paddingVertical`, else `padding`. */
export function topPadding(style: StyleProp<ViewStyle>): number {
  const flat = StyleSheet.flatten(style) ?? {};
  const value = flat.paddingTop ?? flat.paddingVertical ?? flat.padding ?? 0;
  return typeof value === "number" ? value : 0;
}

export function CardList({
  groups,
  cards,
  loading = false,
  loadingLabel = "Loading cards",
  placeholderCount = PLACEHOLDER_STRIPS,
  surface = "page",
  gutter = GUTTER,
  onCardPress,
  renderStrip,
  header,
  empty,
  footer,
  onEndReached,
  scrollToTopHref,
  contentContainerStyle,
  refreshControl,
}: CardListProps) {
  const ref = useRef<SectionList<ListCard, CardGroup>>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [stuck, setStuck] = useState<string | null>(null);

  const sections = useMemo(() => {
    const shown: CardGroup[] = groups ?? (cards?.length ? [{ key: "all", title: "", cards }] : []);
    return shown.filter((g) => g.cards.length > 0).map((g) => ({ ...g, data: g.cards }));
  }, [groups, cards]);
  const headed = !!groups;

  // The groups start below the content's own top padding and the page header.
  const top = topPadding(contentContainerStyle) + headerHeight;
  const offsets = useMemo(
    () => (headed ? groupOffsets(top, sections.map((s) => ({ key: s.key, count: s.data.length })), strip.height) : []),
    [headed, top, sections],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!headed) return;
    const next = stuckGroup(offsets, e.nativeEvent.contentOffset.y);
    if (next !== stuck) setStuck(next);
  };

  const toTop = useCallback(() => {
    ref.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true });
  }, []);
  useScrollToTop(scrollToTopHref, toTop);

  const placeholders = (
    <View accessible accessibilityLabel={loadingLabel}>
      {Array.from({ length: placeholderCount }, (_, i) => (
        <View key={i} testID="strip-placeholder-row" style={{ paddingHorizontal: gutter, marginBottom: STRIP_GAP }}>
          <CardStripPlaceholder />
        </View>
      ))}
    </View>
  );

  return (
    <SectionList
      ref={ref}
      sections={loading ? [] : sections}
      keyExtractor={(card, index) => `${toStripCard(card).id}-${index}`}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: gutter, marginBottom: STRIP_GAP }}>
          {renderStrip ? renderStrip(item) : <CardStrip card={item} onPress={onCardPress ? () => onCardPress(item) : undefined} />}
        </View>
      )}
      renderSectionHeader={({ section }) =>
        headed ? (
          <GroupHeader title={section.title} count={section.data.length} surface={surface} stuck={section.key === stuck} gutter={gutter} />
        ) : null
      }
      stickySectionHeadersEnabled={headed}
      ListHeaderComponent={
        header ? <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>{header}</View> : null
      }
      ListEmptyComponent={loading ? placeholders : (empty ?? null)}
      ListFooterComponent={footer ?? null}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      onScroll={onScroll}
      scrollEventThrottle={16}
      initialNumToRender={12}
      windowSize={7}
      removeClippedSubviews
      refreshControl={refreshControl}
      style={{ flex: 1, backgroundColor: SURFACE_COLOR[surface] }}
      contentContainerStyle={contentContainerStyle}
    />
  );
}
