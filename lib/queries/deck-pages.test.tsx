// The Decks screen keeps its lists as pages. A star or a delete has to reach
// them at once, as it reaches the one-page lists on Home.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { AuthProvider } from '@/lib/auth';
import { deferred, fakeApi, ok, type Reply } from '@/test/fake-api';
import type { PageRecord } from './cards';
import { useDeleteDeck, type DeckDto } from './decks';
import { useToggleFavorite } from './favorites';

const page = (ids: string[], number: number): PageRecord<DeckDto> => ({
  content: ids.map((id) => ({ id, name: id, favorites_count: 4 })),
  totalElements: 3,
  totalPages: 2,
  size: 2,
  number,
  first: number === 0,
  last: number === 1,
  empty: false,
});
const key = ['decks', 'browse', { sort: 'popular', format: undefined }];

let queryClient: QueryClient;
afterEach(() => queryClient.clear());

function setUp<T>(hook: () => T) {
  queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  queryClient.setQueryData(key, { pages: [page(['a', 'b'], 0), page(['c'], 1)], pageParams: [0, 1] });
  return renderHook(hook, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    ),
  });
}
const pages = () => queryClient.getQueryData<{ pages: PageRecord<DeckDto>[] }>(key)!.pages;

test('deleting a deck takes it out of its page and lowers the total, and a failure puts it back', async () => {
  const answer = deferred<Reply>();
  fakeApi.on('DELETE', '/decks/c', () => answer.promise);
  const { result } = setUp(() => useDeleteDeck());

  act(() => result.current.mutate('c'));
  await waitFor(() => expect(pages().map((p) => p.content.map((d) => d.id))).toEqual([['a', 'b'], []]));
  expect(pages().map((p) => p.totalElements)).toEqual([2, 2]);

  answer.resolve('network-error');
  await waitFor(() => expect(pages()[1].content).toHaveLength(1));
});

test('a star moves the count of a deck on a further page', async () => {
  const answer = deferred<Reply>();
  fakeApi.on('POST', '/favorites', () => answer.promise);
  const { result } = setUp(() => useToggleFavorite());

  act(() => result.current.mutate({ deck: pages()[1].content[0], favorite: true }));
  await waitFor(() => expect(pages()[1].content[0].favorites_count).toBe(5));
  expect(pages()[0].content[0].favorites_count).toBe(4);

  answer.resolve('network-error');
  await waitFor(() => expect(pages()[1].content[0].favorites_count).toBe(4));
});

test.each([
  ['a star that is saved', () => ok(true)],
  ['a star that fails', () => 'network-error' as const],
])('%s leaves what does not hold the deck as stale as it was', async (_, reply) => {
  fakeApi.on('POST', '/favorites', reply);
  const { result } = setUp(() => useToggleFavorite());
  const untouched = [
    ['decks', 'stats', 'x'],
    ['decks', 'byId', 'x'],
    ['decks', 'browse', { sort: 'newest', format: undefined }],
  ];
  queryClient.setQueryData(untouched[0], { deck_id: 'x', card_count: 60 });
  queryClient.setQueryData(untouched[1], { id: 'x', name: 'x' });
  queryClient.setQueryData(untouched[2], { pages: [page(['x'], 1)], pageParams: [0] });
  for (const queryKey of untouched) await queryClient.invalidateQueries({ queryKey });

  act(() => result.current.mutate({ deck: pages()[1].content[0], favorite: true }));
  await waitFor(() => expect(result.current.isPending || result.current.isIdle).toBe(false));

  for (const queryKey of untouched) expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
});
