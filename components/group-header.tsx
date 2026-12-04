// A group header in a card list (D105): the group's name and its count, on
// its list's own surface and fully opaque, so strips pass under it while it is
// stuck. Stuck, it has a hairline rule under it; at rest it has none.

import { Text, View } from "react-native";

import { GROUP_HEADER_HEIGHT, GUTTER } from "@/lib/card-layout";
import { palette, space, tabular } from "@/lib/tokens";

/** The list's own surface: `lair-900` on a page, `lair-800` in the tray and the rail. */
export type ListSurface = "page" | "panel";

export const SURFACE_COLOR: Record<ListSurface, string> = {
  page: palette.lair900,
  panel: palette.lair800,
};

interface GroupHeaderProps {
  title: string;
  count: number;
  surface?: ListSurface;
  stuck?: boolean;
  /** Side padding, the list's gutter. */
  gutter?: number;
}

export function GroupHeader({ title, count, surface = "page", stuck = false, gutter = GUTTER }: GroupHeaderProps) {
  return (
    <View
      testID="group-header"
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}, ${count}`}
      className="flex-row items-center"
      style={{
        height: GROUP_HEADER_HEIGHT,
        paddingHorizontal: gutter,
        gap: space[2],
        backgroundColor: SURFACE_COLOR[surface],
        borderBottomWidth: 1,
        borderBottomColor: stuck ? palette.hairline : SURFACE_COLOR[surface],
      }}
    >
      <Text className="text-bone text-label" numberOfLines={1}>
        {title}
      </Text>
      <Text className="text-bone-dim text-caption" style={tabular}>
        {count}
      </Text>
    </View>
  );
}
