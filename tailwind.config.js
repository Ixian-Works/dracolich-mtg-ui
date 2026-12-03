/** @type {import('tailwindcss').Config} */
//
// The theme comes from the design tokens in `lib/tokens.js`, the one source
// for colours and radii. Add or change a value there, never here.
//
// Colour classes use the token's name in kebab case: `bg-lair-900`,
// `text-bone-dim`, `border-hairline`, `text-soulfire`, `bg-hoard-gold`,
// `text-danger`. Radius classes are `rounded-sm` (4), `rounded-md` (8),
// `rounded-lg` (12) and `rounded-full`.
const plugin = require("tailwindcss/plugin");
const { fonts, legacy, tailwindColors, tailwindRadius, tailwindType } = require("./lib/tokens");

module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    // Sizes come only from the eight text styles below.
    fontSize: {},
    extend: {
      colors: tailwindColors(),
      // Not classes: read by theme("legacy.…") in global.css only.
      legacy,
      fontFamily: {
        // Loaded in app/_layout.tsx. The default is the text face.
        sans: [fonts.text400, "system-ui", "sans-serif"],
        display: [fonts.display700, "Cinzel", "serif"],
      },
      borderRadius: tailwindRadius(),
    },
  },
  plugins: [plugin(({ addUtilities }) => addUtilities(tailwindType()))],
};
