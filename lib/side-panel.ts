// The card's side panel, as the app's toast needs to know it (D170).
//
// On a wide screen `CardDetailPanel` slides in from the right, 440 points wide,
// over the page. While it is open the toast centres on the area to its left,
// and when it opens or closes the toast moves with it, over the panel's own
// time. So the panel shares its width and its open progress here: 0 off screen,
// 1 fully in. Only one panel is on screen at a time.

import { useSyncExternalStore } from "react";
import type { SharedValue } from "react-native-reanimated";

export interface SidePanel {
  width: number;
  /**
   * Whether any of the panel is on the screen: true from the moment it starts
   * opening until its close has finished. While it is, the toast keeps the width
   * of the area left of it, so it never runs past the window's left edge.
   */
  onScreen: boolean;
  /** 0 when the panel is off screen, 1 when it is fully in. Animated by the panel, and may overshoot 1 on its spring. */
  progress: SharedValue<number>;
}

let current: SidePanel | null = null;
const listeners = new Set<() => void>();

/** Called by the panel while it is mounted, and with null when it goes. */
export function setSidePanel(panel: SidePanel | null): void {
  if (panel === current) return;
  current = panel;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The panel on screen, or null. */
export function useSidePanel(): SidePanel | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
