import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ApiError, api } from './api';
import { AuthProvider, useAuth } from './auth';
import { GUEST, guestTime, guestTimeShort } from './copy';
import * as feedback from './feedback';
import { GuestDeckKeeper, keepGuestDecks, useGuestDeckGone, useGuestDecks } from './guest-decks';
import { guestTimeLeft, noteGuestVisit, readGuest, rememberGuestDeck } from './guest-store';
import { useCreateDeck } from './queries/decks';
import { storage } from './storage';
import { deferred, failure, fakeApi, ok, type Reply } from '@/test/fake-api';
import { accessTokenExpiringIn, storeTokens } from '@/test/tokens';

const HOUR = 3_600_000;
const deck = (id: string, name = `Deck ${id}`) => ({ id, name });
const ids = async () => (await readGuest()).decks.map((d) => d.id);
const claims = () => fakeApi.requests.filter((r) => r.path.endsWith('/claim')).map((r) => r.path.split('/').at(-2));
const signIn = () => storeTokens(accessTokenExpiringIn(900), 'refresh-1');

let toast: jest.SpyInstance;
let queryClient: QueryClient;
beforeEach(() => {
  toast = jest.spyOn(feedback, 'showFeedback').mockReturnValue({ update: () => {}, close: () => {} });
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
  });
});
afterEach(() => {
  jest.useRealTimers();
  toast.mockRestore();
  queryClient.clear();
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>{children}</AuthProvider>
  </QueryClientProvider>
);

describe('what the device remembers', () => {
  test('a deck made without an account, and not a player’s', async () => {
    const { result } = renderHook(() => useCreateDeck(), { wrapper });
    fakeApi.on('POST', '/decks/', () => ok({ id: 'g', name: 'Sparks', anon_id: 'anon-1' }));
    await act(() => result.current.mutateAsync({ name: 'Sparks', format: 'MODERN', cards: [] }));
    expect(await ids()).toEqual(['g']);

    await signIn();
    fakeApi.on('POST', '/decks/', () => ok({ id: 'p', name: 'Mine', user_id: 'user-1' }));
    await act(() => result.current.mutateAsync({ name: 'Mine', format: 'MODERN', cards: [] }));
    expect(await ids()).toEqual(['g']);
  });

  test('decks remembered at the same moment are all kept', async () => {
    await Promise.all(['1', '2', '3'].map((id) => rememberGuestDeck(deck(id))));
    expect(await ids()).toEqual(['1', '2', '3']);
  });

  test('the period starts at the first call to the deck service without an account, and only there', async () => {
    fakeApi.on('GET', '/cards/x', () => ok({}));
    fakeApi.on('GET', '/decks/popular', () => ok({}));
    await api.mtgLibrary('/cards/x');
    await signIn();
    await api.deckBuilder('/decks/popular');
    expect((await readGuest()).since).toBeNull();

    await storeTokens('', '');
    await api.deckBuilder('/decks/popular');
    await waitFor(async () => expect((await readGuest()).since).not.toBeNull());
  });

  test('a later visit does not move it, and one after it has passed starts another', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    await noteGuestVisit();
    now.mockReturnValue(1_000_000 + 23 * HOUR);
    await noteGuestVisit();
    expect((await readGuest()).since).toBe(1_000_000);
    expect(guestTimeLeft(await readGuest())).toBe(HOUR);
    now.mockReturnValue(1_000_000 + 25 * HOUR);
    await noteGuestVisit();
    expect((await readGuest()).since).toBe(1_000_000 + 25 * HOUR);
    now.mockRestore();
  });

  test('something unreadable in storage reads as nothing', async () => {
    await storage.set('dracolich.guest', '{half');
    expect(await readGuest()).toEqual({ since: null, decks: [], gone: [] });
  });
});

test.each([
  [72 * HOUR, 'about 3 more days', '3 d'],
  [48 * HOUR, 'about 48 more hours', '48 h'],
  [20.9 * HOUR, 'about 20 more hours', '20 h'],
  [2 * HOUR, 'about 2 more hours', '2 h'],
  [1.5 * HOUR, 'less than 2 hours', '< 2 h'],
  [0, 'less than an hour', '< 1 h'],
])('%i ms left reads %s', (ms, sentence, short) => {
  expect([guestTime(ms), guestTimeShort(ms)]).toEqual([sentence, short]);
});

describe('coming back after the period, through Home or Decks', () => {
  const list = () => renderHook(() => useGuestDecks(), { wrapper });
  const refuse = (id: string, code = 'DMD034') =>
    fakeApi.on('GET', `/decks/${id}`, () => failure(code === 'DMD033' ? 404 : 401, code));

  test('one toast for all of them, once, and their own page still says it', async () => {
    for (const id of ['1', '2']) await rememberGuestDeck(deck(id));
    refuse('1');
    const second = deferred<Reply>();
    fakeApi.on('GET', '/decks/2', () => second.promise);
    const first = list();
    await waitFor(() => expect(first.result.current.decks.map((d) => d.id)).toEqual(['2']));
    expect(toast).not.toHaveBeenCalled(); // the other deck has no answer yet
    await act(async () => second.resolve(failure(401, 'DMD034')));
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast.mock.calls[0][0]).toMatchObject({
      kind: 'info', title: 'Your 2 guest decks are gone.',
      message: 'Guest decks are kept for 24 hours. With an account, your decks stay.',
    });
    first.unmount();
    list();
    await act(async () => {});
    expect(toast).toHaveBeenCalledTimes(1);

    const page = renderHook(() => useGuestDeckGone('1', new ApiError(401, 'no', [{ error: 'DMD034' }])), { wrapper });
    await waitFor(() => expect(page.result.current).toBe(true));
  });

  test('Home and Decks finding out at once tell it once', async () => {
    await rememberGuestDeck(deck('1', 'Atraxa'));
    refuse('1');
    list();
    list();
    await waitFor(() => expect(toast).toHaveBeenCalled());
    await act(async () => {});
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast.mock.calls[0][0].title).toBe('Your guest deck Atraxa is gone.');
  });

  test('a deleted deck goes without a word', async () => {
    await rememberGuestDeck(deck('1'));
    refuse('1', 'DMD033');
    list();
    await waitFor(async () => expect(await ids()).toEqual([]));
    expect(toast).not.toHaveBeenCalled();
    expect((await readGuest()).gone).toEqual([]);
  });
});

describe('keeping the decks', () => {
  beforeEach(async () => {
    for (const id of ['1', '2', '3']) await rememberGuestDeck(deck(id));
    await signIn();
  });

  test('each is claimed and leaves the list', async () => {
    fakeApi.on('POST', '/claim', () => ok({}));
    expect((await keepGuestDecks('user-1')).kept.map((d) => d.id)).toEqual(['1', '2', '3']);
    expect(await ids()).toEqual([]);
  });

  test('one already claimed or deleted is forgotten without a word; one refused is told', async () => {
    fakeApi.on('POST', '/1/claim', () => failure(409, 'DMD036'));
    fakeApi.on('POST', '/2/claim', () => failure(404, 'DMD033'));
    fakeApi.on('POST', '/3/claim', () => failure(401, 'DMD034'));
    fakeApi.on('POST', '/auth/refresh', () =>
      ok({ accessToken: accessTokenExpiringIn(900, 'b'), refreshToken: 'refresh-2' })
    );
    expect(await keepGuestDecks('user-1')).toEqual({ kept: [], refused: [deck('3')] });
    expect(await ids()).toEqual([]);
  });

  test('with no connection the list stays, and the rest are not tried', async () => {
    fakeApi.on('POST', '/claim', () => 'network-error');
    expect(await keepGuestDecks('user-1')).toEqual({ kept: [], refused: [] });
    expect(await ids()).toEqual(['1', '2', '3']);
    expect(claims()).toEqual(['1']);
  });

  test('too many requests stops the rest, and the list stays', async () => {
    fakeApi.on('POST', '/claim', () => failure(429, 'DMD001'));
    await keepGuestDecks('user-1');
    expect(claims()).toEqual(['1']);
    expect(await ids()).toEqual(['1', '2', '3']);
  });

  test("a 404 that is not the service's own drops no deck", async () => {
    fakeApi.on('POST', '/claim', () => ({ status: 404, body: '<html>Not found</html>' }));
    expect(await keepGuestDecks('user-1')).toEqual({ kept: [], refused: [] });
    expect(await ids()).toEqual(['1', '2', '3']);
  });

  test.each([403, 503])('a %i on one deck does not hold the others back', async (status) => {
    fakeApi.on('POST', '/claim', () => ok({}));
    fakeApi.on('POST', '/1/claim', () => failure(status, 'DMD001'));
    expect((await keepGuestDecks('user-1')).kept.map((d) => d.id)).toEqual(['2', '3']);
    expect(await ids()).toEqual(['1']);
  });

  test('signing out meanwhile loses no deck', async () => {
    const answer = deferred<Reply>();
    fakeApi.on('POST', '/1/claim', () => answer.promise);
    const keeping = keepGuestDecks('user-1');
    await waitFor(() => expect(claims()).toEqual(['1']));
    await storeTokens('', '');
    answer.resolve(failure(401, 'DMD034'));
    expect((await keeping).refused).toEqual([]);
    expect(await ids()).toEqual(['1', '2', '3']);
    expect(claims()).toEqual(['1']);
  });

  test('a claim that went out as a guest, because of a sign-out just before it, loses no deck', async () => {
    const send = jest.spyOn(api, 'deckBuilder').mockImplementation(async () => {
      await storeTokens('', '');
      throw new ApiError(401, 'no', [{ error: 'DMD034' }]);
    });
    expect((await keepGuestDecks('user-1')).refused).toEqual([]);
    expect(await ids()).toEqual(['1', '2', '3']);
    send.mockRestore();
  });
});

describe('at sign-in', () => {
  function Form({ ready }: { ready: (login: () => Promise<void>) => void }) {
    const { login } = useAuth();
    ready(() => login('jace', 'secret'));
    return null;
  }

  test('sign-in does not wait for the claims, and one toast says what was kept', async () => {
    await rememberGuestDeck(deck('1', 'Atraxa'));
    fakeApi.on('POST', '/auth/login', () => ok({ accessToken: accessTokenExpiringIn(900), refreshToken: 'r' }));
    const answer = deferred<Reply>();
    fakeApi.on('POST', '/1/claim', () => answer.promise);
    let login!: () => Promise<void>;
    render(<><GuestDeckKeeper /><Form ready={(fn) => (login = fn)} /></>, { wrapper });

    await act(() => login()); // done, with the claim unanswered
    await waitFor(() => expect(claims()).toEqual(['1']));
    expect(toast).not.toHaveBeenCalled();

    await act(async () => answer.resolve(ok({})));
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast.mock.calls[0][0]).toMatchObject({ kind: 'success', title: 'Atraxa is now in your decks.' });
  });

  test('one plain toast says what could not be kept, with the period', async () => {
    await rememberGuestDeck(deck('1'));
    await rememberGuestDeck(deck('2'));
    await signIn();
    fakeApi.on('POST', '/claim', () => failure(401, 'DMD034'));
    fakeApi.on('POST', '/auth/refresh', () => ok({ accessToken: accessTokenExpiringIn(900, 'b'), refreshToken: 'r2' }));
    render(<GuestDeckKeeper />, { wrapper });
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast.mock.calls[0][0]).toMatchObject({
      kind: 'info', title: '2 guest decks could not be kept.', message: 'Guest decks are kept for 24 hours.',
    });
  });
});

test('the words for several decks', () => {
  expect(GUEST.confirmThenSignIn(2)).toMatch(/to keep your decks\.$/);
  expect([GUEST.keptFor(1, 20 * HOUR), GUEST.keptFor(2, 20 * HOUR)]).toEqual([
    'It is kept for about 20 more hours.', 'They are kept for about 20 more hours.',
  ]);
  expect(GUEST.gone(['a', 'b', 'c'])).toBe('Your 3 guest decks are gone.');
  expect(GUEST.kept(['a', 'b', 'c'])).toBe('3 decks are now in your decks.');
  expect(GUEST.comesWithYou(['Atraxa'])).toBe('Your deck Atraxa comes with you.');
  expect(GUEST.comesWithYou(['a', 'b', 'c'])).toBe('Your 3 guest decks come with you.');
});
