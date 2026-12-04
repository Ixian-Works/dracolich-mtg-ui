# Guests and accounts

What a visitor without an account sees, how their decks come with them when they sign up, and the screens for signing in, signing up and recovering a password. Written on 2026-11-18. It extends [The experience](experience.md), where home says "Start a deck. No account needed." Nothing here needs a running dev environment to check.

## Guests

A visitor without an account is a **guest**, and a deck they build is a **guest deck**. The word appears in the interface. "Anonymous" does not.

### What a guest can do

| Action | As a guest |
| --- | --- |
| Search and read cards | Yes |
| Build a deck, edit it, read its statistics and rule checks | Yes |
| Come back to a guest deck | On the same device, for the guest period |
| Share a deck or make it public | No. The action reads "Sign up to share" |
| Favorite a deck, copy someone's deck | No. Each opens sign-in with its own line |
| Ask the assistant | No. The Counsel panel says "Sign in to ask the dracolich" |

A control a guest cannot use stays visible and says what unlocks it. It is never hidden and never fails silently.

### The guest period

How long a guest's decks are kept is one value, the **guest period**, and every sentence below takes it from one place in the copy file. On 2026-11-18 it is 24 hours from a guest's first visit. The owner is being asked for a longer one, and the likely answer is 30 days from the last visit. The words work for either:

| Guest period | In a sentence | Time left |
| --- | --- | --- |
| 24 hours from the first visit | "Guest decks are kept for 24 hours." | "about 20 more hours" |
| 30 days from the last visit | "Guest decks are kept for 30 days after your last visit." | "about 29 more days" |

Time left is shown in the largest whole unit, rounded down: days above 48 hours, hours below. Under two hours it reads "less than 2 hours", and under one, "less than an hour".

### The guest notice

A guest deck carries one notice, in the builder and on the deck page. It is the only place the app asks a guest to sign up while they build. There is no pop-up and no interruption.

- **Wide screens.** One line under the deck bar, on `lair-700` with an information icon in `bone-dim`: "Guest deck. Kept on this device for about 20 more hours." Then two actions as text buttons: "Sign up to keep it" and "Sign in".
- **Phones.** A chip in the builder's top bar, "Guest deck", with the hours beside it: "20 h". It opens a sheet with the same sentence and the same two actions.
- **Under two hours** the notice changes to `warning` with its icon. With a period that restarts on every visit, a player who is building never sees that.
- The notice cannot be closed. It is one line, and it is true for as long as it shows.

**Where the time comes from.** The deck service is gaining one read that tells a signed-out app whether it is a guest and when that identity ends. The app asks it when it opens and shows that time. Until the read exists, the app guesses: it remembers on the device when it first called the deck service without an account and counts the guest period from there.

### Decks and home, as a guest

- **Decks tab.** A heading, "On this device", then the guest decks as deck boxes with the notice above them. The primary action is "Sign up to keep them", with "Sign in" beside it. The app remembers which decks these are on the device, because the service cannot list them.
- **Decks tab with no guest decks.** "Your hoard is empty. Build your first deck. No account needed." with the action "Start a deck", and "Sign in" below it.
- **Home.** A guest with a deck gets "Continue building" with that deck's box, above the introduction.

### Signing up with a guest deck

The sign-up and sign-in screens carry one line under the title when the device holds guest decks: "Your deck Atraxa comes with you." For several: "Your 3 guest decks come with you."

After sign-up, the "Check your email" screen adds: "Confirm from any device. Then sign in here, on this device, to keep your deck. It is kept for about 20 more hours." With several: "to keep your decks. They are kept for about 20 more hours." The last sentence is left out when more than two days remain. A third action, "Keep building", returns to the deck.

### At sign-in

1. Sign-in finishes and closes as it does today. Keeping the decks happens after it, in the background. Sign-in never waits for it and never fails because of it.
2. The player is back where they were. On a guest deck, the notice goes and Share works.
3. One toast says what was kept: "Atraxa is now in your decks." For several: "3 decks are now in your decks."
4. A deck that was already kept is forgotten without a word.
5. A deck the service refuses gets one plain toast for the whole sign-in, with an information icon and no state colour. The service is being changed to say why, and each reason has its words, chosen by error code:
   - Its time passed, or the device no longer holds a guest identity: "A guest deck could not be kept.", or "2 guest decks could not be kept.", followed by the guest period's sentence: "Guest decks are kept for 24 hours."
   - It was built as a guest on another device or browser: "A guest deck could not be kept. It was built on another device. Sign in there to keep it."
   - Until the two codes exist, every refusal uses the first.
6. With no connection, the app keeps its list and tries again the next time it opens signed in.

### A guest deck that is gone

Opening a guest deck after its time shows a screen, not an error:

> This guest deck is gone
> Guest decks are kept for 24 hours. With an account, your decks stay.

The first sentence is the guest period's.

The actions are "Start a new deck" and "Sign up". The deck leaves "On this device".

Most players come back through Home or Decks and never open the deck. There, one toast says it, once: "Your guest deck Atraxa is gone." or "Your 3 guest decks are gone.", with the guest period's sentence and "With an account, your decks stay." It has an information icon and no state colour. The deck leaves the list, and its own page still opens the screen above.

## Account screens

### One frame

Sign in, sign up, check your email and the password screens share one frame.

- One column, at most 400 points wide. On a wide screen it is a panel on `lair-800` with a `hairline` and `radius-lg`. On a phone it fills the screen.
- The emblem at 48 points, then the title in `title`.
- A field has its label above it in `label`, is 48 points tall with an `edge` border, and shows the soulfire focus ring. A hint sits under the field in `caption` and `bone-dim` before anything is typed. An error replaces the hint, in `danger` with an icon.
- One primary button, full width, filled with `soulfire-deep`. It does not glow.
- Links are `soulfire` text. Today the link to the other screen is gold, and gold belongs to game objects.
- A password field has a "Show" control at its right end.
- A close button in the corner returns to where the player was.

### Sign in

Fields: Username, Password. Under the password, "Forgot password?". Primary: "Sign in". Below: "New here? Sign up".

| What happened | What it says |
| --- | --- |
| Wrong username or password | "That username and password don't match." It never says which one was wrong. |
| The email is not confirmed | "Confirm your email to sign in. We sent a link to the address you signed up with." With "Send it again". |
| The service does not answer | "Sign in isn't answering. Try again in a moment." |

After signing in, the player returns to the screen they came from.

**A session that ended.** When the app can no longer renew a player's session, it opens sign-in over the screen they are on, with one line under the title: "Your session ended. Sign in again to continue." The screen behind stays as it was, with anything they had typed. The player is not shown as a guest in the meantime, and nothing they do is saved as a guest's.

### Sign up

Fields, each with its hint:

- **Username.** "3 to 30 letters, numbers or underscores. Other players see it."
- **Email.** "We send one link to confirm it."
- **Password.** "At least 8 characters."

Primary: "Create account". Below: "Already have an account? Sign in".

- A username or an email that is taken is said on that field, when the form is sent.
- The password is typed once, with the Show control. The second "Confirm password" field goes when password reset exists. Until then it stays, because a mistyped password cannot be recovered.
- A line under the button links the Terms and the Privacy policy, once those pages exist.

### Check your email

Replaces the form after sign-up.

> Check your email
> We sent a link to name@example.com. It lasts 24 hours.

- Primary: "Go to sign in".
- "Send it again". After a tap it reads "Sent. You can ask again in a minute." and waits a minute.
- If the email could not be sent, the screen says so and offers "Send it again". Until the service can resend, it gives the support address instead.

### Forgot password

Title "Reset your password". One field, Email. Primary: "Send reset link".

Whatever the address, the answer is the same: "If an account uses that address, a reset link is on its way." with how long the link lasts and "Back to sign in". The screen never says whether an address has an account.

### Choose a new password

Opened by the link in the email, outside the app's shell like the confirmation screen.

- Title "Choose a new password". One password field with its hint and the Show control. Primary: "Save password".
- Done: "Your password is changed. Every device was signed out." with "Sign in".
- A link that expired or was used: "This link has expired or was already used." with "Send a new link".

### Change password

From Settings. Fields: Current password, New password. Primary: "Change password". A wrong current password is said on its field. On success the screen closes with the toast "Password changed".

### Delete account

From Settings, last on the screen. It opens its own screen in the account frame.

Two things about deleting are the owner's to set and may change: how long a player has to change their mind, the **grace period**, and whether there is one at all. The words take the period from one value, as the guest period does. The text below is written for 14 days.

**The screen.** Title "Delete your account". Then what will happen, as a short list with the player's own numbers:

- "Your account, username and email are deleted."
- "Your 14 decks are deleted, 3 of them public. Links to them stop working."
- "Your favorites are removed, and so are your conversations with the assistant."
- "Decks other players copied from yours stay theirs."

Then the grace period, in `body`: "You have 14 days to change your mind. Sign in before then and your account is kept. After that it cannot be brought back."

**Keep a copy first.** One action above the form, "Export my decks", gives every deck as text in one sheet, each under its name, with "Copy text" and, on a phone, "Share". It is the export sheet from the deck page with all the decks in it.

**The form.** One field, Password, with the Show control. Two buttons:

- "Keep my account" is the primary button. It returns to Settings.
- "Delete account" is the danger button, in `danger` with an icon and its words. It is off until a password is typed.

The drawing is on the DeleteAccount page. The danger button is an outline (D153), the keyboard's own key never sends this form (D154), a failure is said directly above the buttons (D155), and the screen afterwards and the web page are in D156.

| What happened | What the player sees |
| --- | --- |
| Wrong password | "That password doesn't match." on the field |
| The service does not answer | "We couldn't delete your account. Nothing has changed. Try again in a moment." |

**Afterwards.** The player is signed out on every device, and a screen says what happens next: "Your account will be deleted on 2 December 2026. Sign in before then to keep it." with the action "Done", which opens Home. With no grace period it says "Your account is deleted."

**Changing their mind.** Signing in during the grace period keeps the account. Sign-in works as usual, and a notice that stays until it is closed says: "Welcome back. Your account is no longer set to be deleted."

**From the moment a player asks,** their profile and their public decks are no longer shown to anyone else. They come back if the player signs in during the grace period.

**The email.** It follows the rules for account emails (`apps.md`, not yet in this repository). Subject: "Your Dracolich account will be deleted on 2 December". It says what is deleted and when, that signing in before then keeps the account, and one line: "If this wasn't you, sign in and change your password."

**The web page.** The stores ask for an address where deletion can be started without the app. `/delete-account` is a page outside the app's shell, open to anyone: the same list of what is deleted, then "Sign in to delete your account", which opens the screen above. For someone who cannot sign in, it gives the reset-password link and the support address.

### What waits for the service

"Forgot password?", "Send it again", the reset screens, "Change password" and "Delete account" appear only when the user service can do them. Until then they are left out, not disabled.

## The reset email

It follows the rules for account emails (`apps.md`, not yet in this repository).

- Subject: "Reset your Dracolich password".
- One button, "Choose a new password", and the same link as text below it.
- One line: "If you didn't ask for this, ignore this email. Your password stays as it is."
- Footer: why they got the email, how long the link lasts, and the maker's mark.

## For screen readers and keyboards

- Every field has a visible label. An error is tied to its field and announced when it appears.
- Sending a form with a mistake moves focus to the first field that needs fixing.
- Fields say what they are to password managers: username, email, current password, new password.
- "Show" is a toggle button named "Show password".
- Enter sends the form. Escape closes it.
- On a phone the keyboard's own key moves to the next field, and on the last field it sends the form (D133).
- The guest notice is announced once when a guest deck opens, and again when it changes to its warning.
