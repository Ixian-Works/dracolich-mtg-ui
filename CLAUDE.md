# dracolich-mtg-ui

Phase 4 frontend for the MTG deck builder. Single Expo codebase targeting **iOS, Android, and web**. Replaces the scrapped `dracolich-ui` (which served the unrelated D&D compendium).

This file documents the **shipped implementation** and durable cross-platform patterns. For the
cross-repo picture — service topology, release pipeline, backend conventions — see the workspace
guide at `~/Dev/Dracolich/CLAUDE.md`.

## Stack

- **Expo SDK 54** + Expo Router 6 (file-based routing, modal stacks)
- **React Native 0.81** + **React Native Web 0.21** (one codebase → 3 platforms)
- **NativeWind v4** + Tailwind 3.4 (RN-flavored Tailwind with `className` prop)
- **TanStack Query 5** for server state, **react-hook-form + zod** for forms
- **expo-secure-store** (native) + `localStorage` (web) for tokens
- **expo-image** for caching MTG card art
- **react-native-reanimated 4** for drawer / dialog animations
- **axios** for HTTP, single instance with JWT interceptor
- Node 18+ required.

## Build & Run

```bash
npm install
npx expo start              # opens dev menu (i = iOS, a = Android, w = web)
npx expo start --web        # web only
npx expo start --tunnel     # for testing on a phone over the internet
```

`.env` (project root) — note the `EXPO_PUBLIC_` prefix is required to expose the var to the bundle:

```
EXPO_PUBLIC_API_BASE=https://dev.dracolich.app
```

`lib/env.ts` throws at import time if it is unset, and fans the base URL out per service
(`/dracolich/user/api/v0`, `/dracolich/mtg-library/api/v0`, `/dracolich/mtg-deck-builder/api/v0`).
The usual setup is the app running locally against the deployed dev environment. Pointing it at a
locally-run service is fine when developing against one — the preference is just not to run the whole
backend ecosystem locally by default.

There is deliberately **no ai-api client**: ai-api is internal, and all AI features are reached
through `api.deckBuilder("/ai/...")`.

## Routing

`expo-router` reads `app/` as a route tree:

```
app/
├── _layout.tsx                 root: providers + Stack with login/signup as modals
├── login.tsx                   modal route
├── signup.tsx                  modal route
└── (app)/                      route group — wrapped in NavShell
    ├── _layout.tsx             renders <NavShell><Slot /></NavShell>
    ├── index.tsx               dashboard (recent decks, popular decks, card of the day, stats rail)
    ├── sets/
    │   ├── index.tsx           set list: name search, type chips, digital-only switch
    │   └── [code].tsx          one set: header and its cards
    ├── cards/
    │   ├── index.tsx           search + filter chips, paginated results
    │   └── [id].tsx            card detail
    ├── decks/
    │   ├── index.tsx           My decks and Browse: one screen, view, sort and format in the address
    │   ├── new.tsx             wizard step 1 — format + name + commander + optional import
    │   └── [id]/
    │       ├── index.tsx       deck detail
    │       ├── build.tsx       wizard step 2 — two-pane search + live deck + AI suggestions
    │       ├── review.tsx      wizard step 3 — solitaire-style pile gallery, read-only
    │       └── finalize.tsx    wizard step 4 — metadata, visibility, status
    └── account/
        ├── index.tsx           profile
        ├── decks.tsx           the old My decks address, sends to /decks?view=mine
        ├── favorites.tsx       favorited decks
        └── settings.tsx        settings
```

The `(app)` group is the authenticated/main app shell. Login/signup are siblings rendered as modals so navigating to them doesn't lose the underlying app state.

## Provider stack (`app/_layout.tsx`)

Order matters — outer providers are visible to inner ones:

```
GestureHandlerRootView           reanimated needs this at the absolute root
  SafeAreaProvider               useSafeAreaInsets for notches/status bar
    QueryProvider                TanStack Query client
      AuthProvider               JWT state + login/register/logout
        DialogProvider           themed confirm() replacement
          Stack                  expo-router stack with modal screens
```

## Auth flow (`lib/auth.tsx`)

- `useAuth()` exposes `{ user, login, register, logout, loading }`
- Tokens stored via `lib/storage.ts` (cross-platform: SecureStore on native, localStorage on web).
  Only `lib/api.ts` writes or removes them (`storeSession`, `clearSession`, `refreshSession`).
- JWT decoded client-side (`lib/jwt.ts`) to populate `user` (id, username) — verification stays server-side
- `register()` returns `{ autoSignedIn: true } | { autoSignedIn: false; message: string }` so the signup screen knows whether to close the modal or show "check your email"
- `logout()` is gated by a themed confirm dialog (see `confirmDialog` below)
- **Refresh-token rotation ships** in `lib/api.ts`, as one single-flight `refreshSession()` that every
  caller shares:
  - **Before a request:** an access token that has expired, or will within 30 seconds, is renewed
    first. A dead token is never sent. `/auth/*` requests are the exception: they go without a token
    and without waiting.
  - **On start:** `AuthProvider` shows the player from the stored token at once and, if that token is
    stale, renews it in the background.
  - **On a 401** to a request that carried a token: one refresh, then one retry of that request.
  - **When the refresh fails:** only a 401 or 403 from user-api ends the session. The tokens are
    removed and `onSessionExpired` (registered by `AuthProvider` via `setOnSessionExpired`) fires
    once. No network, a timeout or a 5xx keeps the tokens and the player signed in; the request
    fails with that error.
- **Signing out** removes the tokens on the device first, then calls `POST /auth/logout` with the
  refresh token. It succeeds on the device even when that call fails.
- **Sign-out and session expiry reset the TanStack Query cache**, so the next player on the device
  never sees the last one's data, on screen or cached.

## Tests

```bash
npm test                 # Jest with jest-expo and React Native Testing Library
npx jest lib/api.test.ts # one file
```

- A test sits beside the file it tests, as `<name>.test.ts(x)`. Never under `app/`: expo-router
  turns every file there into a route.
- **Two Jest projects.** `*.test.ts(x)` runs on jest-expo's phone preset. `*.web-test.tsx` draws with
  react-native-web into jsdom, to read the HTML a browser gets: `npx jest --selectProjects web`.
- **No test reaches the network.** `jest.setup.ts` installs `test/fake-api.ts` as axios's adapter.
  A test gives each request an answer with `fakeApi.on(method, pathEnding, handler)` and reads what
  was sent from `fakeApi.requests`. A request with no answer fails the test.
- `jest.setup.ts` also replaces `expo-secure-store` with an in-memory store, emptied before each
  test. `test/tokens.ts` makes access tokens with a chosen expiry.
- `fakeApi.requests` records each request's query parameters as `query`, from the URL and from axios's
  `params`.
- Covered so far: `lib/api.ts` (refresh, retry, session expiry), `lib/auth.tsx`, `lib/jwt.ts`,
  removing a card from one board (`lib/queries/decks.test.tsx`), the favorites queries
  (`lib/queries/favorites.test.tsx`), the favorite star (`components/favorite-toggle.test.tsx`), the
  deck box (`components/deck-tile.test.tsx`), colour identity and rarity (`lib/color-identity.test.ts`,
  `components/color-identity.test.tsx`), `lib/copy.ts`, Settings with the assistant
  setting (`components/settings-screen.test.tsx`), and the deck page's actions with the export text
  (`components/deck-actions.test.tsx`).
- **Settings kept on the device live in `lib/preferences.ts`,** one TanStack Query entry each over
  `lib/storage.ts`. They outlive sign-out. The assistant switch is the first: off until the player
  turns it on, and the builder's own switch starts from it without changing it.
- **Words the interface shows live in `lib/copy.ts`.** A screen told why it was opened gets a key,
  never a sentence: sign-in takes `reason=favorites` and shows its own line, or its usual one for a
  key it doesn't know.

## Themed confirm dialog (`lib/dialogs.ts` + `components/dialog-provider.tsx`)

**Why it exists**: `Alert.alert` from RN core silently drops the buttons array on RN-Web — clicking "Confirm" or "Cancel" does nothing on web. Native window.confirm is also off-theme.

**Pattern**: register-handler. `DialogProvider` mounts an RN `<Modal>` and registers a handler via `setDialogHandler`. Anywhere in the tree:

```tsx
const ok = await confirmDialog({
  title: "Sign out?",
  message: "You'll need to sign in again.",
  confirmText: "Sign out",
  destructive: true,
});
if (ok) await logout();
```

The Modal is `transparent` + `animationType="fade"`; the inner card uses Reanimated `FadeIn` for a subtle scale-up. Backdrop tap = cancel. Works identically on iOS, Android, and web (RN's `<Modal>` renders as a fixed overlay on web).

## Responsive nav (`components/nav-shell.tsx`)

Single component picks layout from `useWindowDimensions()`:

- `width >= 768`: top horizontal bar (web/tablet)
- `width < 768`: hamburger header opens a left-slide drawer

**Account menu is the same component on both** (`TopBarAccountMenu`) — popover-style dropdown anchored to the avatar icon. Mobile drawer is nav-only (Cards/Decks/Sets).

**Critical layering rules** (learned the hard way — don't drift from these):

1. **Header needs `zIndex: 100, position: "relative"`** so the dropdown layers above content. Without `position`, `zIndex` is ignored on web.
2. **NativeWind's `relative` class is unreliable on iOS** for positioning anchors. Use inline `style={{ position: "relative" }}`.
3. **Dropdown state lives in `NavShell`**, not the dropdown component. The click-outside backdrop is a sibling of `children` rendered in the content area, so taps anywhere in the page close it. Keep state lifted.
4. **Drawer backdrop and content are siblings** inside the drawer's `<View>`. Putting `onTouchStart={onClose}` on a parent that wraps the Pressable links fires before the link's `onPress` and breaks navigation — separate them.

## Core API client (`lib/api.ts`)

- Single axios instance with `Authorization: Bearer <jwt>` interceptor
- Helpers per service: `api.user(...)`, `api.mtgLibrary(...)`, `api.deckBuilder(...)` — each prefixes the path with the right service base
- All services return forge's `DmdResponse<T>` envelope; the helper unwraps `.payload` automatically and throws `ApiError` on `success: false` or HTTP error
- Use `ApiError` instances at call sites for typed error messages — no need to dig into axios error shape

## Card display (`components/card-tile.tsx`)

Single atomic component with two modes:

- `mode="carousel"` — full MTG aspect ratio (63/88), image-first, color-identity border, name + cost overlay (Pokemon-TCG-Pocket style)
- `mode="list"` — the card strip (`components/card-strip.tsx`, issue #20, D94 to D96)

**The card strip** is the row that shows a card in every list. It takes a `CardDto` or a
`DeckCardDto`. It is `strip.height` (56) tall: the count, a window on the art crop `strip.artWidth`
by `strip.artHeight`, the name over the type line, and the cost at 16 points, five symbols to a row
(12 points past ten). A card with no art crop gets an empty `lair-800` window, never a crop of the full
image. It is `lair-700` at rest and `lair-600` under the pointer or the finger. `stepper` puts minus and
plus in the cost's place, as buttons beside the strip's own, and `addBlockedReason` stops the plus and
says why. `problem` replaces the type line with the rule the card breaks. `CardStripPlaceholder` is its
loading shape, and only its bars pulse.

Tolerant of missing data: falls back to a styled "card back" with name + cost when `default_art.image_uris` is absent.

**Colour identity and rarity come from one helper, `lib/color-identity.ts`** (D90 to D93, Ixian-Works/dracolich-mtg-ui#5). Never write a colour letter's hex again:

- An identity is `<ColorIdentity colors size={12|16|20} hasCards />` (`components/color-identity.tsx`): the library's mana symbols in WUBRG order, read as one image labelled "White, blue, black". Cards and no colours show `{C}`, "Colorless"; no cards show nothing (`deckHasCards`).
- A border in a card's colours is `identityBorder(colors)`: black's is `manaBlackRing`, several are gold.
- A flat colour on a bar or a swatch is `flatColor(code)`, which rings black, and carries its letter in `letterOn(code)`.
- Rarity is `<RarityMark rarity withWord? />` (`components/rarity-mark.tsx`): a 16-point lettered mark, labelled with its word when the word isn't beside it. Special and bonus cards get the neutral "S" mark.
- A test that renders a mana symbol answers `/symbols` with `answerSymbols()` from `test/fake-api.ts`.

`expo-image` with `cachePolicy="memory-disk"` keeps re-renders cheap on the cards screen.

**Card lists and grids (issue #45).** Every list of cards is `CardList` (`components/card-list.tsx`) and
every grid of faces is `CardGrid` (`components/card-grid.tsx`). Both are virtualised: only what is near
the screen exists, scrolling is the platform's own, and nothing animates as it comes into view.

- `CardList` draws strips, flat or under group headers (`components/group-header.tsx`, D105). A header
  is 40 points, opaque on its list's surface (`lair-900` on a page, `lair-800` in the tray and the rail),
  sticks while its group is on screen, and has a `hairline` rule only while stuck. Every header and strip
  has a fixed height, so which header is stuck is computed from the scroll offset, not measured
  (`lib/card-layout.ts`). `renderStrip` draws a card with a stepper or a problem.
- `CardGrid` has three columns on a phone and, on a wide screen, as many as fit at `card-md` (168); the
  faces grow to fill the row (D106). A face asks for the smallest Scryfall image at least as wide as its
  slot, and the image fades in over `quick` on a 63:88 `lair-700` box of the same size.
- While loading, both show placeholders in the shape of what is coming (D106), never a spinner.
- `scrollToTopHref` registers the list with `lib/scroll-to-top.ts`: pressing the navigation item for
  that address again, on its own screen, scrolls the list to the top.
- In use on card search and a set's page. The deck page (#21) and the builders (#22, #23) move to them
  when they are rebuilt; until then the deck contents and the pile grid still draw every card.

## Theme (`tailwind.config.js`)

Mystical / dark by default (light theme deferred):

| Token | Hex | Use |
|-------|-----|-----|
| `background` | `#0F0F12` | App background |
| `surface` | `#15151A` | Header, drawer panel |
| `elevated` | `#1C1C24` | Cards, dropdowns |
| `border` | `#2A2A33` | Hairlines, neutral accents |
| `foreground` | `#E8E6E3` | Primary text |
| `muted` | `#9A9AA8` | Secondary text |
| `accent` | `#D4B25E` | Brand gold (highlights, multi-color cards) |
| `danger` | (red) | Destructive actions |
| `mtg.{white,blue,black,red,green,colorless}` | per MTG | Color-identity accents |

**Type.** Eight styles, defined once in `lib/tokens.js` and used as classes: `text-hero`, `text-title`,
`text-heading` and `text-subheading` in Cinzel, and `text-body-lg`, `text-body`, `text-label` and
`text-caption` in Source Sans 3. `text-name` is the size of `text-title` in the text face, for a name
that titles its screen.

- A style carries its family, size and line height. Each weight is its own font file, so nothing sets
  `fontWeight`, `fontSize` or `fontFamily`, and Tailwind's own size classes are off.
- **Every `Text` names a style.** React 19 ignores `Text.defaultProps`, so on native a bare `Text` gets
  the system font. A `TextInput` spreads `inputType`.
- `uppercase` goes only with `text-caption`. Counts and statistics take `style={tabular}`.
- Import a font from its own file (`@expo-google-fonts/cinzel/700Bold`). The package's index bundles
  every weight. Take `useFonts` from `@expo-google-fonts/cinzel/useFonts`: with expo-font's, the web
  export holds pages drawn for a window 0 wide, and the browser logs hydration error #418.
- `lib/type.test.ts` reads every screen and component for these rules.

## Cross-platform gotchas — durable list

These have bitten us at least once each. Trust this list before re-deriving:

1. **`Alert.alert` button arrays drop silently on RN-Web** → use the themed `confirmDialog`.
2. **NativeWind `relative` is unreliable on iOS as a positioning anchor** → inline `style={{ position: "relative" }}`.
3. **`zIndex` requires `position` on web** → set both, or layering breaks.
4. **`onTouchStart` on parent fires before child `onPress`** → keeps Pressable links from navigating. Separate backdrops from interactive content as siblings.
5. **`expo-secure-store` is native-only** → `lib/storage.ts` falls back to `localStorage` on web. Token format must be a string (SecureStore rejects non-string values silently on iOS).
6. **CORS preflight** for the API: deck-builder-api / user-api / mtg-library-api need `localhost:8081` (Expo web) and the deployed Expo URL in `CORS_ALLOWED_ORIGINS`. K8s secret in `dracolich-dev` namespace.
7. **`EXPO_PUBLIC_*` env vars are baked at bundle time** → restart `expo start` after changing `.env`.
8. **Reanimated 4 needs `react-native-worklets`** as a peer (already in package.json) — without it, `entering`/`exiting` props no-op silently.
9. **NativeWind v4 doesn't auto-`cssInterop` on `Animated.View`** → `className` is silently dropped on web. Use inline styles for any animated wrapper that needs flex/layout (the indicator hit this — dots rendered vertical instead of row).
10. **expo-image renders SVG cross-platform on SDK 54** without needing `react-native-svg`. Confirmed via the mana-symbol icons (Scryfall `svg_uri` from mtg-library-api).
11. **Browser-native `<img>` drag intercepts pointer events on web** → blocks `Gesture.Pan`. Fix with `-webkit-user-drag: none` on `img` (in `global.css`). Also `overscroll-behavior-x: none` on `html, body` to kill the macOS swipe-back gesture; `touch-action: pan-y` + `userSelect: none` on the carousel wrapper itself.
12. **RN-Web's `<View onMouseMove>` is silently flaky inside `GestureDetector`** → events sometimes don't propagate. For mouse-tracking on web, attach a native `addEventListener("mousemove", ...)` via `useEffect` on the underlying div instead.
13. **`withTiming(80ms)` on every `mousemove` causes visible lag** because each sample restarts the tween. For cursor-driven SVs, write directly to `.value` — the cursor's own movement smooths the input.
14. **iOS doesn't reliably propagate animated `zIndex` from a Reanimated worklet to UIView layer order during in-flight animations.** Values update in JS but UIKit doesn't re-rasterize layer order until the spring settles. *Multiple workarounds tried (static zIndex, deferred spring via useEffect, dual-layer rendering with static parent zIndex) all had trade-offs* — see Phase 4.2 carousel notes below. Currently shipping animated `zIndex` + render-order reorder (`VISIBLE_OFFSETS` sorted by `|offset|` descending so active is rendered last). Web works correctly; iOS has a brief mid-spring layering glitch that's a known limitation to revisit when pile mode actually ships in Phase 4.3.
15. **RN's `backfaceVisibility: "hidden"` doesn't reliably hide faces** without `transform-style: preserve-3d`, which RN doesn't expose. For card-flip effects, hide faces by computing opacity in a worklet (e.g., `opacity: rotation < 90 ? 1 : 0`) instead of relying on `backfaceVisibility`.

16. **RN-Web 0.21 drops `accessibilityState`** → a selected tab or a chosen chip says nothing on the web.
    Every control takes its state from `lib/a11y.ts`, never from the bare prop; `lib/a11y.test.ts` fails
    on a bare one and on a `Pressable` with `disabled` and no `controlState`.

## Status

**Phase 4.1 — Foundation**: ✅ done. Auth flow (incl. silent refresh), nav, theming, API client, dialog system, env config, splash routing.

**Phase 4.2 — Cards**: ✅ done except one backend-blocked item.
- [x] `CardTile` (carousel + list)
- [x] `ManaCost` + `useSymbol` query — SVG mana symbols via mtg-library-api `/symbols`
- [x] `CardCarousel` (the showpiece — see notes below)
- [x] `CarouselIndicator` (auto-fading dots / progress bar with live SV-driven highlight)
- [x] `CardBack` (placeholder MTG-style face-down asset)
- [x] Search bar + filter chips (`search-bar.tsx`, `filter-chips.tsx`, `search-suggestions.tsx`, `lib/search.tsx`)
- [x] Cards search screen (paginated)
- [x] Card detail — web right rail (`card-detail-panel.tsx`) and mobile bottom sheet (`card-detail-sheet.tsx`), sharing `card-detail-content.tsx`
- [ ] Art-version scroller — **blocked**: needs `GET /cards/{id}/arts` on mtg-library-api

### CardCarousel notes

`components/card-carousel.tsx` is the Phase 4.2 showpiece. Built features:

- **Pan-driven swipe with kinetic-inertia projection** — drag distance + velocity together determine how many cards to advance; hard flicks reliably scroll 3-5 cards.
- **Tap-to-navigate** — tap any side card to jump to it; spring animates from a compensating offset so cards stay visually in place at the moment of commit.
- **Live position indicator** (`CarouselIndicator`) — dots when ≤15 cards, progress bar otherwise. Each dot's width/color smoothly interpolates by proximity to the live SV-derived position (not just the committed index). Auto-fades to 35% opacity 3s after the last commit.
- **Mouse-tilt parallax on web** — active card's `rotateX/rotateY` chases cursor offset from wrapper center. Native DOM `addEventListener("mousemove", ...)` on the wrapper's underlying div (RN-Web's synthetic `onMouseMove` is unreliable inside `GestureDetector`). Direct write to SV (no `withTiming`) for snappy follow.
- **Active-card gold glow** — animated `shadowColor/Opacity/Radius` keyed to proximity. iOS / web only; Android can't color shadows.
- **Side-card dim overlay** — sibling `<Animated.View>` over each `CardTile` with black background, opacity inversely proportional to proximity. Makes side cards read as "in the active card's shadow."
- **Haptic feedback on commits** — `expo-haptics` `selectionAsync` for single-card moves, `impactAsync(Light)` for multi-card jumps. No-op on web.
- **Pile mode** (`backFacingSide="left" | "right" | "none"`, default `"none"`) — opt-in deck-flip UX where cards on the specified side are face-down in a stacked draw pile, fan on the other side. Built but **has known iOS visual issues** (animated zIndex during the spring after a swipe doesn't propagate to UIView layer order, causing the active card to sit under the pile briefly). Tried several fixes (static zIndex, deferred spring, dual-layer rendering); all had trade-offs that broke web or didn't fully fix iOS. Currently shipping the simplest version that works on web; iOS pile-mode polish deferred to Phase 4.3 when we actually use this on the deck-builder screen.

Key constants in the file (tunable): `SPACING_FACTOR` (slot width), `SWIPE_COMMIT_FRACTION` (min projection to commit), `VELOCITY_DECAY` (kinetic-inertia coefficient), `PARALLAX_TILT` (max degrees on mouse hover), `GLOW_*` / `SHADOW_OVERLAY_MAX_OPACITY` (visual intensity), `VISIBLE_OFFSETS` (render window — sorted by `|offset|` descending so active renders last for iOS layer-order fallback).

**Phase 4.3 — Decks**: largely shipped.
- [x] Deck list (`decks/index.tsx`) and deck detail (`decks/[id]/index.tsx`)
- [x] 4-step creation wizard: `new` → `build` → `review` → `finalize`
- [x] `build.tsx` — two-pane debounced card search + live deck contents, click-to-add
- [x] Deck components: `deck-tile`, `deck-header`, `deck-contents`, `deck-stats-panel`, `deck-art-mosaic`, `deck-card-sheet`, `deck-pile-grid`, `deck-pile-view`, `stack-editor-sheet`
- [x] AI suggest / analyze via `useDeckAiSuggest` / `useDeckAiAnalyze` → `api.deckBuilder("/ai/decks/{id}/...")`
- [x] Account screens: profile, settings
- [x] The Decks screen (Ixian-Works/dracolich-mtg-ui#52). `components/deck-grid.tsx` holds the list and
  remembers the scroll position when a deck is opened, because opening one unmounts the screen. A
  change of view, sort or format is a `router.push` on the web, so Back undoes it, and `setParams` on a
  phone, so Back leaves Decks.
- [x] Guest decks (Ixian-Works/dracolich-mtg-ui#33). `lib/guest-store.ts` remembers on the device which decks
  were built without an account, since the service can't list them, and when the guest period began.
  `GuestDeckKeeper` claims them at sign-in and when the app opens signed in. The period's length is
  `GUEST_PERIOD_HOURS` in `lib/copy.ts`, and every sentence takes it from there. The time left is a guess, and
  every refusal has one toast, until Ixian-Works/dracolich-mtg-deck-builder-api#29.
- [x] Favorites: the star (`components/favorite-toggle.tsx`) on deck pages and deck boxes, and the
  Favorites screen, from the player's own listing (`lib/queries/favorites.ts`). The listing's order
  isn't "most recently favorited", and a star can be wrong past a player's 100th favorite, until
  Ixian-Works/dracolich-mtg-deck-builder-api#32.
- [x] Copy, Duplicate, Export and Share on the deck page (`components/deck-actions.tsx`), and a
  copy's "Copied from" line. The export text puts the Deck section first, because the importer
  doesn't know a `// Deck` heading until Ixian-Works/dracolich-mtg-deck-builder-api#30. Share is
  disabled on a private deck until the Share sheet of #31.
- [ ] Drag-and-drop adds on the build screen (click-to-add handler is what the drop target would call)
- [ ] iOS pile-mode polish (see gotcha 14)

**Phase 4.4 — Sets**: shipped (Ixian-Works/dracolich-mtg-ui#36). The list can't group by year until
set search can sort, and a set's page shows one printing per card until
Ixian-Works/dracolich-mtg-library-api#12 (`LIBRARY_HOLDS_EVERY_PRINTING` in `lib/queries/sets.ts`).

**Phase 4.5 — Ship to stores**: not started.

## Backend gaps blocking the frontend

Capture here so we don't lose them. **These are the current top priority**, ahead of Phase 4.4:

- `mtg-library-api`: `GET /cards/{id}/arts` (or `arts: []` on the detail response) — currently only `defaultArt` ships, breaks the art-version scroller.
- `mtg-library-api`: `/{id}` route eats `/search` on some matches → add a regex constraint or reorder.
- `dracolich-mtg-deck-builder-api`: favorite-cards endpoint (only favorite *decks* exists today).
- `dracolich-user-api`: username → userId lookup, so public profile URLs can be `/users/{username}/...` instead of opaque IDs.
