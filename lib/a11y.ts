// What a screen reader is told about a control's state. Every control takes its
// state from here and never from the bare accessibilityState: react-native-web
// drops that prop, so on the web the state goes out as ARIA attributes.

import { Platform } from "react-native";

interface ControlState {
  selected?: boolean;
  checked?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  busy?: boolean;
}

/** For a switch, a button that opens something, or one that is waiting. */
export function controlState(state: ControlState) {
  return {
    accessibilityState: state,
    ...(Platform.OS === "web"
      ? Object.fromEntries(Object.entries(state).map(([name, value]) => [`aria-${name}`, value]))
      : {}),
  };
}

/** For a tab: whether it is the chosen one. */
export const tabState = (selected: boolean) => controlState({ selected });

/** For a button that stays chosen, such as a filter chip or a sort. */
export const toggleState = (selected: boolean) => ({
  accessibilityState: { selected },
  ...(Platform.OS === "web" ? { "aria-pressed": selected } : {}),
});

/** For a button that is on or off, such as the favorite star. The web has no "togglebutton" role. */
export const onOffButton = (on: boolean) =>
  Platform.OS === "web"
    ? { accessibilityRole: "button" as const, "aria-pressed": on }
    : { accessibilityRole: "togglebutton" as const, accessibilityState: { checked: on } };

/** For one choice of several in a menu. */
export const menuChoice = (selected: boolean) =>
  Platform.OS === "web"
    ? { role: "menuitemradio" as "menuitem", "aria-checked": selected }
    : { accessibilityRole: "menuitem" as const, accessibilityState: { selected } };

/** For a link in the navigation: whether it leads to the page that is open. */
export const currentPage = (current: boolean) =>
  Platform.OS === "web"
    ? { "aria-current": current ? ("page" as const) : undefined }
    : { accessibilityState: { selected: current } };
