// Deck creation wizard — step 3.
//
// "Look at your finished deck" surface. Renders the deck as a solitaire-
// style by-type pile gallery. Read-only — adds and removes happen on the
// build step. Back returns to the build page; Finish dismisses the
// wizard and lands on the public deck detail page.

import { Ionicons } from "@expo/vector-icons";
import { useCallback, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { DeckCardSheet } from "@/components/deck-card-sheet";
import { DeckPileGrid } from "@/components/deck-pile-grid";
import {
  PageContent,
  WEB_MAX_CONTENT_WIDTH,
} from "@/components/page-content";
import { controlState } from "@/lib/a11y";
import { useAuth } from "@/lib/auth";
import { confirmDialog } from "@/lib/dialogs";
import { showFeedback } from "@/lib/feedback";
import { useDeckById, useDeleteDeck } from "@/lib/queries/decks";
import { palette, tabular } from "@/lib/tokens";

const MOBILE_BREAKPOINT = 768;

const PAGE_PADDING = 24;

export default function DeckReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { width: viewportWidth } = useWindowDimensions();
  const isMobile = viewportWidth < MOBILE_BREAKPOINT;

  const deckQuery = useDeckById(id);
  const deleteDeck = useDeleteDeck();
  const deck = deckQuery.data;
  const isOwner = !!user && !!deck?.user_id && deck.user_id === user.userId;

  // Mobile-only preview state — tap a pile card to open the bottom sheet.
  // Read-only on this screen (no Remove button); edits happen at /build.
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);

  const handleDeleteDeck = useCallback(async () => {
    if (!deck) return;
    const ok = await confirmDialog({
      title: "Delete deck",
      message:
        deck.status === "DRAFT"
          ? `Delete the draft "${deck.name}"? This can't be undone.`
          : `Delete "${deck.name}"? This can't be undone.`,
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;
    const feedback = showFeedback({
      kind: "loading",
      title: "Deleting deck…",
    });
    try {
      await deleteDeck.mutateAsync(deck.id);
      feedback.update({
        kind: "success",
        title: "Deck deleted",
        autoCloseMs: 1200,
      });
      router.replace("/decks?view=mine" as any);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Couldn't delete this deck.";
      feedback.update({
        kind: "error",
        title: "Couldn't delete deck",
        message: msg,
      });
    }
  }, [deck, deleteDeck, router]);

  // Local card count — matches the build page's logic so the badge stays
  // honest when the backend's server-computed count is stale on older
  // entries (see the addCard `MAINBOARD` story in build.tsx).
  const totalCount = useMemo(() => {
    if (!deck) return 0;
    let total = 0;
    for (const c of deck.cards ?? []) total += c.count ?? 1;
    for (const c of deck.commander ?? []) total += c.count ?? 1;
    return total;
  }, [deck]);

  const innerWidth = Math.min(viewportWidth, WEB_MAX_CONTENT_WIDTH) - PAGE_PADDING * 2;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        <PageContent style={{ padding: PAGE_PADDING }}>
          {/* Top bar */}
          <View
            className="mb-6 flex-row items-center"
            style={{ gap: 12 }}
          >
            <Pressable
              onPress={() => router.replace(`/decks/${id}/build` as any)}
              className="rounded-md px-2 py-1 hover:bg-lair-700 active:bg-lair-700"
            >
              <Text className="text-hoard-gold text-body">← Back to build</Text>
            </Pressable>

            <View style={{ flex: 1 }}>
              <Text className="uppercase tracking-wider text-bone-dim text-caption">
                Reviewing
              </Text>
              <Text
                className="text-bone text-label"
                numberOfLines={1}
              >
                {deck?.name ?? "..."}
              </Text>
            </View>

            {isOwner && (
              <Pressable
                onPress={deleteDeck.isPending ? undefined : handleDeleteDeck}
                disabled={deleteDeck.isPending}
                accessibilityRole="button"
                accessibilityLabel="Delete deck"
                {...controlState({ busy: deleteDeck.isPending, disabled: deleteDeck.isPending })}
                className="rounded-md border border-danger/40 px-3 py-2 hover:bg-danger/10 active:bg-danger/20"
                style={{ opacity: deleteDeck.isPending ? 0.5 : 1 }}
              >
                {deleteDeck.isPending ? (
                  <ActivityIndicator size="small" color={palette.danger} />
                ) : (
                  <Ionicons name="trash-outline" size={16} color={palette.danger} />
                )}
              </Pressable>
            )}

            <Pressable
              onPress={() => router.push(`/decks/${id}/finalize` as any)}
              className="rounded-md bg-hoard-gold px-4 py-2 hover:bg-hoard-gold/90 active:bg-hoard-gold/80"
            >
              <Text className="text-lair-900 text-label">Finish</Text>
            </Pressable>
          </View>


          {/* Quick stats strip */}
          {deck && (
            <View
              className="mb-8 flex-row flex-wrap rounded-lg border border-hairline"
              style={{
                backgroundColor: palette.lair800,
                padding: 16,
                gap: 24,
              }}
            >
              <StatPill label="Format" value={deck.format ?? "—"} />
              <StatPill
                label="Cards"
                value={`${totalCount}${totalCount === 1 ? " card" : " cards"}`}
              />
              {deck.colors && deck.colors.length > 0 && (
                <StatPill label="Colors" value={deck.colors.join(" / ")} />
              )}
              {deck.status && (
                <StatPill label="Status" value={deck.status} />
              )}
            </View>
          )}

          {deckQuery.isLoading && !deck && (
            <View className="items-center py-12">
              <ActivityIndicator size="large" color={palette.hoardGold} />
            </View>
          )}

          {deckQuery.error && !deck && (
            <View className="rounded-md bg-danger/20 p-4">
              <Text className="text-danger text-label">
                Couldn&apos;t load deck
              </Text>
              <Text className="mt-1 text-bone text-body">
                {(deckQuery.error as Error).message}
              </Text>
            </View>
          )}

          {deck && (
            <DeckPileGrid
              deck={deck}
              containerWidth={innerWidth}
              // Mobile: tap a card → open preview sheet (read-only).
              // Wide: hover preview already provides the look, so no tap
              // action — keeps the surface fully read-only there.
              onCardPress={isMobile ? setPreviewCardId : undefined}
            />
          )}
        </PageContent>
      </ScrollView>

      {isMobile && (
        <DeckCardSheet
          cardId={previewCardId}
          onClose={() => setPreviewCardId(null)}
        />
      )}
    </View>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="uppercase tracking-wider text-bone-dim text-caption">
        {label}
      </Text>
      <Text style={tabular} className="mt-0.5 text-bone text-label">
        {value}
      </Text>
    </View>
  );
}
