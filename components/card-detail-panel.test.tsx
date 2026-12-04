import { render, screen } from "@testing-library/react-native";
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
  return <Text>{panel ? `${panel.width} ${panel.open ? "open" : "closed"}` : "no panel"}</Text>;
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
  it("says its width and whether it is open, for as long as it is on the page", () => {
    const { rerender, unmount } = render(page(null));
    expect(screen.getByText("440 closed")).toBeTruthy();

    rerender(page("card-1"));
    expect(screen.getByText("440 open")).toBeTruthy();

    rerender(page(null));
    expect(screen.getByText("440 closed")).toBeTruthy();

    unmount();
    render(<ToastsView />);
    expect(screen.getByText("no panel")).toBeTruthy();
  });
});
