// The web export draws the app once with no window, and the browser's first
// render has to match it. The root layout draws nothing on that first render,
// so there is nothing to differ. expo-font's own hook says "loaded" during the
// export, which put pages drawn for a window 0 wide in it (React error #418).

import { render, screen } from '@testing-library/react-native';

import RootLayout from '@/app/_layout';

jest.mock('@/global.css', () => ({}), { virtual: true });
jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  isLoaded: () => true,
  loadAsync: () => new Promise(() => {}),
}));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: () => Promise.resolve(),
  hideAsync: () => Promise.resolve(),
}));
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  function Stack() {
    return <Text>the app</Text>;
  }
  Stack.Screen = function Screen() {
    return null;
  };
  return { Stack, router: {}, useRouter: () => ({}), usePathname: () => '/' };
});

test('the first render draws nothing, even where the fonts count as loaded', () => {
  render(<RootLayout />);
  expect(screen.queryByText('the app')).toBeNull();
  expect(screen.toJSON()).toBeNull();
});
