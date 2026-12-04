import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Pressable, Text } from 'react-native';

import { DeckTile } from '@/components/deck-tile';
import type { DeckDto } from '@/lib/queries/decks';
import { answerSymbols, fakeApi } from '@/test/fake-api';

beforeEach(answerSymbols);

/** Waits until every symbol has loaded: the raw `{W}` shown meanwhile is gone. */
async function symbolsLoaded() {
  await waitFor(() => expect(screen.queryByText(/^\{.\}$/, { includeHiddenElements: true })).toBeNull());
}

function renderWithQueries(element: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

const deck: DeckDto = { id: 'deck-9', name: 'Mono Red', colors: ['R'] };

test("the strip's control is beside the cover's button, not inside it", () => {
  renderWithQueries(
    <DeckTile
      deck={deck}
      footer={
        <Pressable accessibilityRole="togglebutton" accessibilityLabel="Favorite Mono Red">
          <Text>★</Text>
        </Pressable>
      }
    />
  );

  const cover = screen.getByRole('button', { name: 'Mono Red' });
  // A control inside an accessible parent isn't offered on its own by VoiceOver.
  expect(within(cover).queryByRole('togglebutton')).toBeNull();
  expect(screen.getByRole('togglebutton', { name: 'Favorite Mono Red' })).toBeTruthy();
});

test('a mono-black deck reads as black, in its strip', async () => {
  renderWithQueries(<DeckTile deck={{ id: 'deck-1', name: 'Mono Black', colors: ['B'], card_count: 60 }} footer={null} />);

  await symbolsLoaded();
  expect(screen.getByRole('image', { name: 'Black' })).toBeTruthy();
});

test('a five-colour deck reads its colours in WUBRG order', async () => {
  renderWithQueries(
    <DeckTile deck={{ id: 'deck-5', name: 'Rainbow', colors: ['G', 'R', 'B', 'U', 'W'], card_count: 100 }} />
  );

  await symbolsLoaded();
  expect(screen.getByRole('image', { name: 'White, blue, black, red, green' })).toBeTruthy();
});

test('a deck with cards and no colours is colourless; an empty one shows no identity', async () => {
  const { unmount } = renderWithQueries(<DeckTile deck={{ id: 'deck-c', name: 'Artifacts', colors: [], card_count: 60 }} />);
  await symbolsLoaded();
  expect(screen.getByRole('image', { name: 'Colorless' })).toBeTruthy();
  unmount();

  renderWithQueries(<DeckTile deck={{ id: 'deck-e', name: 'New deck', colors: [] }} />);
  expect(screen.queryByRole('image')).toBeNull();
  expect(fakeApi.requestsTo('/symbols').map((r) => r.query.symbol)).toEqual(['{C}']);
});

test("without a strip, the cover's label says the colours, since iOS reads only the label", async () => {
  renderWithQueries(<DeckTile deck={{ id: 'deck-2', name: 'Azorius', format: 'MODERN', colors: ['U', 'W'], card_count: 60 }} />);
  await symbolsLoaded();

  expect(screen.getByRole('button', { name: 'Azorius, Modern, White, blue' })).toBeTruthy();
});

test("with a strip, the cover's label leaves the colours to the strip", async () => {
  renderWithQueries(<DeckTile deck={{ id: 'deck-2', name: 'Azorius', colors: ['U', 'W'], card_count: 60 }} footer={<Text>★</Text>} />);
  await symbolsLoaded();

  expect(screen.getByRole('button', { name: 'Azorius' })).toBeTruthy();
  expect(screen.getByRole('image', { name: 'White, blue' })).toBeTruthy();
});
