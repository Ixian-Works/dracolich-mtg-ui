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
}

const NONE: Guest = { since: null, decks: [] };

export async function readGuest(): Promise<Guest> {
  try {
    const saved = JSON.parse((await storage.get(KEY)) ?? "null") as Partial<Guest> | null;
    return {
      since: typeof saved?.since === "number" ? saved.since : null,
      decks: Array.isArray(saved?.decks) ? saved.decks : [],
    };
  } catch {
    return NONE;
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

/** What is left of the guest period, in milliseconds. Never below zero. */
export const guestTimeLeft = (guest: Guest, now = Date.now()) =>
  guest.since === null ? PERIOD_MS : Math.max(0, guest.since + PERIOD_MS - now);
