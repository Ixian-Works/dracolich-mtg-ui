// Sizes for card lists and grids (D105, D106), kept apart from the components
// so they can be tested as numbers.

import { space } from "./tokens";

/** The page's side gutter, `space-6`. */
export const GUTTER = space[6];

/** The gap between faces in a grid, `space-4`. */
export const GRID_GAP = space[4];

/** The least face width in a grid on a wide screen, `card-md`. */
export const CARD_MD = 168;

/** Columns on a phone, whatever its width (D106). */
export const PHONE_COLUMNS = 3;

/** A printed card is 63 by 88 mm. */
export const CARD_ASPECT = 63 / 88;

/** A printed card's corners are 3 mm of its 63, `radius-card`. */
export const CARD_RADIUS_SHARE = 0.0475;

/** A group header's height (D105). */
export const GROUP_HEADER_HEIGHT = 40;

/** The gap under each strip in a list, `space-2`. */
export const STRIP_GAP = space[2];

export interface GridShape {
  columns: number;
  faceWidth: number;
}

/**
 * How many columns a grid of faces has in `room` points between its gutters,
 * and how wide each face is (D106). A phone has three columns that share the
 * width. A wide screen has as many as fit at `card-md` or wider, and the faces
 * grow to fill the row.
 */
export function gridShape(room: number, wide: boolean): GridShape {
  const columns = wide ? Math.max(1, Math.floor((room + GRID_GAP) / (CARD_MD + GRID_GAP))) : PHONE_COLUMNS;
  const faceWidth = Math.max(0, (room - (columns - 1) * GRID_GAP) / columns);
  return { columns, faceWidth };
}

/** Scryfall's card images by size, and how many pixels wide each one is. */
const FACE_SIZES = [
  ["small", 146],
  ["normal", 488],
  ["large", 672],
] as const;

export type FaceImageUris = Partial<Record<"small" | "normal" | "large" | "png", string>>;

/**
 * The smallest card image that is at least as wide as a slot of `width` points
 * on a screen of `scale` pixels to the point, so a small slot never decodes a
 * full-size card. The largest there is when none is wide enough.
 */
export function faceImageFor(uris: FaceImageUris | undefined, width: number, scale: number): string | undefined {
  if (!uris) return undefined;
  const needed = width * scale;
  const available = FACE_SIZES.filter(([key]) => uris[key]);
  const fits = available.find(([, pixels]) => pixels >= needed);
  const chosen = fits ?? available[available.length - 1];
  return chosen ? uris[chosen[0]] : uris.png;
}

export interface Group {
  key: string;
  offset: number;
}

/**
 * Where each group header sits in a list's content, given the height of what
 * comes above the first group and each group's number of strips. Every header
 * and strip has a fixed height, so this needs no measuring.
 */
export function groupOffsets(top: number, groups: { key: string; count: number }[], stripHeight: number): Group[] {
  let offset = top;
  return groups.map((group) => {
    const here = { key: group.key, offset };
    offset += GROUP_HEADER_HEIGHT + group.count * (stripHeight + STRIP_GAP);
    return here;
  });
}

/**
 * The group whose header is stuck at the top after scrolling to `scrollY`, or
 * null when no header has reached the top. A header at rest is not stuck.
 */
export function stuckGroup(groups: Group[], scrollY: number): string | null {
  let stuck: string | null = null;
  for (const group of groups) {
    if (group.offset < scrollY) stuck = group.key;
    else break;
  }
  return stuck;
}
