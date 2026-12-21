import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { FlatList, Platform } from 'react-native';

import MyDecksRedirect from '@/app/(app)/account/decks';
import DecksScreen from '@/app/(app)/decks/index';
import { deckColumns } from '@/components/deck-grid';
import { AuthProvider } from '@/lib/auth';
import { readGuest, rememberGuestDeck } from '@/lib/guest-store';
import type { DeckDto } from '@/lib/queries/decks';
import { answerSymbols, failure, fakeApi, ok } from '@/test/fake-api';
import { accessTokenExpiringIn, storeTokens } from '@/test/tokens';

// A jest.mock factory runs before imports, so it has to require.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
let mockParams: Record<string, string> = {};
const mockPush = jest.fn();
const mockSetParams = jest.fn();
const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, setParams: mockSetParams }),
  router: { push: jest.fn() },
  useLocalSearchParams: () => mockParams,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
}));

const deck = (id: string, change: Partial<DeckDto> = {}): DeckDto => ({
  id,
  name: `Deck ${id}`,
  user_id: 'user-2',
  format: 'MODERN',
  status: 'READY_TO_PLAY',
  visibility: 'PUBLIC',
  ...change,
});

/** A box's name for a screen reader: the deck, then its format. */
const box = (id: string) => new RegExp(`^Deck ${id}, `);

/** One page of a list that holds `total` decks. */
const page = (content: DeckDto[], { number = 0, last = true, total = content.length } = {}) =>
  ok({ content, totalElements: total, totalPages: 1, size: 24, number, first: number === 0, last, empty: !content.length });

const native = Platform.OS;
let queryClient: QueryClient;
beforeEach(() => {
  // Most of these look at addresses, which only the web has.
  Platform.OS = 'web';
  mockParams = {};
  jest.clearAllMocks();
  // Deck boxes draw their colour identity with the library's mana symbols.
  answerSymbols();
});
afterEach(() => {
  queryClient?.clear();
  Platform.OS = native;
});

function show(params: Record<string, string> = {}) {
  mockParams = params;
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
  });
  return mount();
}
const app = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <DecksScreen />
    </AuthProvider>
  </QueryClientProvider>
);
const mount = () => render(app());

async function signedIn(mine: DeckDto[]) {
  await storeTokens(accessTokenExpiringIn(900), 'refresh-1');
  fakeApi.on('GET', '/decks/', ({ query }) => page(mine.filter((d) => !query.format || d.format === query.format)));
  fakeApi.on('GET', '/users/user-1/favorites', () => page([]));
}

const selectedTab = () => screen.getAllByRole('tab').find((t) => t.props.accessibilityState.selected)!;

describe('which view it opens on', () => {
  test('My decks for a player with a deck', async () => {
    await signedIn([deck('1', { user_id: 'user-1' })]);
    show();
    expect(await screen.findByRole('button', { name: box('1') })).toBeTruthy();
    expect(selectedTab()).toHaveTextContent('My decks');
    expect(fakeApi.requestsTo('/decks/popular')).toHaveLength(0);
  });

  test('Browse for a player with none, and for a signed-out one', async () => {
    await signedIn([]);
    fakeApi.on('GET', '/decks/popular', () => page([deck('9')]));
    const first = show();
    expect(await screen.findByRole('button', { name: box('9') })).toBeTruthy();
    expect(selectedTab()).toHaveTextContent('Browse');
    first.unmount();

    await storeTokens('', '');
    show();
    expect(await screen.findByRole('button', { name: box('9') })).toBeTruthy();
    expect(selectedTab()).toHaveTextContent('Browse');
  });

  test("the old My decks address opens this screen's My decks", () => {
    render(<MyDecksRedirect />);
    expect(mockRedirect).toHaveBeenCalledWith('/decks?view=mine');
  });
});

describe('My decks', () => {
  test('each box says who can open it, and how far a draft is; a draft opens in the builder', async () => {
    await signedIn([
      deck('1', { visibility: 'PRIVATE', status: 'DRAFT', format: 'COMMANDER', card_count: 70, sideboard_count: 0, maybeboard_count: 3 }),
      deck('2', { visibility: 'UNLISTED', format: 'COMMANDER' }),
      deck('3', { status: 'DRAFT', format: 'VINTAGE', card_count: 4 }),
    ]);
    show({ view: 'mine' });

    expect(await screen.findByText('67 of 100')).toBeTruthy();
    expect(screen.getAllByText('Private')).toHaveLength(1);
    expect(screen.getAllByText('Unlisted')).toHaveLength(1);
    expect(screen.getByText('Draft')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: box('1') }));
    fireEvent.press(screen.getByRole('button', { name: box('2') }));
    expect(mockPush.mock.calls).toEqual([['/decks/1/build'], ['/decks/2']]);
  });

  test('format chips show only with decks in more than one format', async () => {
    await signedIn([deck('1')]);
    const first = show({ view: 'mine' });
    await screen.findByRole('button', { name: box('1') });
    expect(screen.queryByText('All')).toBeNull();
    first.unmount();

    await signedIn([deck('1'), deck('2', { format: 'PAUPER' })]);
    show({ view: 'mine' });
    fireEvent.press(await screen.findByRole('button', { name: 'Pauper' }));
    expect(screen.queryByText('Commander')).toBeNull();
    expect(mockPush).toHaveBeenCalledWith('/decks?view=mine&format=PAUPER');
  });

  test('loading, then empty, with both ways out', async () => {
    await signedIn([]);
    show({ view: 'mine' });
    expect(await screen.findByLabelText('Loading your decks')).toBeTruthy();
    expect(await screen.findByText('Your hoard is empty. Build your first deck.')).toBeTruthy();
    fireEvent.press(screen.getByText('Start a deck'));
    fireEvent.press(screen.getByText('Browse decks'));
    expect(mockPush.mock.calls).toEqual([['/decks/new'], ['/decks?view=browse&sort=popular']]);
  });

  test('an error offers Retry, and Retry loads them', async () => {
    await signedIn([]);
    fakeApi.on('GET', '/decks/', () => failure(503, 'DMD032'));
    show({ view: 'mine' });
    expect(await screen.findByText(/Your decks didn't load/)).toBeTruthy();
    fakeApi.on('GET', '/decks/', () => page([deck('1')]));
    fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByRole('button', { name: box('1') })).toBeTruthy();
  });

  test('signed out with no guest deck, it offers a first deck with no account, and sign-in below', async () => {
    show({ view: 'mine' });
    expect(await screen.findByText('Your hoard is empty. Build your first deck. No account needed.')).toBeTruthy();
    fireEvent.press(screen.getByText('Start a deck'));
    fireEvent.press(screen.getByText('Sign in'));
    expect(mockPush.mock.calls).toEqual([['/decks/new'], ['/login?reason=decks']]);
  });

  test("a guest opens on the decks this device remembers, and one that is gone leaves the list", async () => {
    await rememberGuestDeck({ id: '1', name: 'Deck 1' });
    await rememberGuestDeck({ id: '2', name: 'Deck 2' });
    await rememberGuestDeck({ id: '3', name: 'Deck 3' });
    fakeApi.on('GET', '/decks/1', () => ok(deck('1', { user_id: undefined, status: 'DRAFT', visibility: 'PRIVATE' })));
    fakeApi.on('GET', '/decks/2', () => failure(401, 'DMD034'));
    fakeApi.on('GET', '/decks/3', () => 'network-error');
    show();

    expect(await screen.findByText('On this device')).toBeTruthy();
    expect(await screen.findByRole('button', { name: box('1') })).toBeTruthy();
    // No answer is no reason to drop a deck: it shows by its name.
    expect(screen.getByRole('button', { name: 'Deck 3' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Deck 2/ })).toBeNull());
    expect(screen.getByText('2 decks')).toBeTruthy();
    // The list waits for every deck's answer, and deck 3 is asked twice.
    await waitFor(async () => expect((await readGuest()).decks.map((d) => d.id)).toEqual(['1', '3']), { timeout: 4000 });
    expect(screen.getByRole('button', { name: 'Sign up to keep them' })).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: box('1') }));
    expect(mockPush).toHaveBeenCalledWith('/decks/1/build');
  });
});

describe('Browse', () => {
  test('the address picks the sort and the format', async () => {
    fakeApi.on('GET', '/decks/latest', () => page([deck('9')]));
    show({ view: 'browse', sort: 'newest', format: 'PAUPER' });
    await screen.findByRole('button', { name: box('9') });
    expect(fakeApi.requestsTo('/decks/latest')[0].query).toEqual({ format: 'PAUPER', page: '0', size: '24' });
    expect(screen.getByRole('button', { name: 'Sort by newest' }).props.accessibilityState).toEqual({ selected: true });

    fireEvent.press(screen.getByRole('button', { name: 'Sort by popular' }));
    fireEvent.press(screen.getByText('All'));
    expect(mockPush.mock.calls).toEqual([
      ['/decks?view=browse&sort=popular&format=PAUPER'],
      ['/decks?view=browse&sort=newest'],
    ]);
  });

  test('"More" shows the formats without rule checks; an unknown format in the address is ignored', async () => {
    fakeApi.on('GET', '/decks/popular', () => page([deck('9')]));
    show({ view: 'browse', format: 'NOT_A_FORMAT' });
    await screen.findByRole('button', { name: box('9') });
    expect(fakeApi.requestsTo('/decks/popular')[0].query).toEqual({ page: '0', size: '24' });
    expect(screen.queryByText('Vintage')).toBeNull();
    fireEvent.press(screen.getByText('More'));
    expect(screen.getByText('Vintage')).toBeTruthy();
  });

  test('loads further pages, shows a deck that comes twice once, and says how many there are', async () => {
    const first = Array.from({ length: 24 }, (_, i) => deck(`a${i}`));
    fakeApi.on('GET', '/decks/popular', ({ query }) =>
      query.page === '0' ? page(first, { last: false, total: 26 }) : page([first[23], deck('b1'), deck('b2')], { number: 1, total: 26 })
    );
    show({ view: 'browse' });
    await screen.findByRole('button', { name: box('a0') });
    expect(screen.getByText('26 decks').props.accessibilityLiveRegion).toBe('polite');

    act(() => screen.UNSAFE_getByType(FlatList).props.onEndReached());
    await waitFor(() => expect(screen.UNSAFE_getByType(FlatList).props.data).toHaveLength(26));
  });

  test('a failed further page keeps the decks, and waits for Retry', async () => {
    fakeApi.on('GET', '/decks/popular', ({ query }) =>
      query.page === '0' ? page([deck('9')], { last: false, total: 2 }) : failure(503, 'DMD032')
    );
    show({ view: 'browse' });
    await screen.findByRole('button', { name: box('9') });
    act(() => screen.UNSAFE_getByType(FlatList).props.onEndReached());
    expect(await screen.findByText("The next decks didn't load.")).toBeTruthy();
    expect(screen.getByRole('button', { name: box('9') })).toBeTruthy();

    const asked = fakeApi.requestsTo('/decks/popular').length;
    act(() => screen.UNSAFE_getByType(FlatList).props.onEndReached());
    expect(fakeApi.requestsTo('/decks/popular')).toHaveLength(asked);
  });

  test('loading, then empty for a format', async () => {
    fakeApi.on('GET', '/decks/popular', () => page([]));
    show({ view: 'browse', format: 'PAUPER' });
    expect(screen.getByLabelText('Loading decks')).toBeTruthy();
    expect(await screen.findByText('No public Pauper decks yet.')).toBeTruthy();
    expect(screen.getByText('0 decks')).toBeTruthy();
  });

  test('an error offers Retry', async () => {
    fakeApi.on('GET', '/decks/popular', () => failure(503, 'DMD032'));
    show({ view: 'browse' });
    expect(await screen.findByText(/The decks didn't load/)).toBeTruthy();
    expect(screen.getByText('Retry')).toBeTruthy();
  });
});

test('on a phone a change is made in place, so Back leaves Decks, and the list starts at its top', async () => {
  Platform.OS = native;
  const scrollTo = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {});
  fakeApi.on('GET', '/decks/popular', () => page([deck('9')]));
  const shown = show({ view: 'browse', format: 'PAUPER' });
  await screen.findByRole('button', { name: box('9') });

  fireEvent.press(screen.getByText('All'));
  fireEvent.press(screen.getByText('My decks'));
  expect(mockPush).not.toHaveBeenCalled();
  expect(mockSetParams.mock.calls).toEqual([
    [{ view: 'browse', sort: 'popular', format: undefined }],
    [{ view: 'mine', sort: undefined, format: undefined }],
  ]);

  expect(scrollTo).not.toHaveBeenCalled();
  mockParams = { view: 'browse' };
  shown.rerender(app());
  expect(scrollTo.mock.calls).toEqual([[{ offset: 0, animated: false }]]);
  await screen.findByRole('button', { name: box('9') });
  scrollTo.mockRestore();
});

test('coming back from a deck returns to the same place, once, and only in the same list', async () => {
  fakeApi.on('GET', '/decks/popular', () => page(Array.from({ length: 24 }, (_, i) => deck(`a${i}`))));
  const scrollTo = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {});
  const list = () => screen.UNSAFE_getByType(FlatList).props;
  const layOut = () =>
    act(() => {
      list().onLayout({ nativeEvent: { layout: { height: 800 } } });
      list().onContentSizeChange(390, 4000);
    });

  const left = show({ view: 'browse' });
  await screen.findByRole('button', { name: box('a0') });
  act(() => list().onScroll({ nativeEvent: { contentOffset: { y: 900 } } }));
  fireEvent.press(screen.getByRole('button', { name: box('a0') }));
  left.unmount();

  mockParams = { view: 'browse', format: 'PAUPER' };
  const other = mount();
  await screen.findByRole('button', { name: box('a0') });
  layOut();
  expect(scrollTo).not.toHaveBeenCalled();
  other.unmount();

  mockParams = { view: 'browse' };
  mount();
  await screen.findByRole('button', { name: box('a0') });
  layOut();
  layOut();
  expect(scrollTo.mock.calls).toEqual([[{ offset: 900, animated: false }]]);
  scrollTo.mockRestore();
});

test.each([
  // Phones 320, 360, 375 and 390 wide.
  [272, 1],
  [312, 2],
  [327, 2],
  [342, 2],
  [720, 3],
  [1232, 6],
])('a row %i wide holds %i columns that fit', (room, columns) => {
  const grid = deckColumns(room);
  expect(grid.columns).toBe(columns);
  expect(grid.boxWidth * columns + 16 * (columns - 1)).toBeLessThanOrEqual(room);
});

test.each([272, 342])('a row %i wide is as tall as the list counts it, with one column or two', async (room) => {
  fakeApi.on('GET', '/decks/popular', () => page([deck('1'), deck('2'), deck('3')]));
  show({ view: 'browse' });
  await screen.findByRole('button', { name: box('1') });
  fireEvent(screen.getByText('Decks', { exact: true }).parent!, 'layout', { nativeEvent: { layout: { width: room } } });

  const list = screen.UNSAFE_getByType(FlatList).props;
  const { boxWidth } = deckColumns(room);
  // A box is its cover, the strip under it (4 + 44) and the gap below.
  const drawn = list.renderItem({ item: deck('1') });
  expect(list.numColumns).toBe(deckColumns(room).columns);
  expect(list.getItemLayout(null, 1).length).toBeCloseTo((boxWidth * 88) / 63 + 48 + drawn.props.style.marginBottom);
  expect(list.columnWrapperStyle?.marginBottom).toBeUndefined();
});
