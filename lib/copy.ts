// Words the interface owns. A screen that is told why it was opened gets a
// key, never a sentence, and picks its own words here. A key it doesn't know
// shows its usual words.
//
// The start of the one copy file Ixian-Works/dracolich-mtg-ui#12 asks for.

/** Why sign-in was opened, by the key a screen passes as `reason`. */
export const SIGN_IN_REASONS = {
  favorites: "Sign in to keep favorites.",
  copy: "Sign in to copy this deck.",
  decks: "Sign in to keep your decks here.",
} as const;

export type SignInReason = keyof typeof SIGN_IN_REASONS;

export const SIGN_IN_DEFAULT = "Welcome back to Dracolich";

/** The line above the sign-in form for this `reason`, or the usual one. */
export function signInLine(reason: unknown): string {
  return typeof reason === "string" && Object.hasOwn(SIGN_IN_REASONS, reason)
    ? SIGN_IN_REASONS[reason as SignInReason]
    : SIGN_IN_DEFAULT;
}

/** The question before signing out, wherever sign-out is offered. */
export const SIGN_OUT_CONFIRM = {
  title: "Sign out?",
  message: "You'll need to sign in again to access your account.",
  confirmText: "Sign out",
  cancelText: "Cancel",
  destructive: true,
} as const;

export const SETTINGS = {
  title: "Settings",
  account: "Account",
  username: "Username",
  signOut: "Sign out",
  assistant: "Assistant",
  counsel: "Counsel while building",
  counselHint: "The dracolich suggests cards and reviews your deck as you build.",
  signIn: "Sign in",
  maker: "An Ixian Works product",
  saveFailed: "That setting didn't save. Try again.",
} as const;

/**
 * The deck page's actions (Ixian-Works/dracolich-mtg-ui#35). Each has a label
 * and the one line the phone's More sheet shows under it.
 */
export const DECK_ACTIONS = {
  edit: { label: "Edit", line: "Change the cards and the details." },
  copy: { label: "Copy to my decks", line: "Make a private copy that is yours to change." },
  copying: "Copying",
  duplicate: { label: "Duplicate", line: "Make a private copy to try a variant." },
  share: { label: "Share", line: "Send the link to this deck." },
  signUpToShare: { label: "Sign up to share", line: "Make an account to send this deck to others." },
  copyLink: "Copy link",
  export: { label: "Export", line: "The list as text, to paste anywhere." },
  favorite: { label: "Favorite", line: "Keep this deck in your Favorites." },
  unfavorite: { label: "Remove favorite", line: "Take this deck out of your Favorites." },
  more: "More",
  privateShare: "This deck is private. Only you can open it.",
  linkCopied: "Link copied",
  copied: "Copied. This one is yours.",
  duplicated: "Duplicated. This is the copy.",
  copyFailed: "This deck didn't copy. Try again.",
  favoriteFailed: "That didn't save. Try again.",
  copiedFrom: "Copied from",
} as const;

export const EXPORT_SHEET = {
  title: "Export deck",
  copyText: "Copy text",
  share: "Share",
  caption: "Plain text, one card per line.",
  copied: "Copied",
  /** What a screen reader hears when the button says "Copied". */
  copiedSpoken: "Deck list copied",
  copyFailed: "Couldn't copy. Select the text above instead.",
  close: "Close",
} as const;

export const DECKS = {
  title: "Decks",
  newDeck: "New deck",
  mine: "My decks",
  browse: "Browse",
  start: "Start a deck",
  browseDecks: "Browse decks",
  signIn: "Sign in",
  retry: "Retry",
  mineEmpty: "Your hoard is empty. Build your first deck.",
  mineFailed: "Your decks didn't load. Check your connection and try again.",
  browseFailed: "The decks didn't load. Check your connection and try again.",
  moreFailed: "The next decks didn't load.",
} as const;

/** "1 deck", "24 decks". */
export const deckCount = (count: number) => `${count.toLocaleString()} ${count === 1 ? "deck" : "decks"}`;

/**
 * How long a guest's decks are kept. The owner's to change
 * (Ixian-Works/dracolich-forge#11): every sentence below takes it from here.
 */
export const GUEST_PERIOD_HOURS = 24;

const HOUR = 3_600_000;

/** "about 20 more hours", rounded down, in days above 48 hours. */
export function guestTime(ms: number): string {
  if (ms < HOUR) return "less than an hour";
  if (ms < 2 * HOUR) return "less than 2 hours";
  return ms > 48 * HOUR ? `about ${Math.floor(ms / (24 * HOUR))} more days` : `about ${Math.floor(ms / HOUR)} more hours`;
}

/** The same beside the phone's chip: "20 h". */
export function guestTimeShort(ms: number): string {
  if (ms < HOUR) return "< 1 h";
  if (ms < 2 * HOUR) return "< 2 h";
  return ms > 48 * HOUR ? `${Math.floor(ms / (24 * HOUR))} d` : `${Math.floor(ms / HOUR)} h`;
}



export const GUEST = {
  period: `Guest decks are kept for ${GUEST_PERIOD_HOURS} hours.`,
  chip: "Guest deck",
  notice: (ms: number) => `Guest deck. Kept on this device for ${guestTime(ms)}.`,
  noticeSeveral: (ms: number) => `Guest decks. Kept on this device for ${guestTime(ms)}.`,
  signUpToKeep: "Sign up to keep it",
  signUpToKeepThem: "Sign up to keep them",
  signIn: "Sign in",
  onThisDevice: "On this device",
  empty: "Your hoard is empty. Build your first deck. No account needed.",
  comesWithYou: (names: string[]) =>
    names.length === 1 ? `Your deck ${names[0]} comes with you.` : `Your ${names.length} guest decks come with you.`,
  confirmThenSignIn: (decks: number) =>
    `Confirm from any device. Then sign in here, on this device, to keep your ${decks === 1 ? "deck" : "decks"}.`,
  keptFor: (decks: number, ms: number) => `${decks === 1 ? "It is" : "They are"} kept for ${guestTime(ms)}.`,
  keepBuilding: "Keep building",
  continueBuilding: "Continue building",
  kept: (names: string[]) =>
    names.length === 1 ? `${names[0]} is now in your decks.` : `${names.length} decks are now in your decks.`,
  refused: (decks: number) =>
    decks === 1 ? "A guest deck could not be kept." : `${decks} guest decks could not be kept.`,
  gone: (names: string[]) =>
    names.length === 1 ? `Your guest deck ${names[0]} is gone.` : `Your ${names.length} guest decks are gone.`,
  goneTitle: "This guest deck is gone",
  goneMore: "With an account, your decks stay.",
  startNew: "Start a new deck",
  signUp: "Sign up",
} as const;
