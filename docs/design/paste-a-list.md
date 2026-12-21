# Paste a list

How a player brings in a deck they already have as text. Written on 2026-11-18. It extends "Creating a deck" in [The experience](experience.md), where "Paste a list" sits beside "Start empty". Nothing here needs a running dev environment to check.

Today the paste box is a hidden part of the new-deck form. One line the library cannot match fails the whole list, and the player is shown the service's message with line numbers. This page replaces that with a check before anything is saved.

## The rule

**Nothing is saved until the player has seen what was found.** The list is checked first. The player sees the cards by board, sees the lines that did not match, and fixes or skips them. One bad line never costs them the other ninety-nine.

## Where it starts

- In the create flow, after the format is chosen: "Paste a list" beside "Start empty".
- A guest can paste a list. The deck is a guest deck like any other.

## The paste screen

- **Title** "Paste a list". The chosen format shows as a chip that can be changed.
- **The box.** A text area with the label "Deck list", at least ten lines tall, in `body` with tabular figures. No correction and no capitalising by the keyboard.
- **The hint** under it, in `caption`: "One card per line, count first: 4 Lightning Bolt. Headings such as Commander, Sideboard and Maybe put the cards under them in that board."
- **Paste**, a button at the box's corner, fills it from the clipboard in one tap. **Clear** appears when there is text.
- **Primary: "Check list".** It is off while the box is empty.

### What the box accepts

A player copies a list from wherever their deck lives, so the box takes lists the way other products write them:

| In the list | Read as |
| --- | --- |
| `4 Lightning Bolt`, `4x Lightning Bolt` | Four copies |
| `Lightning Bolt` with no count | One copy |
| `4 Lightning Bolt (M21) 162`, `1 Sol Ring *F*` | The card. The set, number and foil mark are ignored |
| A heading: `Commander`, `Deck`, `Sideboard`, `Maybeboard`, with or without `//` in front or `:` after | The board for the lines that follow |
| `SB: 2 Negate` | Two copies in the sideboard |
| A blank line, or a line starting with `//` that is not a heading | Skipped |

Export writes the same headings, so a list exported from Dracolich pastes back in unchanged.

## The check

"Check list" sends the text to be read. The button shows "Checking" and the box stays as it is. Then the screen becomes the result:

1. **A summary** in `body-lg`: "97 cards found. 3 lines need a look." With nothing wrong: "100 cards found."
2. **Needs a look**, first, when there is anything in it. One row per line that did not match:
   - the line as it was pasted, and its line number in `caption`;
   - the reason in plain words: "No card has this name" or "This line isn't a card";
   - up to three near names as buttons, "Swords to Plowshares?", when the library can offer them;
   - two actions: "Edit", which turns the row into a field and checks that line again, and "Skip".
   - The row's layout and sizes are on the PasteResult page (D131), and the bar of actions on a phone is D132.
3. **The boards**, as sections in the deck page's order: Commander, Deck, Sideboard, Maybe. Each card is a strip with its count. The strips are for reading here. Editing comes after the deck exists.
4. **Rule checks** as the status pill, with the count of problems. They inform. They never stop the deck from being created.
5. **The name**, a field above the summary. It starts as the commander's name when the list has one, and "Pasted deck" otherwise.

**The actions.**

- With nothing in "Needs a look": primary "Create deck".
- With lines still there: primary "Create deck without 3 lines", and "Back to the list" to edit the text as a whole.
- A second commander is taken when the list has two under its Commander heading. More than two is a line that needs a look.

## After creating

The deck page opens, not the builder, because the deck already has its cards. The deck is dealt once. A toast says "Deck created." or "Deck created. 3 lines were left out.", and the second has a "Show" action that opens the skipped lines as text the player can copy.

## When it goes wrong

| What happened | What the player sees |
| --- | --- |
| The library does not answer | "The card library isn't answering. Your list is still here. Try again shortly." The text stays in the box. |
| No line is a card | "No cards found in this list." with the hint shown again. |
| The player leaves with a checked list not yet created | A confirmation: "Leave without creating the deck? Your list will be lost." |

## Until the service can check a list

The check needs the deck service to answer line by line. Today it answers only for the whole list, and refuses it when any line fails. Until that changes, the screen works in a shorter form:

- "Check list" is "Create deck", and the list is sent to be created.
- When lines fail, the screen shows "Needs a look" with those lines and their reasons, and the player edits the text and tries again. There is no "Skip", no near names and no strips before creating.

## Pasting into a deck that exists

Wanted, and waiting for the service. In the builder, the deck's menu has "Paste cards". The same box opens. Cards go to the board in view unless the list's headings say otherwise, and the check says what will happen before it does: "12 new cards. 3 are already in the deck and their counts will go up."

## For screen readers and keyboards

- The box has a visible label, and its hint is tied to it.
- After a check, focus moves to the summary, which is read out.
- "Needs a look" is a list. Each row's actions are buttons named with the line: "Edit line 14", "Skip line 14".
- A near name is a button that says what it does: "Use Swords to Plowshares".
