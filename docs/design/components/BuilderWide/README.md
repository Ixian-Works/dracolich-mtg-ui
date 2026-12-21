The builder on a wide screen: the cards being chosen from, the deck and the card under the pointer, all in view. The preview draws it at 1024 by 720. Open it with a size in the address, such as `#1440x960`, to see another window.

- Two panes under the top bar and the deck bar, with `space-6` between. The rail is `rail-width` from 1024 up and 320 from 768 to 1023. Each pane scrolls by itself (D107).
- The results are a grid whose faces follow their columns (D106): two columns at 768, three at 1024, four from 1280 up.
- The rail is a `lair-800` panel with `space-2` padding. It holds the pinned preview, the tabs "Cards" and "Counsel", the boards switch, and the deck as strips with a stepper on each (D108).
- In the 320 rail a strip has no art window, so its name keeps 172 points. Its other parts keep their places.
- Every face has a row under it, 36 points tall, with the stepper, or the add control alone for a card not in the deck (D168). Every column here is wider than the 88 points the stepper needs: 180 at 768, 173 at 1024, 190 from 1280.
- The pinned preview is a face at `card-lg`. It shows the card last pointed at, focused or added. It is drawn only while the rail is at least 826 points tall, so a header and five strips stay in view under it. In a shorter rail, hovering peeks (D109).
- The toast sits at the bottom of the results pane, centred on the pane, at most 480 points wide. It covers neither the rail nor the preview (D110).
- `/` focuses search, Enter adds, the arrows move through the results, and Ctrl+Z or Cmd+Z is Undo while its toast is up (D111).
- The switch "Legal in this deck" is on each time the builder opens (D112).

The preview's top bar and deck bar are each drawn 56 points tall. The deck bar's height is #21's to set.

The coloured blocks stand in for card images and art.
