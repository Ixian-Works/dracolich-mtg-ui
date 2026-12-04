The card face is the full card image, shown in search grids, the gallery, card detail and the peek.

- In the app the face is the real card image, whole and unaltered, at 63:88 with `radius-card` corners. The preview draws a stand-in with a coloured block for the art.
- Sizes run from `card-xs` to `card-xl`. In a grid the face follows its column and takes no size token: three columns on a phone, and columns of `card-md` or wider on a wide screen (D106).
- Nothing of ours sits on a card's image: no count, no control, no badge (D168).
- **Where a deck is being built, every face has a row under it**, 36 points tall. Each control in it is a 28-point disc inside a 44-point target, which reaches 8 points into the gap below the row. In a column of 88 points or wider the targets also reach 8 points sideways into the gutters, and the discs sit flush with the face's edges.
  - A card not in the deck: the add control alone, at the right.
  - A card in the deck, in a column of 88 points or wider: the stepper, with minus, the count and plus. That is every phone column but the narrowest (93, 103 and 117) and every column of the wide builder.
  - A card in the deck, in a narrower column (80, on a 320 phone): the count at the left and the add control at the right, inside the column. The minus is on the card's strip in the deck list, or Undo.
  - 88 is measured: a two-figure count is 16 points wide in `label`, and each 44-point target keeps 36 inside the column.
  - Every face in the builder has the row, so the rows of faces stay level.
- Plain card search has no row. Its counts are as before.
- The preview draws the row at 80, 93, 103, 117 and 182, for a card not in the deck, with one copy and with twelve.
- A face whose image is missing is the frame on `lair-700` with the card's name. The app has no card back (D167).
- The card that was just added carries the view's one glow for a moment. No other face glows.
- Tap opens the card. Hover or long-press peeks at it.
