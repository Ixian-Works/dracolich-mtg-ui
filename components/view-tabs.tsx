// A pill of tabs for the two views of one place, such as Cards and Sets, or My
// decks and Browse.

import { Pressable, Text, View } from "react-native";

import { tabState } from "@/lib/a11y";
import { palette } from "@/lib/tokens";

interface ViewTabsProps<T extends string> {
  tabs: readonly { key: T; label: string }[];
  current: T;
  onChange: (tab: T) => void;
}

export function ViewTabs<T extends string>({ tabs, current, onChange }: ViewTabsProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row rounded-full border"
      style={{ borderColor: palette.edge, padding: 2 }}
    >
      {tabs.map(({ key, label }) => {
        const selected = key === current;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            {...tabState(selected)}
            onPress={selected ? undefined : () => onChange(key)}
            className="flex-1 items-center justify-center rounded-full"
            style={{ minHeight: 44, backgroundColor: selected ? palette.lair700 : "transparent" }}
          >
            <Text className={selected ? "text-bone text-label" : "text-bone-dim text-label"}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
