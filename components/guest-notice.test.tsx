import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { GuestDeckGone } from '@/components/guest-deck-gone';
import { GuestNotice } from '@/components/guest-notice';
import { ApiError } from '@/lib/api';
import { AuthProvider } from '@/lib/auth';
import { useGuestDeckGone } from '@/lib/guest-decks';
import { readGuest, rememberGuestDeck } from '@/lib/guest-store';
import { storage } from '@/lib/storage';
import { accessTokenExpiringIn, storeTokens } from '@/test/tokens';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
// A jest.mock factory runs before imports, so it has to require.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
let mockWidth = 1024;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWidth, height: 800, scale: 1, fontScale: 1 }),
}));

const HOUR = 3_600_000;
let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>{children}</AuthProvider>
  </QueryClientProvider>
);
/** The guest period began this long ago. */
const began = (ms: number) => storage.set('dracolich.guest', JSON.stringify({ since: Date.now() - ms, decks: [] }));

beforeEach(() => {
  mockWidth = 1024;
  jest.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
});
afterEach(() => queryClient.clear());

test('wide: one line with the time left and both ways to keep the deck', async () => {
  await began(3.5 * HOUR);
  render(<GuestNotice />, { wrapper });
  expect(await screen.findByText('Guest deck. Kept on this device for about 20 more hours.')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Sign up to keep it' }));
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect((router.push as jest.Mock).mock.calls).toEqual([['/signup'], ['/login']]);
});

test('phone: a chip with the hours, and a sheet that closes before it leaves', async () => {
  mockWidth = 390;
  await began(3.5 * HOUR);
  render(<GuestNotice />, { wrapper });
  fireEvent.press(await screen.findByText('Guest deck · 20 h'));
  fireEvent.press(screen.getByRole('button', { name: 'Sign up to keep it' }));
  expect(router.push).toHaveBeenCalledWith('/signup');
  expect(screen.queryByRole('button', { name: 'Sign up to keep it' })).toBeNull();
});

test.each([
  [true, 'Guest decks. Kept on this device for about 20 more hours.', 'Sign up to keep them'],
  [false, 'Guest deck. Kept on this device for about 20 more hours.', 'Sign up to keep it'],
])('on Decks (several: %s) both actions are in sight on a phone too', async (several, sentence, action) => {
  mockWidth = 390;
  await began(3.5 * HOUR);
  render(<GuestNotice several={several} />, { wrapper });
  expect((await screen.findAllByText(sentence)).length).toBeGreaterThan(0);
  fireEvent.press(screen.getByRole('button', { name: action }));
  expect(router.push).toHaveBeenCalledWith('/signup');
});

test('under two hours it is a warning', async () => {
  await began(22.5 * HOUR);
  render(<GuestNotice />, { wrapper });
  expect((await screen.findByText(/less than 2 hours/)).props.className).toContain('text-warning');
});

describe('a guest deck that is gone', () => {
  const refused = new ApiError(401, 'no', [{ error: 'DMD034' }]);
  const ask = (id: string, error: unknown) => renderHook(() => useGuestDeckGone(id, error), { wrapper });

  test('is told from an error, stays told, and leaves the list', async () => {
    await rememberGuestDeck({ id: 'g', name: 'Sparks' });
    const { result } = ask('g', refused);
    await waitFor(() => expect(result.current).toBe(true));
    await waitFor(async () => expect((await readGuest()).decks).toEqual([]));
    await act(async () => {});
    expect(result.current).toBe(true);
  });

  test.each([
    ["someone else's private deck", 'other', refused],
    ['no connection', 'g', new ApiError(0, 'Network Error', null)],
    ['a service that is down', 'g', new ApiError(503, 'down', null)],
    ["a 404 that is not the service's own", 'g', new ApiError(404, 'Not found', null)],
  ])('%s is not one', async (_, id, error) => {
    await rememberGuestDeck({ id: 'g', name: 'Sparks' });
    const { result } = ask(id, error);
    await waitFor(() => expect(queryClient.getQueryState(['guest'])?.status).toBe('success'));
    expect(result.current).toBe(false);
    expect((await readGuest()).decks).toHaveLength(1);
  });

  test('a signed-in player whose claim is still to come does not lose it', async () => {
    await rememberGuestDeck({ id: 'g', name: 'Sparks' });
    await storeTokens(accessTokenExpiringIn(900), 'refresh-1');
    const { result } = ask('g', refused);
    await waitFor(() => expect(queryClient.getQueryState(['guest'])?.status).toBe('success'));
    await act(async () => {});
    expect(result.current).toBe(false);
    expect((await readGuest()).decks).toHaveLength(1);
  });

  test('a sign-in in another tab keeps the deck on the list', async () => {
    await rememberGuestDeck({ id: 'g', name: 'Sparks' });
    const { result, rerender } = renderHook(({ error }: { error: unknown }) => useGuestDeckGone('g', error), {
      wrapper, initialProps: { error: null as unknown },
    });
    await waitFor(() => expect(queryClient.getQueryState(['guest'])?.status).toBe('success'));
    await storeTokens(accessTokenExpiringIn(900), 'refresh-1'); // this tab's `user` doesn't know
    rerender({ error: refused });
    await waitFor(() => expect(result.current).toBe(true));
    await act(async () => {});
    expect((await readGuest()).decks).toHaveLength(1);
  });

  test('its screen has the period and both actions', () => {
    render(<GuestDeckGone />);
    expect(screen.getByText('Guest decks are kept for 24 hours. With an account, your decks stay.')).toBeTruthy();
    fireEvent.press(screen.getByText('Start a new deck'));
    fireEvent.press(screen.getByText('Sign up'));
    expect(router.replace).toHaveBeenCalledWith('/decks/new');
    expect(router.push).toHaveBeenCalledWith('/signup');
  });
});
