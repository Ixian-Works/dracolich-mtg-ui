import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { ColorIdentity } from '@/components/color-identity';
import { RarityMark } from '@/components/rarity-mark';
import { answerSymbols, fakeApi } from '@/test/fake-api';

function renderWithQueries(element: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

beforeEach(answerSymbols);

/** Waits until every symbol has loaded: the raw `{W}` shown meanwhile is gone. */
async function symbolsLoaded() {
  await waitFor(() => expect(screen.queryByText(/^\{.\}$/, { includeHiddenElements: true })).toBeNull());
}

test('an identity is one image with one label, its symbols hidden', async () => {
  renderWithQueries(<ColorIdentity colors={['B', 'W', 'U', 'B']} size={16} hasCards />);
  // While they load, each symbol shows its raw token: in WUBRG order, once each.
  const tokens = screen.getAllByText(/^\{.\}$/, { includeHiddenElements: true }).map((t) => t.props.children);
  expect(tokens).toEqual(['{W}', '{U}', '{B}']);
  await symbolsLoaded();

  const identity = screen.getByRole('image', { name: 'White, blue, black' });
  expect(identity).toBeTruthy();
  // Each symbol is hidden, so a screen reader hears the label once, not "one {W} mana".
  expect(screen.queryByLabelText(/mana/)).toBeNull();
  expect(screen.getAllByRole('image')).toHaveLength(1);
  // Asked for once each.
  expect(fakeApi.requestsTo('/symbols').map((r) => r.query.symbol).sort()).toEqual(['{B}', '{U}', '{W}']);
});

test('a deck with cards and no colours is colourless and shows {C}', async () => {
  renderWithQueries(<ColorIdentity colors={[]} size={20} hasCards />);
  await symbolsLoaded();

  expect(screen.getByRole('image', { name: 'Colorless' })).toBeTruthy();
  expect(fakeApi.requestsTo('/symbols').map((r) => r.query.symbol)).toEqual(['{C}']);
});

test('a deck with no cards shows no identity', () => {
  renderWithQueries(<ColorIdentity colors={[]} size={16} hasCards={false} />);

  expect(screen.queryByRole('image')).toBeNull();
  expect(fakeApi.requests).toEqual([]);
});

test('a rarity mark without room for its word is labelled with it', () => {
  render(<RarityMark rarity="mythic" />);

  expect(screen.getByRole('image', { name: 'Mythic' })).toBeTruthy();
  expect(screen.getByText('M')).toBeTruthy();
});

test('a rarity mark with its word shows the word beside the letter', () => {
  render(<RarityMark rarity="bonus" withWord />);

  expect(screen.getByLabelText('Special')).toBeTruthy();
  expect(screen.getByText('S')).toBeTruthy();
  expect(screen.getByText('Special')).toBeTruthy();
});

test('an unknown rarity shows no mark', () => {
  render(<RarityMark rarity="timeshifted" withWord />);

  expect(screen.toJSON()).toBeNull();
});
