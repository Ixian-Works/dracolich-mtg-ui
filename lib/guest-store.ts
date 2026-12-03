// What this device remembers about being a guest: the decks built without an
// account, which the service can't list, and when the guest period began.
//
// The period is a guess until Ixian-Works/dracolich-mtg-deck-builder-api#29: the
// service starts it when it first answers this device without an account, so
// lib/api.ts calls noteGuestVisit then.

import { GUEST_PERIOD_HOURS } from "./copy";
import { storage } from "./storage";

const KEY = "dracolich.guest";
const PERIOD_MS = GUEST_PERIOD_HOURS * 3_600_000;

export interface GuestDeck {
  id: string;
  name: string;
}

export interface Guest {
  /** When the guest period began, in milliseconds, or null before any visit. */
  since: number | null;
  decks: GuestDeck[];
  /** The ids of decks whose time passed, so that their own page can go on saying so. The newest last. */
  gone: string[];
}

export const NO_GUEST: Guest = { since: null, decks: [], gone: [] };

/** Enough to answer for any deck a player may still have a link to, and small in storage. */
const GONE_KEPT = 50;

export async function readGuest(): Promise<Guest> {
  try {
    const saved = JSON.parse((await storage.get(KEY)) ?? "null") as Partial<Guest> | null;
    return {
      since: typeof saved?.since === "number" ? saved.since : null,
      decks: Array.isArray(saved?.decks) ? saved.decks : [],
      gone: Array.isArray(saved?.gone) ? saved.gone : [],
    };
  } catch {
    return NO_GUEST;
  }
}

const listeners = new Set<() => void>();

export function onGuestChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// One change at a time: two at once would each write over the other's.
let last: Promise<void> = Promise.resolve();

function change(next: (guest: Guest) => Guest): Promise<void> {
  last = last.then(async () => {
    const before = await readGuest();
    const after = next(before);
    if (after === before) return;
    await storage.set(KEY, JSON.stringify(after));
    listeners.forEach((listener) => listener());
  }).catch(() => {
    // Storage that can't be written must not fail a request or a sign-in.
  });
  return last;
}

/** The deck service is being called without an account. Starts the period, or a new one when it has passed. */
export const noteGuestVisit = () =>
  change((guest) =>
    guest.since !== null && Date.now() - guest.since < PERIOD_MS ? guest : { ...guest, since: Date.now() }
  );

export const rememberGuestDeck = ({ id, name }: GuestDeck) =>
  change((guest) => ({ ...guest, decks: [...guest.decks.filter((deck) => deck.id !== id), { id, name }] }));

export const forgetGuestDeck = (id: string) =>
  change((guest) =>
    guest.decks.some((deck) => deck.id === id)
      ? { ...guest, decks: guest.decks.filter((deck) => deck.id !== id) }
      : guest
  );

/**
 * These decks' time has passed. Emits the ones that were still on the list, so that
 * two screens finding out at once tell the player once.
 */
export async function guestDecksGone(ids: string[]): Promise<GuestDeck[]> {
  let left: GuestDeck[] = [];
  await change((guest) => {
    left = guest.decks.filter((deck) => ids.includes(deck.id));
    return left.length === 0
      ? guest
      : {
          ...guest,
          decks: guest.decks.filter((deck) => !left.includes(deck)),
          gone: [...guest.gone, ...left.map((deck) => deck.id)].slice(-GONE_KEPT),
        };
  });
  return left;
}

/** What is left of the guest period, in milliseconds. Never below zero. */
export const guestTimeLeft = (guest: Guest, now = Date.now()) =>
  guest.since === null ? PERIOD_MS : Math.max(0, guest.since + PERIOD_MS - now);
