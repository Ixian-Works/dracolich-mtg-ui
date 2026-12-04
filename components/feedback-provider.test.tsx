import { act, render, screen } from '@testing-library/react-native';

import { FeedbackProvider } from '@/components/feedback-provider';
import { GUEST } from '@/lib/copy';
import { showFeedback } from '@/lib/feedback';

// A jest.mock factory runs before imports, so it has to require.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

test.each(['loading', 'success', 'error', 'info'] as const)(
  'the title of a toast that says %s has room for three lines, so a long name does not cut the end off',
  (kind) => {
    render(<FeedbackProvider>{null}</FeedbackProvider>);
    const title = GUEST.gone(['The Ur-Dragon and all of its many, many children']);
    act(() => void showFeedback({ kind, title, autoCloseMs: 0 }));
    expect(screen.getByText(title).props.numberOfLines).toBe(3);
  }
);
