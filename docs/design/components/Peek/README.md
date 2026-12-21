The peek shows any card in full without leaving the screen: a long-press on touch, hover with a pointer, Space with a keyboard. The preview draws a phone pressed low and pressed high, and a wide screen with a pointer. Open it with a size in the address, such as `#360x640&press=7`, `#390x844&top=47&bottom=34&press=4` or `#1280x720&hover=9`; add `&centre` to see the peek centred, and `&w=280` for another width.

- **On touch** the peek is `card-lg` on `scrim`, centred across. It sits above the finger with 32 points clear when that fits, else below it. When neither side takes `card-lg`, it is as large as fits on the roomier side, never under `card-md`, and else centred (D134).
- **A long-press of 350 ms** opens it. Lifting closes it and fires no tap. A finger that moves first is scrolling. The peek has no buttons (D135).
- **With a pointer** there is no scrim. The peek opens beside the card after a short rest and leaves with the pointer. Space opens it for a keyboard, and Escape closes it (D136).
- **The artist** is credited in one line under the face. The face is whole, with no outline in the card's colours (D137).
- It grows from the pressed card from 0.9 scale on `spring-card` and leaves over `quick`. With reduced motion it fades.

The dashed ring is the finger and the triangle is the pointer. The card and the artist are invented.
