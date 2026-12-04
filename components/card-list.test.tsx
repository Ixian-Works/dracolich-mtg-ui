import { act, fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { CardList, topPadding } from "@/components/card-list";
import type { DeckCardDto } from "@/lib/queries/decks";
import { requestScrollToTop } from "@/lib/scroll-to-top";
import { palette } from "@/lib/tokens";
import { renderWithQuery } from "@/test/render-with-query";

const card = (n: number): DeckCardDto => ({ card_id: `c${n}`, name: `Card ${n}`, type_line: "Creature", count: 1 });
const cards = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => card(from + i));

const scroll = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y }, contentSize: { width: 360, height: 5000 }, layoutMeasurement: { width: 360, height: 640 } } });

test("a flat list draws a strip for each card, with no headers", () => {
  renderWithQuery(<CardList cards={cards(0, 3)} />);
  expect(screen.getAllByTestId("card-strip")).toHaveLength(3);
  expect(screen.queryByRole("header")).toBeNull();
});

test("each group has a header that names it and counts it, as a heading", () => {
  renderWithQuery(
    <CardList
      groups={[
        { key: "creatures", title: "Creatures", cards: cards(0, 2) },
        { key: "lands", title: "Lands", cards: cards(2, 5) },
        { key: "empty", title: "Instants", cards: [] },
      ]}
    />,
  );
  expect(screen.getByRole("header", { name: "Creatures, 2" })).toBeTruthy();
  expect(screen.getByRole("header", { name: "Lands, 3" })).toBeTruthy();
  // A group with no cards has no header.
  expect(screen.queryByRole("header", { name: /Instants/ })).toBeNull();
});

test("a header is opaque on its surface, with a hairline rule only while stuck (D105)", () => {
  renderWithQuery(
    <CardList
      surface="panel"
      groups={[
        { key: "a", title: "Creatures", cards: cards(0, 2) },
        { key: "b", title: "Lands", cards: cards(2, 4) },
      ]}
    />,
  );
  const header = () => screen.getByRole("header", { name: "Creatures, 2" });
  expect(header()).toHaveStyle({ height: 40, backgroundColor: palette.lair800, borderBottomColor: palette.lair800 });

  const list = screen.UNSAFE_getByProps({ stickySectionHeadersEnabled: true });
  act(() => fireEvent.scroll(list, scroll(10)));
  expect(header()).toHaveStyle({ borderBottomColor: palette.hairline });
  expect(screen.getByRole("header", { name: "Lands, 2" })).toHaveStyle({ borderBottomColor: palette.lair800 });

  act(() => fireEvent.scroll(list, scroll(0)));
  expect(header()).toHaveStyle({ borderBottomColor: palette.lair800 });
});

test("a header on a page is lair-900", () => {
  renderWithQuery(<CardList groups={[{ key: "a", title: "Creatures", cards: cards(0, 1) }]} />);
  expect(screen.getByRole("header", { name: "Creatures, 1" })).toHaveStyle({ backgroundColor: palette.lair900 });
});

test("while it loads it shows strip placeholders, not a spinner and not the cards (D106)", () => {
  renderWithQuery(<CardList cards={cards(0, 3)} loading loadingLabel="Loading the deck" />);
  expect(screen.getAllByTestId("strip-placeholder-row")).toHaveLength(8);
  expect(screen.getByLabelText("Loading the deck")).toBeTruthy();
  expect(screen.queryAllByTestId("card-strip")).toHaveLength(0);
});

test("with no cards it shows what it was given for empty", () => {
  renderWithQuery(<CardList cards={[]} empty={<Text className="text-body">No cards matched.</Text>} />);
  expect(screen.getByText("No cards matched.")).toBeTruthy();
});

test("a long list draws only the strips near the screen", () => {
  renderWithQuery(<CardList cards={cards(0, 300)} />);
  const drawn = screen.getAllByTestId("card-strip").length;
  expect(drawn).toBeGreaterThan(0);
  expect(drawn).toBeLessThan(60);
});

test("a press on a strip hands its card to the list's owner", () => {
  const onCardPress = jest.fn();
  renderWithQuery(<CardList cards={cards(0, 2)} onCardPress={onCardPress} />);
  fireEvent.press(screen.getByRole("button", { name: "1 Card 1, Creature" }));
  expect(onCardPress).toHaveBeenCalledWith(card(1));
});

test("pressing its navigation item again scrolls it to the top", () => {
  renderWithQuery(<CardList cards={cards(0, 50)} scrollToTopHref="/cards" />);
  const list = screen.UNSAFE_getByProps({ stickySectionHeadersEnabled: false });
  const scrollTo = jest.fn();
  jest.spyOn(list.instance, "getScrollResponder").mockReturnValue({ scrollTo } as never);
  act(() => requestScrollToTop("/decks"));
  expect(scrollTo).not.toHaveBeenCalled();
  act(() => requestScrollToTop("/cards"));
  expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
});

test("a header at rest below the content's top padding has no rule until the list passes it", () => {
  renderWithQuery(
    <CardList
      contentContainerStyle={{ paddingVertical: 24 }}
      groups={[{ key: "a", title: "Creatures", cards: cards(0, 2) }]}
    />,
  );
  const list = screen.UNSAFE_getByProps({ stickySectionHeadersEnabled: true });
  act(() => fireEvent.scroll(list, scroll(10)));
  expect(screen.getByRole("header", { name: "Creatures, 2" })).toHaveStyle({ borderBottomColor: palette.lair900 });
  act(() => fireEvent.scroll(list, scroll(25)));
  expect(screen.getByRole("header", { name: "Creatures, 2" })).toHaveStyle({ borderBottomColor: palette.hairline });
});

test("the top padding is paddingTop, else paddingVertical, else padding", () => {
  expect(topPadding({ paddingTop: 8, paddingVertical: 24, padding: 4 })).toBe(8);
  expect(topPadding([{ padding: 4 }, { paddingVertical: 24 }])).toBe(24);
  expect(topPadding({ padding: 4 })).toBe(4);
  expect(topPadding(undefined)).toBe(0);
});
