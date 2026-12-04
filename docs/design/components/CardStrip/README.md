The card strip is the row that shows a card in every list: the deck page, the builder, counsel suggestions and search in list mode.

- It is `strip-height` tall. From the left: the count, an art window `strip-art` wide, the name over the type line, then the mana cost.
- The cost has at most five symbols to a row and wraps to a second. Over ten symbols it drops to 12 points, still five to a row, so eleven to fifteen symbols make three rows. The name and type line always keep at least 84 points (D94).
- A strip narrower than 312 points has no art window, whatever its right side holds: a cost, a stepper, a card with no art crop, or the placeholder. Its other parts keep their places (D94). A 360 phone's strip is 312 and keeps the window; a 320 phone's is 272 and has none.
- The art window is a plain crop of the card's art. Nothing is drawn over it. The artist is credited in the peek and in card detail.
- A card with no art crop has an empty window: `lair-800` with a `hairline` edge, the same size. The full card image is never cropped to fill it (D96).
- The name is `label` in the text face and is cut with an ellipsis when it runs out of room. The type line is `caption`.
- At rest the strip sits on `lair-700`. Under the pointer or the finger it moves to `lair-600`.
- When the deck is being edited, the right side holds a stepper in the cost's place, at every width (D95). The plus stops at the format's limit and says why.
- A strip that breaks a rule replaces its type line with the problem, in `danger` with an icon. On a narrow strip the problem is cut with an ellipsis; its full words are the icon's accessible description and are in the list of problems.
- Tap opens the card. Hover or long-press peeks at it.

The mana cost is 16 points (D90), drawn like ColorIdentity. The coloured discs in the preview stand in for the game's mana symbols, and the coloured blocks stand in for card art.
