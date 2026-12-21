The tab bar is the phone's navigation, below 768 points: Home, Cards, Decks and Account. A wide screen keeps its top bar.

- Opaque `lair-800` with a `hairline` rule on top, 56 points tall above the bottom safe area (D114).
- A tab is a 24-point icon over its label in `caption`. Its whole cell is the target: 80 points wide at 320, 90 at 360.
- The selected tab has a filled icon, and its icon and label are `soulfire`. The others have the outline icon in `bone-dim`. No glow (D113).
- The icons are Ionicons: `home`, `library`, `layers` and `person-circle`, each with its `-outline` form. The preview's drawings are stand-ins for them.
- The label grows with the phone's text size up to 16 points, and the bar grows with it.
- Every screen belongs to one tab. A card opened from inside a deck keeps Decks selected. Pressing the selected tab goes to its first screen, then to the top (D115).
- The bar is hidden while building and while the keyboard is up.
- For a screen reader the bar is a tab list, each tab has its name, and the selected one is announced as selected.
