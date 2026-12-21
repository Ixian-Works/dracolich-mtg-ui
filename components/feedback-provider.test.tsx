import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { getAnimatedStyle, makeMutable } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FeedbackProvider } from "@/components/feedback-provider";
import { GUEST } from "@/lib/copy";
import { showFeedback } from "@/lib/feedback";
import { setSidePanel } from "@/lib/side-panel";

// The icon font counts as loaded, so the icons draw at once and don't update after the test.
jest.mock("expo-font", () => ({
  ...jest.requireActual("expo-font"),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
}));

let mockReduceMotion = false;
// Every timing the toast starts, so a test can count the fades.
const mockTimings: number[] = [];
jest.mock("react-native-reanimated", () => {
  const actual = jest.requireActual("react-native-reanimated");
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useReducedMotion: () => mockReduceMotion,
    withTiming: (toValue: number, ...rest: unknown[]) => {
      mockTimings.push(toValue);
      return actual.withTiming(toValue, ...rest);
    },
  };
});

const mockWindow = { width: 1024, height: 768 };
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ ...mockWindow, scale: 1, fontScale: 1 }),
}));

const metrics = { frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 20, left: 0, right: 0, bottom: 34 } };

function renderApp() {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <FeedbackProvider>
        <Text>The page</Text>
      </FeedbackProvider>
    </SafeAreaProvider>,
  );
}

/** The toast's host: the view, above its title, that carries the z-index. */
function host(title: string) {
  let node = screen.getByText(title).parent;
  while (node && StyleSheet.flatten(node.props.style)?.zIndex !== 9999) node = node.parent;
  return node!;
}

function hostStyle(title: string) {
  return StyleSheet.flatten(host(title).props.style);
}

/** The host's shift as reanimated has it now, not as it first rendered. */
function hostShift(title: string) {
  return (getAnimatedStyle(host(title)) as { transform?: unknown }).transform;
}

/** The view that moves the toast: the one carrying its width cap. */
function toastMotion(title: string) {
  let node = screen.getByText(title).parent;
  while (node && StyleSheet.flatten(node.props.style)?.maxWidth === undefined) node = node.parent;
  return node!;
}

function toastStyle(title: string) {
  let node = screen.getByText(title).parent;
  while (node && StyleSheet.flatten(node.props.style)?.maxWidth === undefined) node = node.parent;
  return StyleSheet.flatten(node?.props.style);
}

/** Lets reanimated run its next frame, where an animated style catches up with its shared values. */
function nextFrame() {
  act(() => {
    jest.advanceTimersByTime(16);
  });
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  mockReduceMotion = false;
  act(() => setSidePanel(null));
  jest.useRealTimers();
});

describe("the app's toast", () => {
  it("sits at the bottom on a wide screen, clear of the safe area", () => {
    mockWindow.width = 768;
    renderApp();
    act(() => {
      showFeedback({ kind: "error", title: "Couldn't save the favorite" });
    });

    const host = hostStyle("Couldn't save the favorite");
    expect(host).toMatchObject({ position: "absolute", bottom: 34 + 24, left: 16, right: 16 });
    expect(host.top).toBeUndefined();
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ maxWidth: 480 });
    expect(toastStyle("Couldn't save the favorite").width).toBeUndefined();
  });

  it("stays at the top below 768, as it was", () => {
    mockWindow.width = 767;
    renderApp();
    act(() => {
      showFeedback({ kind: "error", title: "Couldn't save the favorite" });
    });

    const host = hostStyle("Couldn't save the favorite");
    expect(host).toMatchObject({ position: "absolute", top: 20 + 12, left: 12, right: 12 });
    expect(host.bottom).toBeUndefined();
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ width: "100%", maxWidth: 420 });
  });

  it("fits the area left of an open side panel, and follows the panel in and out (D170)", () => {
    mockWindow.width = 768;
    const progress = makeMutable(0);
    renderApp();
    act(() => {
      showFeedback({ kind: "error", title: "Couldn't save the favorite" });
    });

    // The panel opens: the toast fits what it leaves at once, and moves as the panel comes in.
    act(() => setSidePanel({ width: 440, onScreen: true, progress }));
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ maxWidth: 296 });
    act(() => {
      progress.value = 0.5;
    });
    nextFrame();
    expect(hostShift("Couldn't save the favorite")).toEqual([{ translateX: -110 }]);
    act(() => {
      progress.value = 1;
    });
    nextFrame();
    // Half the panel to the left: at 768 the host's centre is 384, the area's 164.
    expect(hostShift("Couldn't save the favorite")).toEqual([{ translateX: -220 }]);

    // It closes: the toast moves back as the panel goes, and keeps the area's
    // width until the panel is off the screen, so it never runs off the left edge.
    act(() => {
      progress.value = 0.5;
    });
    nextFrame();
    expect(hostShift("Couldn't save the favorite")).toEqual([{ translateX: -110 }]);
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ maxWidth: 296 });
    act(() => {
      progress.value = 0;
    });
    act(() => setSidePanel({ width: 440, onScreen: false, progress }));
    nextFrame();
    expect(hostShift("Couldn't save the favorite")).toEqual([{ translateX: -0 }]);
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ maxWidth: 480 });
  });

  it("doesn't move on a phone, panel or not", () => {
    mockWindow.width = 767;
    const progress = makeMutable(0);
    renderApp();
    act(() => {
      showFeedback({ kind: "error", title: "Couldn't save the favorite" });
      setSidePanel({ width: 440, onScreen: true, progress });
    });
    act(() => {
      progress.value = 1;
    });
    nextFrame();

    expect(hostShift("Couldn't save the favorite")).toEqual([{ translateX: 0 }]);
    expect(toastStyle("Couldn't save the favorite")).toMatchObject({ maxWidth: 420 });
  });

  it("keeps Undo a button that undoes and closes the toast", () => {
    mockWindow.width = 1024;
    const undo = jest.fn();
    renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Removed from favorites", autoCloseMs: 0, action: { label: "Undo", onPress: undo } });
    });
    act(() => {
      jest.advanceTimersByTime(300); // it has finished entering
    });

    fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(undo).toHaveBeenCalledTimes(1);
    // On a wide screen it fades where it is over `quick`, 150 ms, then goes.
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(screen.getByText("Removed from favorites")).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(screen.queryByText("Removed from favorites")).toBeNull();
  });

  it("starts its fade once, however often the page draws during it", () => {
    mockWindow.width = 1024;
    const view = renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Removed from favorites", autoCloseMs: 0, action: { label: "Undo", onPress: () => {} } });
    });
    act(() => {
      jest.advanceTimersByTime(300); // it has finished entering
    });
    mockTimings.length = 0;
    fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    // The page draws again on every frame of the 150 ms fade.
    for (let frame = 0; frame < 12; frame += 1) {
      view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <FeedbackProvider>
            <Text>{`The page, frame ${frame}`}</Text>
          </FeedbackProvider>
        </SafeAreaProvider>,
      );
      nextFrame();
    }

    expect(mockTimings.filter((to) => to === 0)).toHaveLength(1);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(screen.queryByText("Removed from favorites")).toBeNull();
  });

  it("closes a fading toast when the window turns narrow during the fade", () => {
    mockWindow.width = 1024;
    const view = renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Removed from favorites", autoCloseMs: 0, action: { label: "Undo", onPress: () => {} } });
    });
    act(() => {
      jest.advanceTimersByTime(300); // it has finished entering
    });
    fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    // The window turns narrow before the fade has ended.
    expect(screen.getByText("Removed from favorites")).toBeTruthy();
    mockWindow.width = 767;
    view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <FeedbackProvider>
          <Text>The page, now narrow</Text>
        </FeedbackProvider>
      </SafeAreaProvider>,
    );
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(screen.queryByText("Removed from favorites")).toBeNull();
  });

  // Alia, on #74: the title wraps and is never cut, so a long name keeps what
  // happened to it. This replaces #69's three lines.
  it.each(["loading", "success", "error", "info"] as const)("never cuts the title of a toast that says %s, wide or narrow", (kind) => {
    const title = GUEST.gone(["The Ur-Dragon and all of its many, many children"]);
    for (const width of [1024, 390]) {
      mockWindow.width = width;
      const view = renderApp();
      act(() => {
        showFeedback({ kind, title, autoCloseMs: 0 });
      });
      expect(screen.getByText(title).props.numberOfLines).toBeUndefined();
      view.unmount();
    }
  });

  it("closes a phone's toast at once, as it did", () => {
    mockWindow.width = 767;
    const undo = jest.fn();
    renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Removed from favorites", autoCloseMs: 0, action: { label: "Undo", onPress: undo } });
    });
    act(() => {
      jest.advanceTimersByTime(300); // it has finished entering
    });

    fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(undo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Removed from favorites")).toBeNull();
  });

  it("rises 16 points into place on a wide screen", () => {
    mockWindow.width = 1024;
    renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Saved", autoCloseMs: 0 });
    });
    const motion = () => getAnimatedStyle(toastMotion("Saved")) as { opacity: number; transform: { translateY: number }[] };

    expect(motion().transform[0].translateY).toBe(16);
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(motion()).toMatchObject({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  it("appears and goes without travel when less motion is asked for", () => {
    mockWindow.width = 1024;
    mockReduceMotion = true;
    renderApp();
    act(() => {
      showFeedback({ kind: "success", title: "Saved", autoCloseMs: 0 });
    });
    const motion = () => getAnimatedStyle(toastMotion("Saved")) as { opacity: number; transform: { translateY: number }[] };

    expect(motion().transform[0].translateY).toBe(0);
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(motion()).toMatchObject({ opacity: 1, transform: [{ translateY: 0 }] });
  });
});
