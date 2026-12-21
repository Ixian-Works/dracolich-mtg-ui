# Boards and commanders

How a player sees the three boards of a deck, moves a card between them, removes it from one, and picks or changes commanders. Written on 2026-11-18, after the deck service began treating a card as one entry per board and learned to move entries and set commanders. It extends [The experience](experience.md). Nothing here needs a running dev environment to check.

## The three boards

| Name in the app | In the service | Counts toward the deck | Shown for |
| --- | --- | --- | --- |
| **Deck** | `MAINBOARD` | Yes | Every format |
| **Sideboard** | `SIDEBOARD` | No, it has its own limit | Formats that use one, and any deck that already holds sideboard cards |
| **Maybe** | `MAYBE_BOARD` | No | Every format |

A card can be in more than one board. Each board's copy is its own entry with its own count, and its own strip.

In a sentence the boards are "your deck", "your sideboard" and "your maybe board": "Counterspell removed from your sideboard." (the card first, D101). The service's own words, mainboard and maybeboard, do not appear in the interface.

Commanders are not a board. They sit above the boards in their own section.

## While building

**One switch.** Under the deck bar, in the rail on a wide screen and in the open tray on a phone, a switch with the boards and their counts: "Deck 67", "Sideboard 3", "Maybe 4". It shows one board at a time.

**The board you are looking at is the board you add to.** There is no separate setting for where a new card goes.

- On Deck, the add control on a card is the filled one from [Add a card](motion.md), and its badge shows the count in the deck.
- On Sideboard or Maybe, a slim bar sits above the search results on a wide screen: "Adding to Sideboard", with a "Back to Deck" action. On a phone the same words take the deck's name's place in the top row (D124). The add control is outlined, not filled, and its name for screen readers says "Add to sideboard".
- A card that is only in another board shows an outlined badge with that board's initial and its count: "S 2", "M 1". Its full name is read out: "2 in sideboard".
- The closed tray on a phone always shows the Deck count, and adds a second small count when the switch is on another board.

**The stepper and remove act on the strip's own board.** Lowering or removing a sideboard copy never touches the deck's copy. The toast names the board: "Counterspell removed from your sideboard." (the card first, D101), with Undo.

## Moving a card

Every strip in the builder has a menu with the moves that apply:

- "Move to deck", "Move to sideboard", "Move to maybe", leaving out the board it is in.
- On a phone the same moves appear when the strip is swiped to the right, and in the menu, so there is always a button. The swipe opens the buttons and moves nothing by itself (D125). Swiping left removes (D119).

A move takes the whole entry, with all its copies.

1. The strip closes over `quick`. The count on the target board's part of the switch bumps on `spring-pop`.
2. A toast says "Counterspell moved to your sideboard.", with Undo for five seconds (the card first, D126).
3. If the target already holds the card, the copies are added together, and the toast says so: "Counterspell moved to your sideboard. Now 3 there."
4. The app does not stop a move that breaks a rule. The rules decide, and the card gets its problem mark.

To move some copies and keep the rest, a player lowers the count here and adds the card on the other board.

## Commanders

**Where they are.** A "Commander" section pinned above the board switch, in the rail, the tray and on the deck page. One strip per commander, two for partners. The deck's cover art is the first commander's. The strip, the empty row and where the section is pinned are on the Boards page (D122).

A commander appears only in this section. It is not listed among the deck's cards, and it has no stepper and no plain "Remove". It leaves through "Remove commander".

**The deck's colours follow them.** When the commanders change, the colour identity in the header, on the deck box and in the search filter changes with them, with a crossfade over `quick`.

**Each commander strip has a menu:** "Change commander", "Add a second commander" when there is one, and "Remove commander".

**Choosing.** "Change" and "Add" open the commander picker from the create flow: a search that starts with legendary creatures, shown as large faces. Choosing one closes the picker.

**When a change puts cards outside the new colours,** the app asks first:

> Change commander to Atraxa, Praetors' Voice?
> 12 cards in this deck are outside its colours. They stay in the deck and are marked.

The actions are "Change commander" and "Cancel". Afterwards a toast offers Undo, and the Rules list offers one action for the marked cards: "Move 12 cards to Maybe".

**From a card already in the deck.** A legendary creature's strip menu has "Make commander". The card leaves the Deck board and becomes the commander.

**With no commander,** the section shows one empty row, "Choose a commander", which opens the picker, and the status pill counts the missing commander as a problem.

**Whether two commanders may be partners** is the rules' call. The app lets a player choose any two, and the Rules list says if they cannot be paired.

**Formats without commanders** have no Commander section.

## On the deck page

Reading a deck, the boards are sections of one list, in this order: Commander, Deck, Sideboard, Maybe.

- Deck is grouped as the player chose (by type, mana value or colour). Sideboard and Maybe are plain lists.
- Maybe starts closed, with a heading that says what it is: "Maybe, 4 cards, not counted".
- The deck bar counts Deck and commanders only: "67 of 100". Sideboard has its own line when the format has one: "Sideboard 3 of 15".
- Statistics describe the Deck board and the commanders.
- The exported text is grouped the same way.

## For screen readers and keyboards

- The board switch is a set of tabs. Each tab's name includes its count.
- Every move and removal is a named button. Nothing depends on a swipe or a drag.
- The "Adding to" bar is announced when the board changes.
- The confirmation for a commander change is a dialog with the count of affected cards in its text.
