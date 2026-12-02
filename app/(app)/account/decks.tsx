// The old address of My decks, kept for saved links. The decks are one screen
// now, with My decks as one of its views.

import { Redirect } from "expo-router";

export default function MyDecksRedirect() {
  return <Redirect href={"/decks?view=mine" as any} />;
}
