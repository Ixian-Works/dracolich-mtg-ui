# Motion

How things move in Dracolich: decks, card paging, scrolling, stacks and everything between. Written on 2026-11-17 from a read of the animation code. The components in the Motion group are live references: try them, then match them in the app.

## What the code does today

| Finding | Detail |
| --- | --- |
| Seven spring settings and nine durations | Each component chose its own. Damping ratios run from 0.52 to 0.78, so some things wobble and others do not, with no rule behind it. |
| The carousel draws eleven cards overlapping by half | Overlap needs a changing stacking order, and iOS does not apply that during a spring. This is the layering glitch the repository's guide records. |
| A drag that starts while the carousel is still settling jumps | The gesture overwrites the spring's position with the finger's offset from zero. |
| One fling can travel five cards | Good for skimming, wrong for reading a card. |
| Side cards are dimmed with a black overlay and the centre card glows gold | Both break the rules for card images and for glow. |
| Card lists are scroll views that render every row | A hundred-card deck draws a hundred rows at once. Only one list in the builder is virtualised. |
| Piles enter over about a second | Each pile fades in 70 ms after the last, on a 450 ms spring. Eight piles take close to a second. |
| Pile hover uses a timed ease | It cannot be interrupted smoothly and has no weight. |
| Every art tile in the gallery tilts and lifts | Twenty tilting tiles compete with each other. |
| Haptics exist only in the carousel | Adding a card, the most repeated action, gives nothing. |

## Five rules

1. **Cards have weight, chrome does not.** Cards move on springs with a trace of overshoot. Sheets, menus and bars move on a spring with none.
2. **Motion says where something went.** A card added to the deck travels there. A sheet rises from the edge it will return to. Nothing fades in from nowhere unless it has no origin.
3. **A finger always wins.** Any animation can be caught mid-flight. A new drag starts from where the thing is, and its speed carries into the spring on release.
4. **Fast.** A response starts in the same frame as the touch. Nothing a player waits on takes longer than 250 ms.
5. **One vocabulary.** Four springs, four durations, two easings. A value outside this page is a defect.

## The vocabulary

### Springs

Mass is 1 for all four.

| Name | Stiffness | Damping | Feel | Used for |
| --- | --- | --- | --- | --- |
| `spring-ui` | 300 | 30 | No overshoot, settles in about 250 ms | Sheets, the tray, panels, menus, the search field |
| `spring-card` | 220 | 24 | A trace of overshoot, about 350 ms | Card paging, snapping back, the peek, hover lift |
| `spring-soft` | 140 | 20 | Slower and calm, about 450 ms | Stacks fanning, dealing, the hand on home, tilt returning to flat |
| `spring-pop` | 420 | 18 | Bouncy | Small things only: a count that changed, the status pill turning legal |

### Durations and easings

| Name | Value | Used for |
| --- | --- | --- |
| `instant` | 100 ms | Press feedback |
| `quick` | 150 ms | Fades, colour changes, a strip closing |
| `move` | 250 ms | The add-to-deck flight, toasts, crossfades between views |
| `slow` | 400 ms | A card flip, and nothing else |
| `ease-out` | cubic-bezier(0.2, 0, 0, 1) | Anything arriving or moving |
| `ease-in` | cubic-bezier(0.4, 0, 1, 1) | Anything leaving |

Only transforms and opacity are animated. Stacking order, shadows and layout are set once and left alone.

## Card paging

This is the carousel's new job: moving between cards inside card detail. See the Pager reference.

- **Three cards exist at a time:** the current one and one neighbour each side. Neighbours do not overlap the current card, so no stacking order ever changes.
- **Neighbours** sit at 0.88 scale and full opacity, and reach full size as they arrive. Nothing is drawn over a card, and no card is dimmed (D166).
- **One swipe moves one card.** The swipe commits when the finger has travelled a quarter of the card's width, or when its speed alone would carry it that far within 0.2 seconds.
- **On release** the card settles with `spring-card`, starting at the finger's speed.
- **At the ends** the card follows the finger with rising resistance and springs back. It never stops dead.
- **A new drag** catches the card where it is.
- **Arrow keys and the on-screen arrows** do the same as a swipe. The arrows are 44 points. At either end that arrow is disabled, not removed.
- **Where you are** is in words under the card, "3 of 20", in `caption` and `bone-dim` with tabular figures. It is not pressable, and there are no dots. With one card there is no count and there are no arrows.
- **A screen reader** hears the card and then the position, "Sol Ring, 3 of 20", in a polite live region.
- **Tilt** on the current card follows the pointer up to 8 degrees and returns to flat with `spring-soft`. No glow.
- **Haptic:** one selection tick when the card changes.

## Scrolling

- **Every card list and grid is virtualised.** Only the rows near the screen exist.
- **Scrolling is the platform's own.** No scripted scroll, no scroll hijacking, no parallax on content.
- **Images fade in** over `quick` as they load, on top of a placeholder of the same size, so nothing shifts.
- **Rows do not animate in as they scroll into view.** Motion on every row turns reading into watching.
- **Horizontal rows** of deck boxes snap to the start of a box and stop quickly.
- **The deck bar** appears with `quick` once the deck's header has scrolled away, and leaves the same way.
- **Group headers** stick while their group is on screen. A header is 40 points on its list's own surface, opaque (`lair-900` on a page, `lair-800` in the tray and the rail), with a `hairline` rule under it only while stuck (D105).
- Tapping the current tab glides its list to the top, with the platform's own smooth scroll: no duration and no token of ours. With less motion asked for, the list is at the top at once (D172).

## Stacks

See the Stack reference.

- **Fanning.** Under the pointer, a stack opens downward from the card the pointer is on: the cards below it go from 20% to 34% of a card showing, on `spring-soft`, each starting 12 ms after the one above it, for the first ten. The card under the pointer and the ones above it stay where they rest (D143).
- **Lifting a card.** The card under the pointer rises 8 points and the cards below it slide down far enough to show it whole, on `spring-card`.
- **On touch** there is no hover. A tap on a card lifts it the same way, and a second tap opens it.
- **Dealing.** The first time a deck opens in the Stacks view, the first thirty cards drop 24 points into their piles on `spring-card`, top to bottom, 3 ms apart, and the rest are placed. Every card is within a point of its place by 350 ms however many there are (D144). It happens once per visit and never on the way back.
- **A very long pile** closes up so it stays within its height, but never under 10% of a card showing, where the name is still whole (D145).
- **Changing view** between strips, stacks, gallery and text is a crossfade over `move`. Cards do not fly between layouts.

## Adding and removing a card

See the Add a card reference.

- A copy of the card leaves from the card that was tapped and travels to the count in the deck bar or the tray. It follows a shallow arc, shrinks to a third of its size and fades in the last fifth of the trip. The trip takes `move` with `ease-in`.
- When it lands, the count ticks and bumps on `spring-pop`.
- The card that was tapped shows its count at once and carries the view's one glow until the copy lands.
- Removing: the strip closes over `quick` and the count ticks down without a bump.
- At a limit, the stepper shakes 4 points left and right once.
- Haptics: light on add and remove, warning at a limit.

## Sheets, the tray and the peek

- A sheet follows the finger exactly. On release it goes to the stop the finger was heading for, judged from position and speed, on `spring-ui`.
- The scrim's darkness follows the sheet's position. It is never animated on its own clock.
- The peek grows from the card that was pressed, from 0.9 scale, on `spring-card`. It leaves over `quick`. With a pointer it opens after the pointer has rested for `quick` (D136). With reduced motion it fades and does not grow.
- Dialogs rise 8 points and fade in over `quick`. Menus fade in over `instant`.
- Toasts rise 16 points over `move` and leave over `quick`. On a wide screen a toast sits at the bottom, centred on the content, and in the wide builder on the results pane (D110). In the builders a toast never covers the control that raised it, so it can sit at the top edge of its pane (D120, D110): there it comes down 16 points over `move`. A toast never slides from one edge to the other: the old one leaves over `quick` where it is, and the new one enters at its own edge.

## Press, hover and home

- **Press:** a card or row scales to 0.97 over `instant` and returns on `spring-card`.
- **Hover on the web:** a card face rises 4 points with the `lift` shadow. Faces in a grid do not tilt. Only the card in card detail tilts.
- **The hand on home** fans out from one pile when the page opens, 40 ms between cards, on `spring-soft`. A card under the pointer rises 12 points and straightens. Nothing moves while the page is idle.
- **A card flip,** for a two-faced card, turns over `slow` and swaps faces at the halfway point.

## Loading

Placeholders pulse between 60% and 100% opacity every 1.2 seconds. No travelling shine. On a strip only its two `lair-800` bars pulse, and the strip stays still (D106).

## Reduced motion

When the system asks for less motion:

| Normally | Becomes |
| --- | --- |
| Paging, fanning, dealing, the hand fanning | The end state, with a fade over `quick` |
| The add-to-deck flight | The count changes. No copy travels. |
| The stepper's shake at a limit | Nothing shakes. The reason and the warning haptic say it. |
| Tilt, hover lift, press scale | Nothing moves. The surface colour still changes. |
| Sheets and the tray | They still follow the finger, and settle without a spring |
| Pulsing placeholders | Still |
| The glide to the top of a list | The list is at the top at once |

Haptics are not motion and stay on.

## Budget

- 60 frames a second on a mid-range Android phone, and the display's full rate where it is higher.
- Animations run off the JavaScript thread.
- No more than thirty things move at once. A deal or a fan beyond that count moves the first thirty and places the rest.
- A response to a touch starts within one frame.
