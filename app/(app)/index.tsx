// Dashboard / landing page.
//
// Layout — modelled after the v0 design exploration:
//   wide (≥1024px): three-column grid.
//     left 2 cols → "Your recent decks" + "Popular decks" sections,
//                   each rendering DeckTile in a wrapping grid.
//     right 1 col → side rail: Card of the Day + Stats panel.
//   medium (768-1023px): same content, but the side rail drops below the
//                         deck sections (single column).
//   narrow (<768px): everything stacks vertically.
//
// Data sources are all real backend endpoints (no mocks):
//   - "Your recent decks" → GET /decks/ (auth-only; hidden for anon visitors)
//   - "Popular decks"     → GET /decks/popular
//   - "Card of the day"   → GET /cards search sorted by release_date DESC, first hit.
//                            Stable across page reloads on the same day (no
//                            randomness — we get the same newest card until
//                            the next card sync ships, which is fine for a
//                            "spotlight" pattern).
//   - Stats panel         → counts derived from the queries above (deck count,
//                            commander count, favorites total).

import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { DeckTile } from "@/components/deck-tile";
import { FavoriteToggle } from "@/components/favorite-toggle";
import { PageContent } from "@/components/page-content";
import { useAuth } from "@/lib/auth";
import { GUEST } from "@/lib/copy";
import { useGuestDecks } from "@/lib/guest-decks";
import { useNewestCards, type CardDto } from "@/lib/queries/cards";
import {
  useMyDecks,
  usePopularDecks,
  type DeckDto,
} from "@/lib/queries/decks";
import { alpha, palette, tabular } from "@/lib/tokens";

const DECK_TILE_WIDTH = 180;
const WIDE_BREAKPOINT = 1024;
const TABLET_BREAKPOINT = 768;

export default function Dashboard() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const isTablet = width >= TABLET_BREAKPOINT;

  // Dashboard only shows finished decks in "Your recent decks". Drafts
  // (wizards the user exited without finalizing) are in My decks, with their
  // progress, so they don't clutter the recents rail.
  const router = useRouter();
  const guestDeck = useGuestDecks().decks[0];
  const myDecks = useMyDecks({ size: 6, status: "READY_TO_PLAY" });
  const popularDecks = usePopularDecks({ size: 6 });
  const featuredCardQuery = useNewestCards(1);
  const featuredCard = featuredCardQuery.data?.content?.[0];

  return (
    <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 64 }}>
      {/* Page-level horizontal padding so content doesn't kiss the viewport
          edge on mobile. PageContent itself caps the column width on web
          but doesn't add gutters; we add them here. */}
      <PageContent style={{ paddingHorizontal: 24 }}>
        {/* A guest's newest deck, above the introduction. */}
        {guestDeck && (
          <View className="pt-8" style={{ gap: 12 }}>
            <Text className="text-bone text-subheading" accessibilityRole="header">
              {GUEST.continueBuilding}
            </Text>
            <DeckTile
              deck={guestDeck}
              width={DECK_TILE_WIDTH}
              onPress={() => router.push(`/decks/${guestDeck.id}/build` as any)}
            />
          </View>
        )}

        {/* ---------- Hero ---------- */}
        <View className="pt-8" style={{ gap: 12 }}>
          {/* {!isTablet && <BrandMark size={56} />} */}
          <Hero username={user?.username} viewportWidth={width} />
          <Text className="text-bone-dim text-body-lg">
            {user
              ? "What are we building today?"
              : "Build, analyze, and refine your Magic: The Gathering decks with AI assistance."}
          </Text>
        </View>

        {/* ---------- Quick actions ---------- */}
        <View
          className="mt-8 flex-row"
          style={{ gap: 16, flexWrap: isTablet ? "nowrap" : "wrap" }}
        >
          <QuickActionCard
            href="/decks/new"
            icon="add-circle-outline"
            title="New deck"
            description="Start a deck from scratch"
            variant="primary"
            wide={isTablet}
          />
          <QuickActionCard
            href="/cards"
            icon="library-outline"
            title="Explore cards"
            description="Browse the full library"
            variant="default"
            wide={isTablet}
          />
          <QuickActionCard
            href="/decks?view=browse"
            icon="layers-outline"
            title="Browse decks"
            description="Find community inspiration"
            variant="default"
            wide={isTablet}
          />
        </View>

        {/* ---------- Main grid ---------- */}
        <View
          className="mt-10 flex-row"
          style={{ gap: 32, flexWrap: isWide ? "nowrap" : "wrap" }}
        >
          {/* Left column — deck sections */}
          <View style={{ flexGrow: 1, flexBasis: isWide ? 0 : "100%" }}>
            {user && (
              <Section
                icon="time-outline"
                iconColor={palette.soulfire}
                title="Your recent decks"
                href="/decks?view=mine"
                linkLabel="See all"
              >
                <DeckGrid
                  decks={myDecks.data?.content ?? []}
                  loading={myDecks.isLoading}
                  emptyHint="You haven't built any decks yet. Tap “New deck” above to start."
                  tileWidth={DECK_TILE_WIDTH}
                />
              </Section>
            )}
            <Section
              icon="trending-up"
              iconColor={palette.hoardGold}
              title="Popular decks"
              href="/decks?view=browse&sort=popular"
              linkLabel="See all"
              spacingTop={user ? 32 : 0}
            >
              <DeckGrid
                decks={popularDecks.data?.content ?? []}
                loading={popularDecks.isLoading}
                emptyHint="Popular decks will appear here as the community grows."
                tileWidth={DECK_TILE_WIDTH}
              />
            </Section>
          </View>

          {/* Right column — side rail with featured card + stats */}
          <View
            style={{
              flexShrink: 0,
              width: isWide ? 320 : "100%",
              gap: 24,
            }}
          >
            <CardOfTheDay card={featuredCard} loading={featuredCardQuery.isLoading} />
            {user && (
              <StatsPanel
                deckCount={myDecks.data?.totalElements ?? 0}
                commanderCount={
                  myDecks.data?.content?.filter(
                    (d) => d.format === "COMMANDER"
                  ).length ?? 0
                }
                favoritesTotal={
                  myDecks.data?.content?.reduce(
                    (sum, d) => sum + (d.favorites_count ?? 0),
                    0
                  ) ?? 0
                }
              />
            )}
          </View>
        </View>
      </PageContent>
    </ScrollView>
  );
}

// ---------- Hero with v0-style purple-glow + primary username ----------
//
// Font scales with viewport so the long anonymous string "Welcome to
// Dracolich" (19 chars in Cinzel Bold) still fits on one line at iPhone
// widths. The signed-in version is split across two Text nodes inside a
// flex-row, so a long username can wrap to its own line gracefully — the
// "Welcome," half stays short and doesn't need to shrink as aggressively.

function Hero({
  username,
  viewportWidth,
}: {
  username?: string;
  viewportWidth: number;
}) {
  // The string has to fit a phone on one line, so the display style steps down.
  const display =
    viewportWidth >= 1024 ? "text-hero" : viewportWidth >= 768 ? "text-title" : "text-heading";

  const glow =
    Platform.OS === "web"
      ? ({ textShadow: `0 0 24px ${alpha(palette.soulfire, 0.55)}` } as object)
      : null;

  if (username) {
    return (
      <View className="flex-row flex-wrap items-baseline" style={{ gap: 12 }}>
        <Text
          className={`text-soulfire ${display}`}
          style={glow}
        >
          Welcome,
        </Text>
        <Text className="text-bone text-name">{username}</Text>
      </View>
    );
  }
  return (
    <Text
      className={`text-soulfire ${display}`}
      numberOfLines={1}
      adjustsFontSizeToFit
      style={glow}
    >
      Welcome to Dracolich
    </Text>
  );
}

// ---------- Quick action ----------

function QuickActionCard({
  href,
  icon,
  title,
  description,
  variant,
  wide,
}: {
  href: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  description: string;
  variant: "primary" | "default" | "glow";
  wide: boolean;
}) {
  const isPrimary = variant === "primary";
  const isGlow = variant === "glow";

  // Per-platform glow on the AI / glow tile so it reads as "special".
  const glowStyle = isGlow
    ? {
        shadowColor: palette.hoardGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
        ...(Platform.OS === "web"
          ? ({ boxShadow: `0 0 24px ${alpha(palette.hoardGold, 0.35)}` } as object)
          : {}),
      }
    : {};

  const bgClass = isPrimary
    ? "bg-soulfire"
    : "bg-lair-700/60 border border-hairline";
  const titleColor = isPrimary ? "text-white" : "text-bone";
  const descColor = isPrimary ? "text-white/80" : "text-bone-dim";
  const iconColor = isPrimary ? palette.white : isGlow ? palette.hoardGold : palette.soulfire;

  return (
    <Link href={href as any} asChild>
      <Pressable
        className={`flex-row items-center rounded-lg p-4 ${bgClass}`}
        // Flat single style object — expo-router <Link asChild> forwards the
        // child style through and React DOM rejects style arrays as
        // CSSStyleDeclaration indices.
        style={{
          flexBasis: wide ? 0 : "100%",
          flexGrow: 1,
          gap: 14,
          ...glowStyle,
        }}
      >
        <View
          className={`items-center justify-center rounded-md ${
            isPrimary ? "bg-white/20" : "bg-soulfire/15"
          }`}
          style={{ width: 44, height: 44 }}
        >
          <Ionicons name={icon} size={22} color={iconColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text className={`text-label ${titleColor}`}>
            {title}
          </Text>
          <Text className={`text-caption ${descColor}`}>{description}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

// ---------- Section wrapper ----------

function Section({
  icon,
  iconColor,
  title,
  href,
  linkLabel,
  spacingTop = 0,
  children,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  iconColor: string;
  title: string;
  // Optional — sections without a meaningful "See all" target render
  // the header without the link.
  href?: string;
  linkLabel?: string;
  spacingTop?: number;
  children: React.ReactNode;
}) {
  // Imperative navigation rather than <Link asChild><Pressable> — the
  // nested-Pressable pattern silently breaks on native iOS (the inner
  // Pressable swallows the tap before it reaches the outer Link). Same
  // workaround used by DeckGrid below.
  const router = useRouter();

  return (
    <View style={{ marginTop: spacingTop }}>
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <Ionicons name={icon} size={20} color={iconColor} />
          <Text
            className="text-bone text-subheading"
          >
            {title}
          </Text>
        </View>
        {href && linkLabel && (
          <Pressable
            onPress={() => router.push(href as any)}
            className="flex-row items-center"
            style={{ gap: 4 }}
          >
            <Text className="text-bone-dim hover:text-soulfire text-body">
              {linkLabel}
            </Text>
            <Ionicons name="arrow-forward" size={14} color={palette.boneDim} />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

// ---------- Deck grid ----------
// 2-3 tiles per row, wrapping, no horizontal scroll. This is closer to v0's
// grid than the horizontal-snap-scroll the dashboard previously used.

function DeckGrid({
  decks,
  loading,
  emptyHint,
  tileWidth,
}: {
  decks: DeckDto[];
  loading: boolean;
  emptyHint: string;
  tileWidth: number;
}) {
  // Imperative navigation rather than <Link asChild><Pressable><DeckTile/>
  // — DeckTile is already a Pressable internally, and on native the inner
  // Pressable captures the touch before it reaches the outer one, leaving
  // the tile visually responsive but functionally inert. Passing onPress
  // straight to DeckTile is the pattern the standalone /decks page uses
  // and the only one that works on iOS/Android.
  const router = useRouter();

  if (loading) {
    return (
      <View className="items-center py-10">
        <ActivityIndicator color={palette.soulfire} />
      </View>
    );
  }
  if (decks.length === 0) {
    return (
      <View className="items-center justify-center rounded-lg border border-dashed border-hairline py-10">
        <Text className="text-bone-dim text-body" style={{ textAlign: "center", paddingHorizontal: 16 }}>
          {emptyHint}
        </Text>
      </View>
    );
  }
  return (
    <View className="flex-row flex-wrap" style={{ gap: 16 }}>
      {decks.map((deck) => (
        <DeckTile
          key={deck.id}
          deck={deck}
          width={tileWidth}
          onPress={() => router.push(`/decks/${deck.id}` as any)}
          footer={<FavoriteToggle deck={deck} />}
        />
      ))}
    </View>
  );
}

// ---------- Card of the Day ----------

function CardOfTheDay({
  card,
  loading,
}: {
  card: CardDto | undefined;
  loading: boolean;
}) {
  const imageUri =
    card?.default_art?.image_uris?.normal ??
    card?.default_art?.image_uris?.large ??
    card?.default_art?.image_uris?.small;
  const rarity = card?.default_art?.rarity;
  const isMythic = rarity === "mythic" || rarity === "mythic rare";

  return (
    <View className="rounded-lg border border-hairline p-5"
      style={{
        backgroundColor: alpha(palette.lair700, 0.62),
        ...(Platform.OS === "web"
          ? ({
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            } as object)
          : {}),
      }}
    >
      <View className="mb-3 flex-row items-center" style={{ gap: 8 }}>
        <Ionicons name="sparkles" size={18} color={palette.hoardGold} />
        <Text
          className="text-bone text-subheading"
        >
          Card of the day
        </Text>
      </View>

      {loading || !card ? (
        <View className="items-center justify-center py-12">
          {loading ? (
            <ActivityIndicator color={palette.hoardGold} />
          ) : (
            <Text className="text-bone-dim text-body">No featured card yet.</Text>
          )}
        </View>
      ) : (
        <Link href={`/cards/${card.id}` as any} asChild>
          <Pressable style={{ alignItems: "center" }}>
            <View
              style={{
                width: "100%",
                aspectRatio: 63 / 88,
                borderRadius: 12,
                overflow: "hidden",
                borderWidth: 2,
                borderColor: isMythic ? palette.rarityMythic : palette.hoardGold,
                shadowColor: isMythic ? palette.rarityMythic : palette.hoardGold,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.4,
                shadowRadius: 18,
                backgroundColor: palette.lair800,
                ...(Platform.OS === "web"
                  ? ({
                      boxShadow: isMythic
                        ? `0 0 28px ${alpha(palette.rarityMythic, 0.45)}`
                        : `0 0 28px ${alpha(palette.hoardGold, 0.4)}`,
                    } as object)
                  : {}),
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
                <View className="flex-1 items-center justify-center p-4">
                  <Text className="text-center text-bone text-label">
                    {card.name}
                  </Text>
                </View>
              )}
            </View>
            <Text
              className="mt-4 text-center text-bone text-label"
              numberOfLines={1}
            >
              {card.name}
            </Text>
            {card.default_face?.full_type && (
              <Text className="text-center text-bone-dim text-caption" numberOfLines={1}>
                {card.default_face.full_type}
              </Text>
            )}
            {rarity && (
              <Text
                className="mt-1 text-center uppercase tracking-wider text-caption"
                style={{ color: isMythic ? palette.rarityMythic : palette.hoardGold }}
              >
                {rarity}
              </Text>
            )}
          </Pressable>
        </Link>
      )}
    </View>
  );
}

// ---------- Stats panel ----------

function StatsPanel({
  deckCount,
  commanderCount,
  favoritesTotal,
}: {
  deckCount: number;
  commanderCount: number;
  favoritesTotal: number;
}) {
  return (
    <View
      className="rounded-lg border border-hairline p-5"
      style={{
        backgroundColor: alpha(palette.lair700, 0.62),
        ...(Platform.OS === "web"
          ? ({
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            } as object)
          : {}),
      }}
    >
      <Text
        className="mb-4 text-bone text-subheading"
      >
        Your stats
      </Text>
      <View className="flex-row flex-wrap" style={{ gap: 12 }}>
        <Stat label="Decks" value={deckCount} />
        <Stat label="Commander" value={commanderCount} />
        <Stat label="Favorited" value={favoritesTotal} />
      </View>
      {/* Decorative gradient sliver under the stats — purely visual flourish
          that lifts the panel without competing with the numbers. */}
      <LinearGradient
        colors={["transparent", alpha(palette.soulfire, 0.35), "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: 1, marginTop: 18 }}
      />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: 80,
        alignItems: "center",
      }}
    >
      <Text className="text-soulfire text-body-lg" style={tabular}>
        {value}
      </Text>
      <Text className="uppercase tracking-wider text-bone-dim text-caption">
        {label}
      </Text>
    </View>
  );
}
