// Decks: the player's own decks and everyone's public decks, as two views of
// one screen.
//
// The view, the sort and the format are in the address, so on the web a
// filtered view can be shared and the back button undoes a change. With no view in the address
// it opens on My decks when the player has a deck, and on Browse otherwise.
//
// A guest's decks are the ones this device remembers (lib/guest-store.ts), under
// "On this device". With none, a signed-out visitor opens on Browse.

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { DeckGrid, DeckGridPlaceholders } from "@/components/deck-grid";
import { DeckTile } from "@/components/deck-tile";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { GuestNotice } from "@/components/guest-notice";
import { Chip } from "@/components/filter-chips";
import { ViewTabs } from "@/components/view-tabs";
import { toggleState } from "@/lib/a11y";
import { useAuth } from "@/lib/auth";
import { DECKS, GUEST, deckCount } from "@/lib/copy";
import { CHECKED_FORMATS, UNCHECKED_FORMATS, formatLabel, targetDeckSize, type FormatOption } from "@/lib/formats";
import { useGuestDecks } from "@/lib/guest-decks";
import { useBrowseDecks, useMyDeckPages, type BrowseSort, type DeckDto } from "@/lib/queries/decks";
import { palette, tabular } from "@/lib/tokens";

type DecksView = "mine" | "browse";

const VIEWS = [
  { key: "mine", label: DECKS.mine },
  { key: "browse", label: DECKS.browse },
] as const;

const SORTS = [
  { key: "popular", label: "Popular" },
  { key: "newest", label: "Newest" },
] as const;

export default function DecksScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ view?: string; sort?: string; format?: string }>();
  const { user, loading: authLoading } = useAuth();
  const signedOut = !authLoading && !user;
  const guest = useGuestDecks();

  const format = formatLabel(params.format) ? params.format : undefined;
  const sort: BrowseSort = params.sort === "newest" ? "newest" : "popular";

  // Read whole even under a format: it says which formats the player has, and
  // whether there is a deck to open on.
  const allMine = useMyDeckPages();
  const hasNone = allMine.data?.pages[0]?.totalElements === 0;
  const asked = params.view === "mine" || params.view === "browse" ? params.view : undefined;
  const view: DecksView = asked ?? ((signedOut ? guest.loaded && guest.decks.length === 0 : hasNone) ? "browse" : "mine");

  const myFormat = useMyDeckPages({ format, enabled: view === "mine" && !!format });
  const browse = useBrowseDecks({ sort, format, enabled: view === "browse" });
  const query = view === "browse" ? browse : format ? myFormat : allMine;

  const guestView = view === "mine" && signedOut;
  const decks = useMemo(() => {
    if (guestView) return guest.decks;
    // A deck can move between two page reads and come twice.
    const byId = new Map<string, DeckDto>();
    for (const page of query.data?.pages ?? []) for (const deck of page.content) byId.set(deck.id, deck);
    return [...byId.values()];
  }, [query.data, guestView, guest.decks]);
  const total = guestView ? guest.decks.length : query.data?.pages[0]?.totalElements;

  const myFormats = useMemo(() => {
    const held = new Set(allMine.data?.pages.flatMap((page) => page.content.map((deck) => deck.format)));
    return [...CHECKED_FORMATS, ...UNCHECKED_FORMATS].filter((f) => held.has(f.code));
  }, [allMine.data]);

  // On the web a change is a new address, so Back returns to the one before. A
  // phone has no address to share, and Back there leaves Decks, so it changes
  // in place.
  const go = (change: { view?: DecksView; sort?: BrowseSort; format?: string }) => {
    const next = { view, sort, format, ...change };
    if (Platform.OS !== "web") {
      router.setParams({ view: next.view, sort: next.view === "browse" ? next.sort : undefined, format: next.format });
      return;
    }
    const query = new URLSearchParams({ view: next.view });
    if (next.view === "browse") query.set("sort", next.sort);
    if (next.format) query.set("format", next.format);
    router.push(`/decks?${query}` as any);
  };
  const start = () => router.push("/decks/new" as any);

  const waiting = guestView ? !guest.loaded : query.isPending;
  const count = !waiting && total !== undefined ? deckCount(total) : "";
  useEffect(() => {
    // The line's live region speaks on the web and Android. iOS has none.
    if (Platform.OS === "ios" && count) AccessibilityInfo.announceForAccessibility(count);
  }, [count, view, sort, format]);

  let face: React.ReactElement | null = null;
  if (guestView && guest.loaded && decks.length === 0) {
    face = (
      <Message text={GUEST.empty}>
        <PrimaryButton label={DECKS.start} onPress={start} />
        <SecondaryButton label={DECKS.signIn} onPress={() => router.push("/login?reason=decks" as any)} />
      </Message>
    );
  } else if (waiting) {
    face =
      view === "mine" ? (
        <DeckGridPlaceholders count={6} label="Loading your decks" />
      ) : (
        <DeckGridPlaceholders count={8} label="Loading decks" />
      );
  } else if (!guestView && query.isError && decks.length === 0) {
    face = (
      <Message text={view === "mine" ? DECKS.mineFailed : DECKS.browseFailed}>
        <SecondaryButton label={DECKS.retry} onPress={() => query.refetch()} />
      </Message>
    );
  } else if (decks.length === 0) {
    const name = formatLabel(format);
    face =
      view === "browse" || name ? (
        <Message text={`No ${view === "browse" ? "public " : ""}${name ? `${name} ` : ""}decks yet.`}>
          <PrimaryButton label={DECKS.start} onPress={start} />
        </Message>
      ) : (
        <Message text={DECKS.mineEmpty}>
          <PrimaryButton label={DECKS.start} onPress={start} />
          <SecondaryButton label={DECKS.browseDecks} onPress={() => go({ view: "browse", format: undefined })} />
        </Message>
      );
  }

  const header = (
    <View className="pb-4 pt-6" style={{ gap: 16 }}>
      <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
        <Text className="text-bone text-title" accessibilityRole="header">
          {DECKS.title}
        </Text>
        <PrimaryButton label={DECKS.newDeck} icon="add" onPress={start} />
      </View>
      <View style={{ maxWidth: 420 }}>
        <ViewTabs tabs={VIEWS} current={view} onChange={(next) => go({ view: next, format: undefined })} />
      </View>
      {view === "browse" && (
        <>
          <View className="flex-row" style={{ gap: 8 }}>
            {SORTS.map(({ key, label }) => (
              <SortButton key={key} label={label} selected={key === sort} onPress={() => go({ sort: key })} />
            ))}
          </View>
          <FormatChips
            formats={CHECKED_FORMATS}
            more={UNCHECKED_FORMATS}
            current={format}
            onChange={(next) => go({ format: next })}
          />
        </>
      )}
      {view === "mine" && !signedOut && (myFormats.length > 1 || format) && (
        <FormatChips formats={myFormats} current={format} onChange={(next) => go({ format: next })} />
      )}
      {guestView && decks.length > 0 && (
        <View style={{ gap: 12 }}>
          <Text className="text-bone text-heading" accessibilityRole="header">
            {GUEST.onThisDevice}
          </Text>
          <GuestNotice several={decks.length > 1} />
        </View>
      )}
      <Text className="text-bone-dim text-caption" style={tabular} accessibilityLiveRegion="polite">
        {count}
      </Text>
    </View>
  );

  return (
    <DeckGrid
      list={`${user?.userId ?? ""} ${view} ${view === "browse" ? sort : ""} ${format ?? ""}`}
      decks={decks}
      header={header}
      face={face}
      footer={
        !guestView && decks.length > 0 && query.isFetchNextPageError ? (
          <Message text={DECKS.moreFailed}>
            <SecondaryButton label={DECKS.retry} onPress={() => query.fetchNextPage()} />
          </Message>
        ) : null
      }
      renderBox={(deck, width, remember) => (
        <DeckTile
          deck={deck}
          width={width}
          onPress={() => {
            remember();
            // A draft of one's own goes on where it was left.
            const building = view === "mine" && (deck.status === "DRAFT" || (guestView && !deck.status));
            router.push(`/decks/${deck.id}${building ? "/build" : ""}` as any);
          }}
          footer={view === "mine" ? <OwnDeckMarks deck={deck} /> : <FavoriteToggle deck={deck} />}
        />
      )}
      onEndReached={() => {
        // After a failure the next page waits for Retry.
        if (!guestView && query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError) query.fetchNextPage();
      }}
      refreshing={!guestView && query.isRefetching && !query.isFetchingNextPage}
      onRefresh={() => (guestView ? guest.refetch() : query.refetch())}
    />
  );
}

function SortButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sort by ${label.toLowerCase()}`}
      {...toggleState(selected)}
      onPress={selected ? undefined : onPress}
      className="items-center justify-center rounded-md border px-4"
      style={{
        minHeight: 44,
        borderColor: selected ? palette.soulfire : palette.edge,
        backgroundColor: selected ? palette.lair700 : "transparent",
      }}
    >
      <Text className={selected ? "text-bone text-label" : "text-bone-dim text-label"}>{label}</Text>
    </Pressable>
  );
}

/** "All", then `formats`, then "More" for the rest. Open from the start when the choice is in the rest. */
function FormatChips({
  formats,
  more = [],
  current,
  onChange,
}: {
  formats: FormatOption[];
  more?: FormatOption[];
  current: string | undefined;
  onChange: (format: string | undefined) => void;
}) {
  const [opened, setOpened] = useState(false);
  const open = opened || more.some((f) => f.code === current);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      <Chip label="All" selected={!current} onPress={() => current && onChange(undefined)} />
      {(open ? [...formats, ...more] : formats).map((f) => (
        <Chip
          key={f.code}
          label={f.label}
          selected={f.code === current}
          onPress={() => f.code !== current && onChange(f.code)}
        />
      ))}
      {!open && more.length > 0 && <Chip label="More" selected={false} onPress={() => setOpened(true)} />}
    </ScrollView>
  );
}

/** "67 of 100" for a draft, or "Draft" in a format with no known size. */
function draftProgress(deck: DeckDto): string {
  const size = targetDeckSize(deck.format);
  if (size === null || deck.card_count === undefined) return "Draft";
  // The sideboard and the maybe board don't count toward the deck.
  return `${deck.card_count - (deck.sideboard_count ?? 0) - (deck.maybeboard_count ?? 0)} of ${size}`;
}

/** What tells a player's own decks apart: a draft's progress, and who can open it. */
function OwnDeckMarks({ deck }: { deck: DeckDto }) {
  const access =
    deck.visibility === "PRIVATE"
      ? ({ icon: "lock-closed-outline", label: "Private" } as const)
      : deck.visibility === "UNLISTED"
        ? ({ icon: "link-outline", label: "Unlisted" } as const)
        : null;
  return (
    <View className="items-end">
      {deck.status === "DRAFT" && (
        <Text className="text-bone-dim text-caption" style={tabular}>
          {draftProgress(deck)}
        </Text>
      )}
      {access && (
        <View className="flex-row items-center" style={{ gap: 4 }}>
          <Ionicons name={access.icon} size={12} color={palette.boneDim} />
          <Text className="text-bone-dim text-caption">{access.label}</Text>
        </View>
      )}
    </View>
  );
}

function Message({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <View className="pt-2" style={{ gap: 16 }}>
      <Text className="text-bone-dim text-body-lg">{text}</Text>
      <View className="flex-row flex-wrap" style={{ gap: 12 }}>
        {children}
      </View>
    </View>
  );
}
