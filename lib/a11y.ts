// react-native-web drops accessibilityState, so a state a screen reader needs
// on the web also goes out as its ARIA attribute.

import { Platform } from "react-native";

/** For a tab: whether it is the chosen one. */
export const tabState = (selected: boolean) => ({
  accessibilityState: { selected },
  "aria-selected": selected,
});

/** For a button that stays chosen, such as a filter chip or a sort. */
export const toggleState = (selected: boolean) => ({
  accessibilityState: { selected },
  ...(Platform.OS === "web" ? { "aria-pressed": selected } : {}),
});
