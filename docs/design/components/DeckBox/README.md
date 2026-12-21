The deck box is how a deck appears in a list: on home, in the deck list and on Favorites.

- On top is a 16:9 window on the cover art, untinted, with nothing drawn over it. It uses the art crop only, and never a full card cropped to fit. Below is a label area on `lair-700`. One `hairline` frame with `radius-lg` holds both, and a `hairline` rule parts them on every box, with or without art.
- The label area holds the name in `label`, then one line of facts in `caption` and `bone-dim`, then a strip.
- The name is two lines at most, and always has room for two. The line of facts has room for two lines when the box is narrower than 180 points. The narrowest box is 148 points, which gives two columns on a phone 360 wide. A narrower phone shows one column (D82). Boxes in a grid are the same height, and the height follows the player's text size.
- The line of facts is the format and the card count, "Commander · 100 cards". A draft says so in words with its progress, "Commander · draft, 67 of 100". In a format with no set size it is "Legacy · draft". The count is the commanders and the Deck board.
- The strip is 44 points tall. The colour identity is at its left, as mana symbols, which wrap to a second row when they don't fit. What is at the right never shrinks. At its right is the favorite star, or on a player's own decks "Private" with a lock or "Unlisted" with a link.
- A deck with no cover art shows the plain `lair-700` surface with nothing printed on it. The artist is credited on the deck's page.
- There is no status pill until the deck list can say how many rule problems a deck has. No gap is left for it. When it comes, it is the words "2 problems" with an icon, on a player's own decks only, and it is not a button. On a draft, being short of cards does not count. Nor do cards that could not be checked. A deck with no stored count has no pill, and a box never says when its count is from.
- The window, the name and the facts are one button that opens the deck. Its name for a screen reader is the deck, then the facts: "Atraxa counters, Commander, draft, 67 of 100". The star is beside that button and never inside it.
- A box does not glow.

The colour identity is drawn by the ColorIdentity helper, at 16 (D90). The coloured discs in the preview stand in for the game's mana symbols, and the coloured blocks stand in for cover art.
