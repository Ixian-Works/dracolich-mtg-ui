// Reusable card-detail content body. Used by both the wide-viewport
// side panel (`CardDetailPanel`) and the full-screen `/cards/[id]` route,
// so both surfaces stay in lock-step.
//
// Renders: art (current printing), name + mana cost, type line, oracle
// text, flavor text (from the active printing, switches when the user
// picks a different art version), power/toughness, and the art-versions
// row.
//
// Art-versions data is currently stubbed — the seeder uses Scryfall's
// `oracle_cards` bulk which only produces one printing per oracle card.
// When the seeder grows to `default_cards`/`all_cards`, swap the placeholder
// for a real `useCardArts(cardId)` call returning ArtPropertyDto[].

import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { CardTile } from "@/components/card-tile";
import { ManaCost } from "@/components/mana-cost";
import { RarityMark } from "@/components/rarity-mark";
import { toggleState } from "@/lib/a11y";
import { useCardById, type CardArtDto, type CardDto } from "@/lib/queries/cards";
import { palette, tabular } from "@/lib/tokens";

interface CardDetailContentProps {
  cardId: string;
  // Inset for scrollable container. Useful for the side panel which has its
  // own internal padding vs. the full-screen route which respects safe-area.
  // Pass false to skip the outer ScrollView (when wrapped in one already).
  scrollable?: boolean;
}

export function CardDetailContent({
  cardId,
  scrollable = true,
}: CardDetailContentProps) {
  const { data: card, isLoading, error } = useCardById({ id: cardId });

  if (isLoading) {
    return (
      <View className="items-center py-12">
        <ActivityIndicator size="large" color={palette.hoardGold} />
      </View>
    );
  }

  if (error) {
    return (
      <View className="rounded-md bg-danger/20 p-4">
        <Text className="text-danger text-label">Failed to load card</Text>
        <Text className="mt-1 text-bone text-body">{(error as Error).message}</Text>
      </View>
    );
  }

  if (!card) return null;

  const Wrapper = scrollable ? ScrollView : View;
  return (
    <Wrapper
      className="flex-1"
      contentContainerClassName={scrollable ? "p-6 pb-12" : undefined}
    >
      <CardBody card={card} />
    </Wrapper>
  );
}

function CardBody({ card }: { card: CardDto }) {
  // Single-source-of-truth list of art printings. When the backend grows a
  // `/cards/{id}/arts` endpoint, replace this with the hook result.
  const arts: CardArtDto[] = useMemo(
    () => (card.default_art ? [card.default_art] : []),
    [card.default_art]
  );
  const [activeArtIndex, setActiveArtIndex] = useState(0);
  const activeArt = arts[activeArtIndex] ?? card.default_art;

  const face = card.default_face;
  const gp = face?.gameplay_property;

  // Per-printing flavor text wins over the face's; falls back to the face
  // for printings that have no flavor of their own.
  const flavorText = activeArt?.flavor_text ?? face?.flavor_text;

  return (
    <View className="items-center">
      {/* Display the active printing's art via CardTile's carousel-mode shape.
          We synthesize a partial CardDto with the active art swapped in so
          the same component handles all the styling. */}
      <CardTile
        card={{ ...card, default_art: activeArt }}
        mode="carousel"
        width={260}
      />

      <View className="mt-6 w-full max-w-md">
        <Text className="text-bone text-name">{card.name}</Text>

        <View className="mt-2 flex-row flex-wrap items-center gap-2">
          {gp?.mana_cost && <ManaCost cost={gp.mana_cost} size={16} />}
          {face?.full_type && (
            <Text className="text-bone-dim text-body">{face.full_type}</Text>
          )}
          {/* Every rarity, common too: the mark and its word (D93). */}
          <RarityMark rarity={activeArt?.rarity} withWord />
        </View>

        {face?.oracle_text && (
          <Text className="mt-4 text-bone text-body">
            {face.oracle_text}
          </Text>
        )}

        {flavorText && (
          <Text className="mt-3 text-bone-dim text-body font-text-italic">{flavorText}</Text>
        )}

        {gp?.power != null && gp?.toughness != null && (
          <View className="mt-4 self-start rounded-md border border-hairline bg-lair-700 px-3 py-1">
            <Text style={tabular} className="text-bone text-body">
              {gp.power} / {gp.toughness}
            </Text>
          </View>
        )}

        <ArtVersionsSection
          arts={arts}
          activeIndex={activeArtIndex}
          onSelect={setActiveArtIndex}
        />
      </View>
    </View>
  );
}

function ArtVersionsSection({
  arts,
  activeIndex,
  onSelect,
}: {
  arts: CardArtDto[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  if (arts.length <= 1) {
    return (
      <View className="mt-8 rounded-md border border-hairline bg-lair-700 p-3">
        <Text className="uppercase tracking-wider text-bone-dim text-caption">
          Other printings
        </Text>
        <Text className="mt-1 text-bone text-body">
          Only one printing on file. Other arts will appear here once the
          backend syncs from Scryfall&apos;s full printings bulk.
        </Text>
      </View>
    );
  }

  return (
    <View className="mt-8">
      <Text className="mb-3 uppercase tracking-wider text-bone-dim text-caption">
        Art versions
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        {arts.map((art, i) => {
          const uri = art.image_uris?.art_crop ?? art.image_uris?.small;
          const isActive = i === activeIndex;
          return (
            <Pressable
              key={art.id ?? i}
              onPress={() => onSelect(i)}
              accessibilityRole="button"
              accessibilityLabel={`Art version ${i + 1} of ${arts.length}`}
              {...toggleState(isActive)}
              className={`rounded-md border-2 ${
                isActive ? "border-hoard-gold" : "border-hairline"
              }`}
              style={{ overflow: "hidden" }}
            >
              {uri && (
                <Image
                  source={{ uri }}
                  style={{ width: 80, height: 60 }}
                  contentFit="cover"
                />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
