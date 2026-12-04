import { fireEvent, screen } from "@testing-library/react-native";
import { FlatList, PixelRatio, StyleSheet } from "react-native";

import { CardGrid, IMAGE_FADE_MS } from "@/components/card-grid";
import type { CardDto } from "@/lib/queries/cards";
import { palette } from "@/lib/tokens";
import { renderWithQuery } from "@/test/render-with-query";

const mockWindow = { width: 360, height: 800 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ ...mockWindow, scale: 2, fontScale: 1 }),
}));

const card = (n: number): CardDto => ({
  id: `c${n}`,
  oracle_id: `o${n}`,
  name: `Card ${n}`,
  multiface: false,
  default_art: { image_uris: { small: `small-${n}`, normal: `normal-${n}`, large: `large-${n}` } },
});
const cards = (count: number) => Array.from({ length: count }, (_, i) => card(i));

const faceStyle = (index = 0) => StyleSheet.flatten(screen.getAllByTestId("card-face")[index].props.style);
const columns = () => screen.UNSAFE_getByType(FlatList).props.numColumns as number;

beforeEach(() => {
  jest.spyOn(PixelRatio, "get").mockReturnValue(2);
});

afterEach(() => {
  jest.restoreAllMocks();
  mockWindow.width = 360;
});

test("a phone has three columns, and a face follows its column at 63:88 on lair-700 (D106)", () => {
  renderWithQuery(<CardGrid cards={cards(6)} />);
  expect(columns()).toBe(3);
  const face = faceStyle();
  expect(Math.floor(face.width)).toBe(93);
  expect(face.height).toBeCloseTo((face.width * 88) / 63);
  expect(face.borderRadius).toBeCloseTo(face.width * 0.0475);
  expect(face.backgroundColor).toBe(palette.lair700);
});

test("a wide screen has as many columns as fit at card-md, and the faces grow to fill the row", () => {
  mockWindow.width = 1024;
  renderWithQuery(<CardGrid cards={cards(10)} />);
  expect(columns()).toBe(5);
  expect(Math.floor(faceStyle().width)).toBe(182);
});

test("a face asks for the image that fits its slot, and fades it in over quick", () => {
  renderWithQuery(<CardGrid cards={cards(1)} />);
  // 93 points at 2 pixels to the point is 186 pixels: the 488-pixel "normal".
  const image = screen.getByTestId("card-face-image", { includeHiddenElements: true });
  expect(JSON.stringify(image.props)).toContain("normal-0");
  expect(image.props.transition).toEqual({ duration: IMAGE_FADE_MS });
  expect(IMAGE_FADE_MS).toBe(150);
});

test("while it loads it shows face placeholders of the same size, and no cards", () => {
  renderWithQuery(<CardGrid cards={cards(3)} loading />);
  const placeholders = screen.getAllByTestId("face-placeholder");
  expect(placeholders).toHaveLength(12);
  expect(Math.floor(StyleSheet.flatten(placeholders[0].props.style).width)).toBe(93);
  expect(screen.queryAllByTestId("card-face")).toHaveLength(0);
});

test("a long grid draws only the faces near the screen", () => {
  renderWithQuery(<CardGrid cards={cards(300)} />);
  const drawn = screen.getAllByTestId("card-face").length;
  expect(drawn).toBeGreaterThan(0);
  expect(drawn).toBeLessThan(100);
});

test("a press on a face hands its card to the grid's owner", () => {
  const onCardPress = jest.fn();
  renderWithQuery(<CardGrid cards={cards(2)} onCardPress={onCardPress} />);
  fireEvent.press(screen.getByRole("button", { name: "Card 1" }));
  expect(onCardPress).toHaveBeenCalledWith(card(1));
});
