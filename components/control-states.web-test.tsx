// What a browser gets for each kind of control: drawn with react-native-web
// into a real DOM, so a state that only React Native understands fails here.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Platform, Pressable, Text } from 'react-native';

import SettingsScreen from '@/app/(app)/account/settings';
import LoginScreen from '@/app/login';
import { SecondaryButton } from '@/components/buttons';
import { FavoriteToggle } from '@/components/favorite-toggle';
import { Chip } from '@/components/filter-chips';
import { SetTypePicker } from '@/components/set-type-picker';
import { ToggleSwitch } from '@/components/toggle-switch';
import { ViewTabs } from '@/components/view-tabs';
import { controlState, currentPage } from '@/lib/a11y';
import { AuthProvider } from '@/lib/auth';
import { fakeApi, ok } from '@/test/fake-api';
import { accessTokenExpiringIn, storeTokens } from '@/test/tokens';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }: { children: ReactNode }) => children,
}));

// The icons' font file can't be loaded here, and an icon carries no state.
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let queryClient: QueryClient;
beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById('root')!);
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
});
afterEach(() => {
  act(() => root.unmount());
  queryClient.clear();
  localStorage.clear();
});

const draw = (element: ReactNode) =>
  act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{element}</AuthProvider>
      </QueryClientProvider>
    );
  });
const settle = () => act(() => new Promise((done) => setTimeout(done, 20)));
const find = (selector: string) => {
  const found = document.querySelector(selector);
  if (!found) throw new Error(`No ${selector} in ${document.body.innerHTML}`);
  return found;
};
const state = (selector: string, name: string) => find(selector).getAttribute(`aria-${name}`);

test('this file draws for the web', () => expect(Platform.OS).toBe('web'));

test('a chip and a tab say whether they are chosen', async () => {
  await draw(
    <>
      <Chip label="Pauper" selected onPress={() => {}} />
      <ViewTabs tabs={[{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]} current="a" onChange={() => {}} />
    </>
  );
  expect(state('[role=button]', 'pressed')).toBe('true');
  expect([...document.querySelectorAll('[role=tab]')].map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
});

test('the favorite star is a button that is on or off, with its count in its name', async () => {
  await storeTokens(accessTokenExpiringIn(900), 'refresh-1');
  const deck = { id: 'deck-9', name: 'Mono Red', user_id: 'user-2', favorites_count: 12 };
  fakeApi.on('GET', '/users/user-1/favorites', () =>
    ok({ content: [deck], totalElements: 1, totalPages: 1, size: 100, number: 0, first: true, last: true, empty: false })
  );
  await draw(<FavoriteToggle deck={deck} />);
  await settle();
  expect(state('[aria-label="Favorite Mono Red, 12 favorites"][role=button]', 'pressed')).toBe('true');
});

test('a settings switch says whether it is on, and can be used once it has loaded', async () => {
  await storeTokens(accessTokenExpiringIn(900), 'refresh-1');
  await draw(<SettingsScreen />);
  await settle();
  const name = '[role=switch][aria-label="Counsel while building"]';
  expect(state(name, 'checked')).toBe('false');
  expect(state(name, 'disabled')).not.toBe('true');
});

test("a plain switch is the browser's own checkbox", async () => {
  await draw(<ToggleSwitch value accessibilityLabel="Include digital-only sets" />);
  expect((find('input[role=switch]') as HTMLInputElement).checked).toBe(true);
});

test('the type picker says whether it is open, and which type is chosen', async () => {
  await draw(<SetTypePicker value="CORE" onChange={() => {}} />);
  const button = '[aria-label="Type: Core"]';
  expect(state(button, 'expanded')).toBe('false');
  await act(async () => (find(button) as HTMLElement).click());
  await settle();
  expect(state(button, 'expanded')).toBe('true');
  const chosen = [...document.querySelectorAll('[role=menuitemradio][aria-checked=true]')];
  expect(chosen.map((c) => c.textContent?.includes('Core'))).toEqual([true]);
});

test('a disabled and a busy button say so, and keep their names', async () => {
  await draw(
    <>
      <SecondaryButton label="Retry" disabled onPress={() => {}} />
      <Pressable accessibilityRole="button" accessibilityLabel="Save" disabled {...controlState({ busy: true, disabled: true })} />
    </>
  );
  expect(state('[role=button]', 'disabled')).toBe('true');
  expect([state('[aria-label=Save]', 'busy'), state('[aria-label=Save]', 'disabled')]).toEqual(['true', 'true']);

  await draw(<LoginScreen />);
  expect(state('[role=button][aria-label="Sign in"]', 'busy')).toBe('false');
});

test('the link to the open page says so, and the others say nothing', async () => {
  await draw(
    <>
      <Pressable testID="here" {...currentPage(true)}><Text>Decks</Text></Pressable>
      <Pressable testID="there" {...currentPage(false)}><Text>Sets</Text></Pressable>
    </>
  );
  expect([state('[data-testid=here]', 'current'), state('[data-testid=there]', 'current')]).toEqual(['page', null]);
});
