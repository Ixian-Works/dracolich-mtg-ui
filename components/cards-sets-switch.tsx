// On a phone, Cards and Sets share one place: a switch at the top of both
// screens, so the tab bar stays at four. On a wide screen Sets is in the top
// bar and this draws nothing. It takes its side margin from the screen's
// padded block, so it lines up with the search field under it.

import { router } from "expo-router";
import { View, useWindowDimensions } from "react-native";

import { ViewTabs } from "@/components/view-tabs";

const WIDE_BREAKPOINT = 768;

const TABS = [
  { key: "cards", label: "Cards" },
  { key: "sets", label: "Sets" },
] as const;

export function CardsSetsSwitch({ current }: { current: "cards" | "sets" }) {
  const { width } = useWindowDimensions();
  if (width >= WIDE_BREAKPOINT) return null;

  return (
    <View className="mb-4">
      <ViewTabs
        tabs={TABS}
        current={current}
        onChange={(tab) => router.replace(tab === "cards" ? "/cards" : "/sets")}
      />
    </View>
  );
}
