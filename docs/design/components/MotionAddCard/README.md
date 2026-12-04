Adding a card is the action a player repeats most, so it answers at once, shows where the card went and forgives a slip. Press the plus on a card, then try Undo. Press the plus on Sol Ring to see a limit.

- The card that was tapped shows its count in the same frame and carries the view's one glow.
- A copy of the card travels to the count in the deck bar along a shallow arc. It shrinks to a third of its size and fades in the last fifth of the trip, which takes `move` (250 ms) with an ease-in.
- When the copy lands, the count ticks and bumps on `spring-pop`, and the glow ends.
- A toast offers Undo for five seconds. Undo restores the exact previous state, including when it is pressed before the copy has landed.
- One toast at a time, naming the card and the board: "Lightning Bolt added to your deck." Quick taps on one card are one change, "3 Lightning Bolt added to your deck.", and Undo takes them all back (D101).
- The minus at one copy removes the card, with no confirmation. The strips that move up take no press on their steppers until 200 ms after the list settles (D102).
- When saving fails, the card and count return and a `danger` toast says "Couldn't add Lightning Bolt. Your deck is as it was." (D104).
- At a limit the plus is `bone-faint` and still answers: the control shakes 4 points once and the reason is given, such as "Commander decks take one copy of each card." It joins a toast that has Undo and never replaces it. Copies in the deck and the sideboard count together. With less motion asked for, nothing shakes (D103).
- In the app this comes with a light haptic on add and remove, and a warning haptic at a limit.
- With reduce-motion on, nothing travels or bumps. The count just changes.
