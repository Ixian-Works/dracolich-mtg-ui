// A guest's decks in the app: which ones this device holds, how long they are
// kept, and keeping them when the player signs in.

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { ApiError, api } from "./api";
import { useAuth } from "./auth";
import { GUEST } from "./copy";
import { showFeedback } from "./feedback";
import {
  NO_GUEST,
  forgetGuestDeck,
  guestDecksGone,
  guestTimeLeft,
  onGuestChange,
  readGuest,
  type Guest,
  type GuestDeck,
} from "./guest-store";
import { readClaims } from "./jwt";
import type { DeckDto } from "./queries/decks";
import { StorageKeys, storage } from "./storage";

const KEPT_MS = 4000;
const REFUSED_MS = 8000;

async function signedInAs(): Promise<string | undefined> {
  const token = await storage.get(StorageKeys.accessToken);
  return token ? readClaims(token)?.sub : undefined;
}

/**
 * Another tab can have signed in, and this one's request then went with the player's
 * token. Its refusal says nothing about the guest's deck, which is still to be claimed.
 */
async function dropFromList(refused: { id: string; error: unknown }[]): Promise<GuestDeck[]> {
  if (refused.length === 0 || (await signedInAs())) return [];
  // Deleted decks go without a word. The others' time has passed, and the player is told.
  const deleted = refused.filter(({ error }) => code(error) === "DMD033").map(({ id }) => id);
  for (const id of deleted) await forgetGuestDeck(id);
  return guestDecksGone(refused.map(({ id }) => id).filter((id) => !deleted.includes(id)));
}

/** What this device remembers as a guest. `loaded` is false until it has been read. */
export function useGuest(): { guest: Guest; loaded: boolean } {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["guest"], queryFn: readGuest, staleTime: Infinity });
  useEffect(
    () => onGuestChange(() => void queryClient.invalidateQueries({ queryKey: ["guest"] })),
    [queryClient]
  );
  return { guest: query.data ?? NO_GUEST, loaded: query.isSuccess };
}

/** What is left of the guest period, in milliseconds, kept up to date by the minute. */
export function useGuestTimeLeft(): number {
  const { guest } = useGuest();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return guestTimeLeft(guest, now);
}

const code = (error: unknown) => (error instanceof ApiError ? error.errors?.[0]?.error : undefined);

/**
 * This device's guest decks for a signed-out visitor, the newest first. A deck that
 * hasn't loaded, or can't, is its name alone. One the service no longer gives leaves the list.
 */
export function useGuestDecks(): { decks: DeckDto[]; loaded: boolean; refetch: () => void } {
  const { user, loading } = useAuth();
  const { guest, loaded } = useGuest();
  const signedOut = !loading && !user;
  const remembered = signedOut ? [...guest.decks].reverse() : [];
  const queries = useQueries({
    queries: remembered.map(({ id }) => ({
      queryKey: ["decks", "byId", id],
      queryFn: () => api.deckBuilder<DeckDto>(`/decks/${id}`),
      retry: (count: number, error: Error) => count < 1 && !isDeckGone(error),
    })),
  });
  const refused = remembered.flatMap(({ id }, i) =>
    isDeckGone(queries[i]?.error) ? [{ id, error: queries[i].error }] : []
  );
  // Once every deck has its answer, so that several make one toast.
  const answered = queries.every((query) => !query.isPending);
  const refusedKey = answered ? refused.map(({ id }) => id).join(" ") : "";
  const latest = useRef(refused);
  latest.current = refused;
  useEffect(() => {
    if (!refusedKey) return;
    void dropFromList(latest.current).then((gone) => {
      if (gone.length > 0)
        showFeedback({
          kind: "info",
          title: GUEST.gone(gone.map((deck) => deck.name)),
          message: `${GUEST.period} ${GUEST.goneMore}`,
          autoCloseMs: REFUSED_MS,
        });
    });
  }, [refusedKey]);
  return {
    decks: remembered
      .map((deck, i) => queries[i]?.data ?? (deck as DeckDto))
      .filter((deck) => !refused.some(({ id }) => id === deck.id)),
    loaded: loaded && !loading,
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
}

/**
 * The service's plain no: this deck isn't there (DMD033), or isn't this guest's any
 * more (DMD034). Only its own codes count: a 404 from a proxy or a wrong address says
 * nothing about a deck, and would empty the list.
 */
export const isDeckGone = (error: unknown) => code(error) === "DMD033" || code(error) === "DMD034";

/**
 * Whether the guest deck a signed-out visitor opened is gone. It also leaves the
 * device's list, so the answer is held for as long as the screen shows the deck.
 */
export function useGuestDeckGone(id: string | undefined, error: unknown): boolean {
  const { user, loading } = useAuth();
  const { guest } = useGuest();
  const [goneId, setGoneId] = useState<string | null>(null);
  const known = !!id && (guest.gone.includes(id) || guest.decks.some((deck) => deck.id === id));
  const gone = !loading && !user && known && isDeckGone(error);
  const latest = useRef(error);
  latest.current = error;
  useEffect(() => {
    if (!gone || !id) return;
    setGoneId(id);
    // The screen says it, so there is no toast.
    void dropFromList([{ id, error: latest.current }]);
  }, [gone, id]);
  return gone || (!user && !!id && goneId === id);
}

// "later" leaves the deck on the list and goes on; "stop" leaves the rest too.
type Outcome = "kept" | "refused" | "forgotten" | "later" | "stop";

async function keep(deck: GuestDeck, userId: string): Promise<Outcome> {
  if ((await signedInAs()) !== userId) return "stop";
  try {
    await api.deckBuilder<DeckDto>(`/decks/${deck.id}/claim`, { method: "POST" });
    return "kept";
  } catch (error) {
    // Already claimed, or deleted: there is nothing left to keep.
    if (error instanceof ApiError && (code(error) === "DMD036" || code(error) === "DMD033")) return "forgotten";
    // Signed out meanwhile, the claim went as a guest, and its refusal says nothing about the deck.
    if (isDeckGone(error) && (await signedInAs()) === userId) return "refused";
    // No connection, a session that ended, or too many requests stops the rest too. Any
    // other answer may be about this deck alone. Either way the app tries again next time.
    return error instanceof ApiError && ![0, 401, 429].includes(error.status) ? "later" : "stop";
  }
}

// Sign-in and the app's opening can both ask at once.
let keeping = false;

/** Keeps this device's guest decks for the player who signed in. Never throws. */
export async function keepGuestDecks(userId: string): Promise<{ kept: GuestDeck[]; refused: GuestDeck[] }> {
  const result = { kept: [] as GuestDeck[], refused: [] as GuestDeck[] };
  if (keeping) return result;
  keeping = true;
  try {
    for (const deck of (await readGuest()).decks) {
      const outcome = await keep(deck, userId);
      if (outcome === "stop") break;
      if (outcome === "later") continue;
      await forgetGuestDeck(deck.id);
      if (outcome !== "forgotten") result[outcome].push(deck);
    }
    return result;
  } finally {
    keeping = false;
  }
}

/** Draws nothing. Keeps the guest decks at sign-in, and when the app opens signed in. */
export function GuestDeckKeeper() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.userId;
  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let left = false;
    void keepGuestDecks(userId).then(({ kept, refused }) => {
      if (kept.length > 0) void queryClient.invalidateQueries({ queryKey: ["decks"] });
      if (left) return;
      // One toast shows at a time, so the second waits for the first.
      const sayRefused = () =>
        showFeedback({ kind: "info", title: GUEST.refused(refused.length), message: GUEST.period, autoCloseMs: REFUSED_MS });
      if (kept.length > 0)
        showFeedback({ kind: "success", title: GUEST.kept(kept.map((deck) => deck.name)), autoCloseMs: KEPT_MS });
      if (refused.length > 0) {
        if (kept.length > 0) timer = setTimeout(sayRefused, KEPT_MS);
        else sayRefused();
      }
    });
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [userId, queryClient]);
  return null;
}
