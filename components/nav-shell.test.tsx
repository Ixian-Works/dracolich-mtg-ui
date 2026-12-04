import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform, Pressable, Text } from "react-native";

import { ReselectLink } from "@/components/nav-shell";
import { useScrollToTop } from "@/lib/scroll-to-top";

// The Link records the props it was given. With `asChild`, expo-router's Link
// hands its own `onPress` to the child, which is what the press runs here.
const linkProps: Record<string, unknown>[] = [];
jest.mock("expo-router", () => {
  const { cloneElement } = jest.requireActual("react");
  return {
    Link: (props: { onPress?: () => void; children: React.ReactElement }) => {
      linkProps.push(props);
      return cloneElement(props.children, { onPress: props.onPress });
    },
    usePathname: () => "/cards",
    useRouter: () => ({ push: jest.fn() }),
  };
});

function List({ onTop }: { onTop: () => void }) {
  useScrollToTop("/cards", onTop);
  return null;
}

function renderLink(current: boolean) {
  const onTop = jest.fn();
  render(
    <>
      <List onTop={onTop} />
      <ReselectLink href="/cards" current={current}>
        <Pressable accessibilityRole="link">
          <Text className="text-body">Cards</Text>
        </Pressable>
      </ReselectLink>
    </>,
  );
  return onTop;
}

const platform = Platform.OS;

beforeEach(() => {
  linkProps.length = 0;
});

afterEach(() => {
  Platform.OS = platform;
});

test("pressing the item of the screen you are on brings its list to the top", () => {
  const onTop = renderLink(true);
  fireEvent.press(screen.getByRole("link"));
  expect(onTop).toHaveBeenCalledTimes(1);
});

test("pressing the item of another screen leaves that screen's list alone", () => {
  const onTop = renderLink(false);
  fireEvent.press(screen.getByRole("link"));
  expect(onTop).not.toHaveBeenCalled();
});

test("on the web the Link gets no onPress of its own, so its navigation stays the router's", () => {
  // Given an onPress, the Link's child takes the click from the anchor and the
  // browser reloads the page (#80).
  Platform.OS = "web";
  renderLink(true);
  expect(linkProps.length).toBeGreaterThan(0);
  linkProps.forEach((props) => expect(props.onPress).toBeUndefined());
});
