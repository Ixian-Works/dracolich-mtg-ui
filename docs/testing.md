# Testing

| What | Command | Where |
| --- | --- | --- |
| Unit and component tests | `npm test` | beside the file they test, as `<name>.test.ts(x)`, never under `app/` |
| The end-to-end flow on the web | `npx expo export --platform web --output-dir dist`, then `npm run e2e` | `e2e/` |

Both are steps of the pull request workflow. Neither reaches a real service.

## Unit and component tests

Jest with jest-expo and React Native Testing Library. `test/fake-api.ts` answers every request, and a
request with no answer fails the test. "Tests" in [`CLAUDE.md`](../CLAUDE.md) has the details.

## The end-to-end flow

`e2e/run.mjs` opens the built app in a real Chrome, searches for a card, creates a deck, adds the card
and sees it in the deck. Then it does the same with adding the card refused. That run **has to fail**
at "see the card in the deck". If it gets through, the flow proves nothing and the command fails.

- **It installs nothing.** It needs Node 22 and a Chrome that is already there, and talks to it over
  Chrome's own DevTools protocol, on the loopback address. Set `CHROME_PATH` if Chrome is somewhere
  unusual.
- **The services are invented.** `e2e/stand-in.mjs` answers the app's requests inside the browser, so
  the API address the build was made with doesn't matter. A request it has no answer for fails the
  flow and names the request. Anything else that isn't the app is blocked and listed.
- **When it fails,** the step, the page's uncaught exceptions and console errors, and the requests are
  printed, and a screenshot is in `e2e/failures/`. The workflow keeps those as `e2e-failures`.
  `refused.png` is there after every run, since that run fails on purpose.
- **When Chrome doesn't start,** what Chrome itself printed and how long was waited are in the message.
  It has a minute. A run says how long it took.
- **On WSL with Chrome on Windows,** run it with the Windows Node: Chrome listens on Windows' loopback
  address, which WSL may not reach. `node.exe "$(wslpath -w e2e/run.mjs)"`, with Node 22 or later there.
- **It presses what a person sees,** by its text or a field's placeholder. Renaming a button on its path
  means changing the step in `e2e/run.mjs`.

## What still needs a person with a phone

- iOS and Android: nothing here runs on either. Maestro could do that later.
- Gestures: the card carousel, swipes, sheets that follow a finger, pulling down to refresh.
- A screen reader, on the web and on a phone.
- How text reads at small sizes, and how long lists scroll on a mid-range phone.
