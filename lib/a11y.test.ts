import { Platform } from 'react-native';

import { tabState, toggleState } from './a11y';

const os = Platform.OS;
afterEach(() => {
  Platform.OS = os;
});

test('a tab is selected on every platform', () => {
  expect(tabState(true)).toEqual({ accessibilityState: { selected: true }, 'aria-selected': true });
});

test('a chosen button is pressed on the web, where its state would be dropped', () => {
  expect(toggleState(false)).toEqual({ accessibilityState: { selected: false } });
  Platform.OS = 'web';
  expect(toggleState(true)).toEqual({ accessibilityState: { selected: true }, 'aria-pressed': true });
});
