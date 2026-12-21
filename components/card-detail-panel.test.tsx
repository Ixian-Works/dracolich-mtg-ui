import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { CardDetailPanel } from "@/components/card-detail-panel";
import { useSidePanel } from "@/lib/side-panel";

// The card's own content fetches it; this test is about the panel around it.
jest.mock("@/components/card-detail-content", () => ({ CardDetailContent: () => null }));
jest.mock("expo-font", () => ({
  ...jest.requireActual("expo-font"),
  isLoaded: () => true,
  loadAsync: () => Promise.resolve(),
}));

/** What the app's toast reads of the panel (D170). */
function ToastsView() {
  const panel = useSidePanel();
  return <Text>{panel ? `${panel.width} ${panel.onScreen ? "on screen" : "off screen"}` : "no panel"}</Text>;
}

function page(cardId: string | null) {
  return (
    <>
      <CardDetailPanel cardId={cardId} onClose={() => {}} width={440} />
      <ToastsView />
    </>
  );
}

describe("the card's side panel, for the toast", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("says its width, and whether it is on the screen until it has finished closing", () => {
    const { rerender, unmount } = render(page(null));
    expect(screen.getByText("440 off screen")).toBeTruthy();

    rerender(page("card-1"));
    expect(screen.getByText("440 on screen")).toBeTruthy();

    // Closing takes 220 ms; the panel is on the screen until it has gone.
    rerender(page(null));
    expect(screen.getByText("440 on screen")).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(screen.getByText("440 off screen")).toBeTruthy();

    unmount();
    render(<ToastsView />);
    expect(screen.getByText("no panel")).toBeTruthy();
  });
});
