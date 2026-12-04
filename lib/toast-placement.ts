// Where the app's toast sits, and how wide it may be
// (components/feedback-provider.tsx).
//
// On a wide screen it sits at the bottom, centred on the content, and rises into
// place (D110, motion.md). While the card's side panel is open, the content is
// what the panel leaves, so the toast centres on the area to the panel's left
// and is never wider than that area less 32 (D170). On a phone it stays at the
// top, where it has always been; its place there is
// Ixian-Works/dracolich-mtg-ui#23's. The wide builder's own place, inside its
// results pane, is #22's.

import { WIDE_BREAKPOINT } from "./layout";
import { space } from "./tokens";

/** The gap between the toast and the window's sides on a phone, and above it. */
export const PHONE_GUTTER = 12;

/** The least gap between a wide toast and the sides of the area it centres on: half of D110's 32. */
export const WIDE_GUTTER = 16;

/** The widest a toast grows on a wide screen, with words that need it (D110). */
export const WIDE_MAX_WIDTH = 480;

/** The widest a phone's toast grows, as it always has. */
export const PHONE_MAX_WIDTH = 420;

/** `move` and `quick` in motion.md, in milliseconds. */
export const TOAST_ENTER_MS = 250;
export const TOAST_LEAVE_MS = 150;

/** How far the toast rises as it enters on a wide screen (motion.md). */
export const TOAST_RISE = 16;

export interface Insets {
  top: number;
  bottom: number;
}

export interface ToastPlacement {
  edge: "top" | "bottom";
  /** The toast's host: as wide as the window less its gutters, the toast centred inside it. */
  host: { position: "absolute"; top?: number; bottom?: number; left: number; right: number };
  maxWidth: number;
  /** Whether the toast is as wide as its words (wide), or fills its host up to its cap (phone). */
  fitsItsWords: boolean;
}

/**
 * The toast's place for a window this wide. The wide layout has a top bar and
 * no rail, and every page centres its column in the window, so with no panel
 * open a toast centred in the window is centred on the content. At the bottom
 * it clears the safe area by `space-6`; nothing else is fixed at the bottom of
 * a wide screen.
 *
 * `panelWidth` is the open side panel's width, or 0. The host doesn't move for
 * it: the provider shifts the toast left by half the panel's width as the panel
 * comes in, which centres it on the area the panel leaves.
 */
export function toastPlacement(windowWidth: number, insets: Insets, panelWidth = 0): ToastPlacement {
  if (windowWidth >= WIDE_BREAKPOINT) {
    return {
      edge: "bottom",
      host: { position: "absolute", bottom: insets.bottom + space[6], left: WIDE_GUTTER, right: WIDE_GUTTER },
      maxWidth: Math.max(0, Math.min(WIDE_MAX_WIDTH, windowWidth - panelWidth - 2 * WIDE_GUTTER)),
      fitsItsWords: true,
    };
  }
  return {
    edge: "top",
    host: { position: "absolute", top: insets.top + PHONE_GUTTER, left: PHONE_GUTTER, right: PHONE_GUTTER },
    maxWidth: PHONE_MAX_WIDTH,
    fitsItsWords: false,
  };
}

/**
 * How far left the toast sits, for a panel `progress` of the way in: half the
 * panel's visible width. The panel's spring may overshoot; the toast doesn't
 * copy that, so it never passes its place or nears the window's edge.
 */
export function panelShift(panelWidth: number, progress: number): number {
  "worklet";
  return -(panelWidth * Math.min(1, Math.max(0, progress))) / 2;
}
