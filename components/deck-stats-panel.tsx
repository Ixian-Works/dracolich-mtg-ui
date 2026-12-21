// Deck stats — custom-rendered visuals (no chart library) so the panel
// matches the rest of the dark/gold theme instead of looking like a
// generic chart-kit page.
//
// - Big number tiles up top: Cards / Lands / Avg CMC
// - Mana curve as gold bars (View-based, no SVG) with the mana-value
//   chip below each bar
// - Color identity as a single horizontal stripe of segments, sized by
//   the backend's normalized percentages
// - Type breakdown as a compact bar list
// - Warnings get a tinted card if any

import { useMemo } from "react";
import { Text, View } from "react-native";

import { ManaCost } from "@/components/mana-cost";
import type { DeckStatsDto } from "@/lib/queries/decks";
import { byColorOrder, colorName, flatColor, letterOn } from "@/lib/color-identity";
import { alpha, palette, radii, tabular } from "@/lib/tokens";

interface DeckStatsPanelProps {
  stats: DeckStatsDto;
  // Forwarded by parent for layout coordination, but the new visuals are
  // all flex-based and don't need explicit pixel widths.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  chartWidth?: number;
}

// A segment of the colour stripe narrower than this share of the deck has no
// room for its letter. The legend under it always has one.
const LETTER_MIN_SHARE = 0.1;

const HIDDEN = { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", "aria-hidden": true } as const;

export function DeckStatsPanel({ stats }: DeckStatsPanelProps) {
  return (
    <View>
      <SummaryTiles stats={stats} />

      {stats.mana_curve && (
        <Section title="Mana curve">
          <ManaCurve curve={stats.mana_curve} />
        </Section>
      )}

      {stats.color_pie && Object.keys(stats.color_pie).length > 0 && (
        <Section title="Color identity">
          <ColorStripe pie={stats.color_pie} />
        </Section>
      )}

      {stats.type_breakdown &&
        Object.keys(stats.type_breakdown).length > 0 && (
          <Section title="Types">
            <TypeBars breakdown={stats.type_breakdown} />
          </Section>
        )}

      {stats.warnings && stats.warnings.length > 0 && (
        <View
          className="mt-5 rounded-lg border border-danger/40"
          style={{ backgroundColor: alpha(palette.danger, 0.08), padding: 12 }}
        >
          <Text className="mb-1 uppercase tracking-wider text-danger text-caption">
            Warnings
          </Text>
          {stats.warnings.map((w, i) => (
            <Text key={i} className="mt-1 text-bone text-body">
              • {w}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

// ---------- Summary tiles ----------

function SummaryTiles({ stats }: { stats: DeckStatsDto }) {
  return (
    <View className="flex-row" style={{ gap: 8 }}>
      <Tile label="Cards" value={String(stats.card_count ?? 0)} />
      <Tile label="Lands" value={String(stats.land_count ?? 0)} />
      <Tile
        label="Avg CMC"
        value={stats.average_cmc != null ? stats.average_cmc.toFixed(2) : "—"}
      />
    </View>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View
      className="flex-1 items-center rounded-lg border border-hairline"
      style={{ backgroundColor: palette.lair700, paddingVertical: 12 }}
    >
      <Text style={tabular} className="text-bone text-body-lg">{value}</Text>
      <Text className="mt-0.5 uppercase tracking-widest text-bone-dim text-caption">
        {label}
      </Text>
    </View>
  );
}

// ---------- Mana curve bars ----------

const CURVE_BAR_HEIGHT = 110;

function ManaCurve({ curve }: { curve: Record<string, number> }) {
  const entries = useMemo(() => {
    const e = Object.entries(curve)
      .map(([k, v]) => [parseInt(k, 10), v] as const)
      .filter(([k]) => Number.isFinite(k))
      .sort((a, b) => a[0] - b[0]);
    if (e.length === 0) return [];
    // Fill gaps so {1:4, 4:2} → {1,2,3,4} (zeros in between).
    const min = e[0][0];
    const max = e[e.length - 1][0];
    const byKey = new Map(e);
    const out: Array<{ cmc: number; count: number }> = [];
    for (let i = min; i <= max; i++) {
      out.push({ cmc: i, count: byKey.get(i) ?? 0 });
    }
    return out;
  }, [curve]);

  const maxCount = useMemo(
    () => entries.reduce((m, e) => Math.max(m, e.count), 0),
    [entries]
  );

  if (entries.length === 0) return null;

  return (
    <View className="flex-row items-end" style={{ gap: 6, height: CURVE_BAR_HEIGHT + 36 }}>
      {entries.map(({ cmc, count }) => {
        const h = maxCount > 0 ? (count / maxCount) * CURVE_BAR_HEIGHT : 0;
        return (
          <View
            key={cmc}
            style={{ flex: 1, alignItems: "center", justifyContent: "flex-end" }}
          >
            <Text style={tabular} className="mb-1 text-bone-dim text-caption">{count}</Text>
            <View
              style={{
                width: "70%",
                height: h,
                borderRadius: radii.sm,
                backgroundColor: palette.hoardGold,
                // Subtle inner highlight at the top of each bar so the
                // colored block isn't flat.
                shadowColor: palette.hoardGold,
                shadowOpacity: 0.4,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 0 },
              }}
            />
            <Text style={tabular} className="mt-1.5 text-bone text-caption">{cmc}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ---------- Color identity stripe ----------

function ColorStripe({ pie }: { pie: Record<string, number> }) {
  const entries = useMemo(
    () =>
      Object.entries(pie)
        .filter(([, v]) => v > 0)
        .sort(([a], [b]) => byColorOrder(a, b)),
    [pie]
  );

  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;

  return (
    <View>
      {/* Stripe. A screen reader reads the legend, which says the same. */}
      <View
        className="flex-row overflow-hidden rounded-md"
        style={{ height: 22 }}
        {...HIDDEN}
      >
        {entries.map(([code, v]) => (
          <View
            key={code}
            className="items-center justify-center"
            style={{ flex: v / total, ...flatColor(code) }}
          >
            {v / total >= LETTER_MIN_SHARE && (
              <Text className="text-caption" style={{ color: letterOn(code) }}>
                {code}
              </Text>
            )}
          </View>
        ))}
      </View>
      {/* Legend: a lettered swatch, the colour's name and its share. */}
      <View
        className="mt-2 flex-row flex-wrap"
        style={{ gap: 10 }}
      >
        {entries.map(([code, v]) => (
          <View key={code} className="flex-row items-center" style={{ gap: 4 }}>
            <View
              className="items-center justify-center"
              style={{ width: 16, height: 16, borderRadius: radii.sm, ...flatColor(code) }}
              {...HIDDEN}
            >
              <Text className="text-caption" style={{ color: letterOn(code) }}>
                {code}
              </Text>
            </View>
            <Text className="text-bone text-caption">
              {colorName(code)}
            </Text>
            <Text style={tabular} className="text-bone-dim text-caption">
              {Math.round((v / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------- Type breakdown bars ----------

function TypeBars({ breakdown }: { breakdown: Record<string, number> }) {
  const entries = useMemo(
    () => Object.entries(breakdown).sort(([, a], [, b]) => b - a),
    [breakdown]
  );
  const max = entries.reduce((m, [, v]) => Math.max(m, v), 0);
  if (entries.length === 0) return null;

  return (
    <View style={{ gap: 6 }}>
      {entries.map(([type, count]) => (
        <View key={type} className="flex-row items-center" style={{ gap: 8 }}>
          <Text
            className="w-24 text-bone text-caption"
            numberOfLines={1}
          >
            {type}
          </Text>
          <View
            className="flex-1 overflow-hidden rounded-sm"
            style={{ height: 10, backgroundColor: palette.hairline }}
          >
            <View
              style={{
                width: `${max > 0 ? (count / max) * 100 : 0}%`,
                height: "100%",
                backgroundColor: palette.hoardGold,
              }}
            />
          </View>
          <Text style={tabular} className="w-6 text-right text-bone-dim text-caption">{count}</Text>
        </View>
      ))}
    </View>
  );
}

// ---------- Section wrapper ----------

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="mt-6">
      <Text className="mb-3 uppercase tracking-widest text-bone-dim text-caption">
        {title}
      </Text>
      {children}
    </View>
  );
}
