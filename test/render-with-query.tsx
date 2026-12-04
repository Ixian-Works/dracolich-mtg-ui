// Renders with a fresh TanStack Query client, for components whose parts
// query the service, such as a card strip's mana symbols. The symbols aren't
// found, so each draws its raw text.

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactElement, ReactNode } from "react";

import { failure, fakeApi } from "./fake-api";

export function renderWithQuery(ui: ReactElement) {
  fakeApi.on("GET", "/symbols", () => failure(404, "DMD404"));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...render(ui, { wrapper }) };
}
