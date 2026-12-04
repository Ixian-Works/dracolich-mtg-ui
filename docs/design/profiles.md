# Public profiles

A player's page: their name and the decks they have made public. Written on 2026-11-18. It builds on the deck box in [The experience](experience.md) and on the deck page's actions in "More screens" (`more-screens.md`, not yet in this repository). Nothing here needs a running dev environment to check.

## What a profile is

A profile shows two things: who the player is, and their public decks. It has no picture, no biography and no follower count. A deck builder's profile is a shelf of decks, and anything else is a field to moderate.

- **Every account has one.** There is nothing to set up. A profile with no public decks says so.
- **Guests have none.**
- **It looks the same to everyone**, signed in or not, except that its owner gets one extra line and one extra action.

## Getting there

- **The byline.** A deck that is not the viewer's shows "by stilgar" under its name, on the deck page and on the deck box, in `caption` and `bone-dim`. On the deck page the name is a link in `soulfire`. On a deck box the whole box opens the deck, so the byline there is text: one row, cut at its end when the username does not fit, with the username in full in the box's name for a screen reader. In a list that can hold other players' decks, the viewer's own deck reads "by you" (D151). A profile's own boxes carry no byline (D152).
- **Your own.** The Account screen has "My profile", first in its list.
- **A link.** The address is the username: `/u/stilgar`. It works signed out.

## The page

**Header.**

- The username at 32 pixels in the text face, in `bone`. A username is a name, so it is not set in the display face and is not gold.
- One line under it in `body` and `bone-dim`: "12 public decks". With a join date when the service gives one: "12 public decks. Here since March 2026."
- One action at the right, "Share", which hands over the profile's link the way a deck's Share does.

**Decks.**

- A row of format chips, shown only for the formats this player has public decks in, with "All" first.
- The grid of deck boxes from the deck list, most recently changed first. Each box shows its favorite star and count as on any deck that is not the viewer's.
- The list loads a page at a time as the player scrolls.

**The four faces.**

| Face | What shows |
| --- | --- |
| Loading | The header as a placeholder and six deck box placeholders |
| Empty | "stilgar has no public decks yet." |
| Not found | "No player by that name." with the action "Browse decks" |
| Error | What went wrong, with Retry |

## Your own profile

The same page, with two additions:

- A line above the grid in `bone-dim` with an information icon: "This is what other players see. 3 private decks are not shown." The count is left out when there are none.
- When it is empty: "You have no public decks yet. Make a deck public and it appears here." with the action "Go to my decks".

Making a deck public or private happens on the deck, in its Share sheet. The profile has no controls of its own.

## Favorites stay private

A profile does not show the decks its player has favorited. A favorite is a bookmark, and a player has not been told it would be shown to others. If favorites come to profiles later, it is behind a setting that starts off: "Show my favorites on my profile".

## The Account screen

Small changes that come with "My profile":

- The header is the username at 32 pixels in the text face, in `bone`. Today it is in the display face, in gold, with the account's access level printed under it. The access level goes.
- The list reads: My profile, My decks, Favorites, Settings.

## Reporting

A public deck's name and description are written by players, and so is a username. The deck page's and the profile's "More" menu get one item, "Report", once there is somewhere for a report to go. It opens a sheet with a short list of reasons and one optional line of text, and answers "Thanks. We'll look at it." Until the service can take a report, the item is left out.

## For screen readers and keyboards

- The page's title for a screen reader is the username, then "profile".
- The byline link is named in full: "Decks by stilgar".
- The format chips are a set of toggle buttons, and the one in use reports that it is on.
- The line on your own profile is read once when the page opens.
