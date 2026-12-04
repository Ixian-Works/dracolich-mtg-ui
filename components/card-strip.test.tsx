import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render as renderPlain, screen } from '@testing-library/react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import type { ReactElement, ReactNode } from 'react';

import {
  CardStrip,
  CardStripPlaceholder,
  measureNow,
  PEEK_REST_MS,
  PULSE_MIN_OPACITY,
  PULSE_PERIOD_MS,
  toStripCard,
} from '@/components/card-strip';
import type { CardDto } from '@/lib/queries/cards';
import type { DeckCardDto } from '@/lib/queries/decks';
import { palette, strip } from '@/lib/tokens';
import { failure, fakeApi } from '@/test/fake-api';

const libraryCard: CardDto = {
  id: 'card-1',
  oracle_id: 'oracle-1',
  name: 'Counterspell',
  multiface: false,
  default_face: { name: 'Counterspell', full_type: 'Instant', gameplay_property: { mana_cost: '{U}{U}' } },
  default_art: { image_uris: { art_crop: 'https://img.test/art.jpg', normal: 'https://img.test/full.jpg' } },
};

const deckCard: DeckCardDto = {
  card_id: 'card-2',
  name: 'Llanowar Elves',
  type_line: 'Creature — Elf Druid',
  mana_cost: '{G}',
  image_uri: { normal: 'https://img.test/elves-full.jpg' },
  count: 4,
};

let queryClient: QueryClient;
afterEach(() => queryClient?.clear());

// The cost's symbols aren't found, so each draws its raw text.
function render(ui: ReactElement) {
  fakeApi.on('GET', '/symbols', () => failure(404, 'DMD404'));
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderPlain(ui, { wrapper });
}

describe('toStripCard', () => {
  test('reads a library card', () => {
    expect(toStripCard(libraryCard)).toEqual({
      id: 'card-1',
      name: 'Counterspell',
      typeLine: 'Instant',
      manaCost: '{U}{U}',
      artCrop: 'https://img.test/art.jpg',
    });
  });

  test("reads a deck's card, with its count", () => {
    expect(toStripCard(deckCard)).toEqual({
      id: 'card-2',
      name: 'Llanowar Elves',
      typeLine: 'Creature — Elf Druid',
      manaCost: '{G}',
      artCrop: undefined,
      count: 4,
    });
  });
});

describe('CardStrip', () => {
  test('is strip-height tall, on lair-700 at rest, with the art crop in its window', () => {
    render(<CardStrip card={libraryCard} onPress={() => {}} />);
    expect(screen.getByTestId('card-strip')).toHaveStyle({ height: strip.height, backgroundColor: palette.lair700 });
    expect(JSON.stringify(screen.getByTestId('strip-art', { includeHiddenElements: true }).props)).toContain('https://img.test/art.jpg');
    expect(screen.getByText('Instant')).toBeTruthy();
  });

  test('a card without an art crop has an empty window, never the full image (D96)', () => {
    render(<CardStrip card={deckCard} />);
    expect(screen.queryByTestId('strip-art', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('strip-art-empty')).toHaveStyle({
      width: strip.artWidth,
      height: strip.artHeight,
      backgroundColor: palette.lair800,
      borderColor: palette.hairline,
    });
  });

  test('in the 320 rail there is no art window (D108)', () => {
    render(<CardStrip card={libraryCard} withoutArt />);
    expect(screen.queryByTestId('strip-art', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId('strip-art-empty')).toBeNull();
  });

  test('a strip narrower than 312 has no art window, with the cost or with the stepper', () => {
    const { rerender } = render(<CardStrip card={libraryCard} />);
    fireEvent(screen.getByTestId('card-strip'), 'layout', layout(311));
    expect(screen.queryByTestId('strip-art', { includeHiddenElements: true })).toBeNull();
    rerender(<CardStrip card={libraryCard} stepper={{ onAdd: () => {}, onRemove: () => {} }} />);
    expect(screen.queryByTestId('strip-art', { includeHiddenElements: true })).toBeNull();
  });

  test('a strip 312 wide keeps its art window', () => {
    render(<CardStrip card={libraryCard} />);
    fireEvent(screen.getByTestId('card-strip'), 'layout', layout(312));
    expect(screen.getByTestId('strip-art', { includeHiddenElements: true })).toBeTruthy();
  });

  test('tap opens the card; its button is named with the count, name and type line', () => {
    const onPress = jest.fn();
    render(<CardStrip card={deckCard} onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: '4 Llanowar Elves, Creature — Elf Druid' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('a long press peeks until it is let go', () => {
    const onPeek = jest.fn();
    const onPeekEnd = jest.fn();
    render(<CardStrip card={libraryCard} onPeek={onPeek} onPeekEnd={onPeekEnd} />);
    const button = screen.getByRole('button', { name: 'Counterspell, Instant' });
    fireEvent(button, 'longPress');
    expect(onPeek).toHaveBeenCalledTimes(1);
    expect(onPeekEnd).not.toHaveBeenCalled();
    fireEvent(button, 'pressOut');
    expect(onPeekEnd).toHaveBeenCalledTimes(1);
  });

  describe('with a pointer (D136)', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    test('peeks once the pointer has rested for quick, and ends when it leaves', () => {
      const onPeek = jest.fn();
      const onPeekEnd = jest.fn();
      render(<CardStrip card={libraryCard} onPeek={onPeek} onPeekEnd={onPeekEnd} />);
      const button = screen.getByRole('button', { name: 'Counterspell, Instant' });
      fireEvent(button, 'hoverIn');
      act(() => jest.advanceTimersByTime(PEEK_REST_MS - 1));
      expect(onPeek).not.toHaveBeenCalled();
      act(() => jest.advanceTimersByTime(1));
      expect(onPeek).toHaveBeenCalledTimes(1);
      fireEvent(button, 'hoverOut');
      expect(onPeekEnd).toHaveBeenCalledTimes(1);
    });

    test('a strip that goes while its peek is open ends the peek', () => {
      const onPeek = jest.fn();
      const onPeekEnd = jest.fn();
      const { unmount } = render(<CardStrip card={libraryCard} onPeek={onPeek} onPeekEnd={onPeekEnd} />);
      fireEvent(screen.getByRole('button', { name: 'Counterspell, Instant' }), 'longPress');
      expect(onPeek).toHaveBeenCalledTimes(1);
      unmount();
      expect(onPeekEnd).toHaveBeenCalledTimes(1);
    });

    test('a strip that goes with no peek open says nothing, and its waiting peek never opens', () => {
      const onPeek = jest.fn();
      const onPeekEnd = jest.fn();
      const { unmount } = render(<CardStrip card={libraryCard} onPeek={onPeek} onPeekEnd={onPeekEnd} />);
      fireEvent(screen.getByRole('button', { name: 'Counterspell, Instant' }), 'hoverIn');
      unmount();
      act(() => jest.advanceTimersByTime(1000));
      expect(onPeek).not.toHaveBeenCalled();
      expect(onPeekEnd).not.toHaveBeenCalled();
    });

    test('a pointer crossing the strip does not peek', () => {
      const onPeek = jest.fn();
      const onPeekEnd = jest.fn();
      render(<CardStrip card={libraryCard} onPeek={onPeek} onPeekEnd={onPeekEnd} />);
      const button = screen.getByRole('button', { name: 'Counterspell, Instant' });
      fireEvent(button, 'hoverIn');
      act(() => jest.advanceTimersByTime(100));
      fireEvent(button, 'hoverOut');
      act(() => jest.advanceTimersByTime(1000));
      expect(onPeek).not.toHaveBeenCalled();
      expect(onPeekEnd).not.toHaveBeenCalled();
    });
  });

  test('moves to lair-600 while pressed', () => {
    render(<CardStrip card={libraryCard} onPress={() => {}} />);
    const button = screen.getByRole('button', { name: 'Counterspell, Instant' });
    fireEvent(button, 'pressIn');
    expect(screen.getByTestId('card-strip')).toHaveStyle({ backgroundColor: palette.lair600 });
    fireEvent(button, 'pressOut');
    expect(screen.getByTestId('card-strip')).toHaveStyle({ backgroundColor: palette.lair700 });
  });

  test('a rule problem replaces the type line, and its icon describes it in full', () => {
    const problem = "Outside the commander's colours";
    render(<CardStrip card={libraryCard} problem={problem} />);
    expect(screen.queryByText('Instant')).toBeNull();
    expect(screen.getByText(problem)).toBeTruthy();
    expect(screen.getByTestId('strip-problem-icon').props.accessibilityLabel).toBe(problem);
    expect(screen.getByRole('button', { name: `Counterspell, ${problem}` })).toBeTruthy();
  });

  test('the cost shows at rest', () => {
    render(<CardStrip card={libraryCard} />);
    expect(screen.getByLabelText('{U}{U}')).toBeTruthy();
  });

  test('a cost of more than ten symbols drops to 12 points, five to a row', () => {
    const progenitus = { ...deckCard, mana_cost: '{W}{W}{U}{U}{B}{B}{R}{R}{G}{G}{1}' };
    render(<CardStrip card={progenitus} />);
    // 5 symbols of 12 and four gaps of 2.
    expect(screen.getByLabelText(progenitus.mana_cost)).toHaveStyle({ maxWidth: 68, flexWrap: 'wrap' });
  });

  test('a short cost is 16 points, five to a row', () => {
    render(<CardStrip card={libraryCard} />);
    // 5 symbols of 16 and four gaps of 2.
    expect(screen.getByLabelText('{U}{U}')).toHaveStyle({ maxWidth: 88 });
  });

  describe('while editing', () => {
    test('a stepper takes the place of the cost, its buttons beside the strip\'s, not inside it', () => {
      const onAdd = jest.fn();
      const onRemove = jest.fn();
      render(<CardStrip card={deckCard} stepper={{ onAdd, onRemove }} />);
      expect(screen.queryByLabelText('{G}')).toBeNull();
      fireEvent.press(screen.getByRole('button', { name: 'Add one Llanowar Elves' }));
      fireEvent.press(screen.getByRole('button', { name: 'Remove one Llanowar Elves' }));
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(onRemove).toHaveBeenCalledTimes(1);
      const main = screen.getByRole('button', { name: '4 Llanowar Elves, Creature — Elf Druid' });
      expect(main).not.toContainElement(screen.getByRole('button', { name: 'Add one Llanowar Elves' }));
    });

    test('the plus stops at the limit and says why', () => {
      const onAdd = jest.fn();
      const why = 'A commander deck holds one of each card.';
      render(<CardStrip card={deckCard} stepper={{ onAdd, onRemove: () => {}, addBlockedReason: why }} />);
      const plus = screen.getByRole('button', { name: 'Add one Llanowar Elves' });
      expect(plus).toBeDisabled();
      expect(plus.props.accessibilityHint).toBe(why);
      fireEvent.press(plus);
      expect(onAdd).not.toHaveBeenCalled();
    });

    test('each step is a 44-point target', () => {
      render(<CardStrip card={deckCard} stepper={{ onAdd: () => {}, onRemove: () => {} }} />);
      expect(screen.getByRole('button', { name: 'Remove one Llanowar Elves' })).toHaveStyle({ width: 44, height: 44 });
    });
  });
});

const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: strip.height } } });

describe('CardStripPlaceholder', () => {
  test('is the strip with an empty art window and two bars (D106)', () => {
    render(<CardStripPlaceholder />);
    expect(screen.getByTestId('card-strip-placeholder')).toHaveStyle({
      height: strip.height,
      backgroundColor: palette.lair700,
    });
    expect(screen.getByTestId('strip-art-empty')).toBeTruthy();
  });

  describe('its pulse', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    test('goes between 60% and 100% every 1.2 seconds, on the bars only', () => {
      render(<CardStripPlaceholder />);
      // In jest an animated style shared by two views is kept up to date on the last one only.
      const opacity = () =>
        (getAnimatedStyle(screen.getAllByTestId('strip-placeholder-bar').at(-1)!) as { opacity: number }).opacity;
      expect(PULSE_MIN_OPACITY).toBe(0.6);
      expect(PULSE_PERIOD_MS).toBe(1200);
      act(() => jest.advanceTimersByTime(PULSE_PERIOD_MS / 2));
      expect(opacity()).toBeCloseTo(0.6, 2);
      act(() => jest.advanceTimersByTime(PULSE_PERIOD_MS / 2));
      expect(opacity()).toBeCloseTo(1, 2);
      expect(screen.getByTestId('card-strip-placeholder')).not.toHaveStyle({ opacity: expect.anything() });
    });
  });

  test('narrower than 312 it has no art window either', () => {
    render(<CardStripPlaceholder />);
    fireEvent(screen.getByTestId('card-strip-placeholder'), 'layout', layout(311));
    expect(screen.queryByTestId('strip-art-empty')).toBeNull();
  });
});

describe('measureNow', () => {
  test('reads a web node\'s width before paint', () => {
    const onWidth = jest.fn();
    measureNow({ getBoundingClientRect: () => ({ width: 302 }) }, onWidth);
    expect(onWidth).toHaveBeenCalledWith(302);
  });

  test('reads a native node\'s width through measure', () => {
    const onWidth = jest.fn();
    measureNow({ measure: (callback) => callback(0, 0, 311) }, onWidth);
    expect(onWidth).toHaveBeenCalledWith(311);
  });

  test('ignores a node not laid out yet', () => {
    const onWidth = jest.fn();
    measureNow({ getBoundingClientRect: () => ({ width: 0 }) }, onWidth);
    measureNow(null, onWidth);
    expect(onWidth).not.toHaveBeenCalled();
  });
});
