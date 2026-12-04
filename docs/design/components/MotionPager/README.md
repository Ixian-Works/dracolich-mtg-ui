The pager moves between cards inside card detail. It is the carousel's new job. Drag it, flick it, or focus it and use the arrow keys.

- Three cards exist at a time: the current one and one neighbour each side. Neighbours never overlap the current card, so the stacking order never changes during a move.
- Neighbours sit at 0.88 scale and full opacity. Nothing is drawn over a card, and no card is dimmed (D166).
- One swipe moves one card. It commits when the finger has travelled a quarter of a slot, or when its speed would carry it that far within 0.2 seconds.
- On release the card settles on `spring-card`, starting at the finger's speed.
- At either end the card follows the finger with rising resistance and springs back.
- The arrows are 44 points. At either end that arrow is disabled, not removed.
- "3 of 20" sits between the arrows, in `caption` and `bone-dim`. It is not pressable, and there are no dots. With one card there is no count and there are no arrows.
- A screen reader hears the card and then the position, "Sol Ring, 3 of 20", in a polite live region.
- A new drag catches the card wherever it is, including mid-spring.
- With reduce-motion on, the card changes without travelling.

Not shown here: the 8-degree tilt on the current card, and the selection haptic when the card changes.
