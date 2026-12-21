The stack shows how a pile of cards opens, how one card is lifted out of it, and how a deck is dealt into its piles.

- At rest each card shows 20% of itself, enough for its name. Under the pointer the stack opens downward from the card the pointer is on: the cards below it show 34% each, on `spring-soft`, each starting 12 ms after the one above, for the first ten. The card under the pointer and the ones above it stay where they are (D143).
- The card under the pointer rises 8 points, and the cards below it slide down to show it whole, on `spring-card`.
- On touch there is no hover. A tap lifts a card the same way, and a second tap opens it.
- Dealing: the first time a deck opens in the Stacks view, the first thirty cards drop 24 points into place on `spring-card`, 3 ms apart, and the rest are placed. Every card is within a point of its place by 350 ms. It runs once per visit (D144).
- A very long pile closes up, but never under 10% of a card, where the name is still whole (D145).
- The stacking order is fixed. Cards never change layers during a move.
- With reduce-motion on, cards are placed without travelling.

The coloured blocks stand in for card art.
