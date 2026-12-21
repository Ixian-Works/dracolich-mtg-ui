# The experience

Version 2 of the design, written on 2026-11-17. The nine principles in the README stand. This page says what the screens become. "What the alternatives do" (`references.md`, not yet in this repository) gives the reasons.

## The card ladder

A card has five forms. Each screen uses the form that fits, and the same card always behaves the same way.

| Form | What it is | Where |
| --- | --- | --- |
| **Face** | The full card image at 63:88 with `radius-card` corners. Sizes `card-sm` to `card-xl`. | Search grid, gallery, detail, peek |
| **Strip** | A row `strip-height` tall: count, a plain window on the art, name over type line, mana cost. | Deck lists, the builder, counsel suggestions, search in list mode |
| **Stack** | Faces overlapped so each title bar shows. | The Stacks view of a deck |
| **Chip** | The card's name with its mana cost, inline in text. | Rule messages, counsel summaries, plain text view |
| **Peek** | A Face at `card-lg` that appears over the page: on `scrim` on touch, beside the card with a pointer (D134 to D137). | Hover on the web, long-press on touch, from any other form |

Rules that hold for every form:

- Tap opens the card's detail. Hover or long-press peeks. The primary action on a card is always the same one for the screen it is on.
- A card already in the deck being built shows its count on every form.
- The art window on a strip is a plain crop of the art with no tint or fade. The artist is credited in the detail and the peek.
- No form glows at rest. The one glow goes to the card that was just added, for a moment.

## The deck page

A deck is one living page. Building, reviewing and sharing happen on it.

- **Header.** The cover art in a framed window, untinted, with the credit line under it: the artist and the copyright (D165). Beside it: the deck's name, format, colour identity in mana symbols, and one status pill that reads "Legal" or "3 problems". Actions: Edit, Share, Export, Copy.
- **Deck bar.** Stays on screen while scrolling: card count against the format's target, the status pill and a small mana curve.
- **Views.** Strips, Stacks, Gallery and Text. Strips is the default on a phone, Stacks on a wide screen. The choice is remembered.
- **Grouping.** By type, mana value, colour or board. Groups show a count and can be collapsed.
- **Stats and Counsel.** Tabs beside Cards on a phone. A right rail on a wide screen.
- **Boards.** Main, Sideboard and Maybe are sections of the same list. A card moves between them from its strip.

The four-step wizard goes away. "Review" is the Stacks view. "Finalize" is a Share sheet with the name, description, visibility and a "ready to play" switch.

## The builder

Editing is a mode of the deck page. The deck never leaves the screen.

**Wide screens.** Search results on the left take about three fifths. The deck is on the right as strips, `rail-width` wide, under the deck bar. A pinned preview shows the card under the pointer. The sizes, the preview's rule, the toast's place and the keys are on the BuilderWide page (D107 to D112).

**Phones.** Search results fill the screen. The deck rides in a tray at the bottom. Closed, the tray is `tray-peek` tall and shows the count, the status pill and the last card added. Pulled halfway it shows the strips. Pulled all the way it is the deck. The tab bar is hidden while building.

**Adding a card.**

1. One tap on the add control puts one copy in the deck. The card shows its count at once.
2. A small copy of the card travels to the deck bar or the tray, the count there ticks up, and the phone gives one light tap.
3. A toast offers Undo for five seconds.
4. The control becomes a stepper with minus, count and plus. It stops at the format's limit and says why.
5. The change is shown before the server answers. If saving fails, the card returns and an error says so.

**Finding cards.** Search starts filtered to cards legal in this deck: its format, and for Commander its colour identity. One switch shows everything. On the web, pressing `/` focuses search, and Enter adds the first result.

**Rules.** The status pill opens the list of problems. A strip that breaks a rule carries a mark and says which rule.

## Card search

- A grid of Faces by default, with a size control and a list mode that uses Strips.
- A filter bar that stays put: colours as mana symbol toggles, type, mana value, rarity, format. Active filters show as removable chips with a result count. Its rows on a phone and on a wide screen, the filter sheet, the sort and the chips are on the CardSearch page (D138 to D142).
- Results appear as the query is typed. Placeholders keep the grid's shape while loading.
- With no query, the screen shows recent cards as a grid, not one card at a time.

## Card detail

One layout in two sizes: a sheet on a phone, a right panel on a wide screen.

- The Face at `card-xl`, which tilts with the pointer or the phone.
- Swipe or arrow keys move to the next card in the list it was opened from. The carousel's physics move here.
- Name, mana cost and type line in the text face. Rules text with inline symbols and italic reminder text.
- "Add to deck" is the primary action. While building, it adds to that deck. Elsewhere it asks which deck.
- Legality by format, rulings and the artist.

## Decks and home

**Deck box.** A deck in a list is a box: cover art window, name, format, colour identity in mana symbols and card count. A draft says so with its progress, such as "draft, 67 of 100". The status pill comes to a player's own decks once the deck list can say how many problems a deck has.

**Home, signed out.** One sentence on what Dracolich is, a fanned hand of real cards and one action: "Start a deck. No account needed." Popular decks follow.

**Home, signed in.** "Continue building" with the last draft and its progress, then recent decks as boxes. The quick-action cards and the statistics panel go.

**Creating a deck.** Two steps. Choose a format. For Commander, choose a commander from large Faces. The name defaults to the commander's and can be changed later. "Paste a list" sits beside "Start empty". The builder opens with the legal-in-deck filter on.

## Statistics

Each chart answers one question and says it in its title.

| Question | Chart |
| --- | --- |
| Can I cast my spells on time? | Mana curve: bars by mana value, with the average marked. |
| What colours are my spells? | One segmented bar of colour share, labelled with mana symbols and percentages. No pie. The question was "Do my lands match my colours?", and returns when the service can count what the lands make (D158). |
| What is the deck made of? | A row of counts by type. |
| How many lands? | A single number beside the format's usual range. |

Charts use `mana-*` for colours and `bone-dim` for everything else. Every bar has a number.

## Feel

One small vocabulary, used everywhere. This table is the summary; [Motion](motion.md) is the full spec.

| Moment | Motion | Haptic |
| --- | --- | --- |
| Press a card or a row | Scales to 0.97 in 100 ms | none |
| Add a card | A copy travels to the deck in 250 ms; the count bumps | light |
| Remove a card | The strip closes in 150 ms | light |
| Reach a limit | The stepper shakes once | warning |
| Open a sheet, tray or peek | Rises in 250 ms on `scrim` | none |
| Move between cards in detail | Spring, as the carousel has today | selection |
| Deck becomes legal | The status pill changes; `soulfire` pulses once | success |

With reduce-motion on, every movement becomes a 150 ms fade and nothing travels.

## What happens to today's components

| Today | Becomes |
| --- | --- |
| `card-tile` (carousel and list modes) | Face and Strip |
| `card-carousel` | The pager inside card detail, and the fanned hand on home |
| `hover-preview` | Peek, with long-press added for touch |
| `deck-header` (art dimmed under the title) | The deck page header with an untinted art window |
| `deck-contents` and `deck-art-mosaic` | The Gallery view |
| `deck-pile-grid` | The Stacks view |
| `deck-pile-view` and `stack-editor-sheet` | Strips in the builder's rail and tray |
| `deck-tile` | Deck box |
| `deck-stats-panel` | The four charts above |
| `decks/[id]/review` and `finalize` | The Stacks view and the Share sheet |
