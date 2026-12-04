# Messages by error code

What a player reads when a service answers with an error. The interface chooses the words by the error's code and never prints the service's own message (D25). Written on 2026-12-04 from the code lists of the five services, read on their default branches that day. Alia read every row on 2026-12-04 (D164).

## How a message is shown

- **On a field** when one field caused it: the field's error line, in place of its hint.
- **In place** when a screen or a panel could not do its work: the error face (D149), or one line where the answer was expected.
- **In a toast** when an action failed and the screen is otherwise fine.
- A code is never shown to a player. It goes in the app's log.
- **Any code not in this table**, and any error without a code, reads: "Something went wrong on our side. Try again in a moment."

## Accounts

| Code | What happened | What the player reads | Where |
| --- | --- | --- | --- |
| `DMD013` | The username is taken | "That username is taken. Try another." | On the Username field |
| `DMD014` | A confirmation link that is unknown or expired | "This link has expired or was already used." with "Send a new link" | In place |
| `DMD015` | Signing in before confirming the email | "Confirm your email to sign in. We sent a link to the address you signed up with." with "Send it again" | In place, on sign in |
| `DMD016` | A wrong username or password | "That username and password don't match." | In place, on sign in |
| `DMD017`, `DMD055`, `DMD054` | The session can no longer be renewed, or a token is refused | Sign-in opens over the screen with "Your session ended. Sign in again to continue." | Sign in |
| `DMD018` | A password that is too short | "Use at least 8 characters." | On the password field |
| `DMD019` | An email address that is not one | "That doesn't look like an email address." | On the Email field |
| `DMD020` | The account was made and the confirmation email did not send | "Your account is ready, but the email didn't send." with "Send it again" | In place, on "Check your email" |
| `DMD051` | Confirming an account that is already confirmed | "This account is already confirmed." with "Sign in" | In place |
| `DMD052` | A reset link that is unknown, used or expired | "This link has expired or was already used." with "Send a new link" | In place |
| `DMD053` | A wrong current password | "That password doesn't match." | On the password field |

## The card library

| Code | What happened | What the player reads | Where |
| --- | --- | --- | --- |
| `DMD021` | A card or a set that does not exist | "We couldn't find that card." or "We couldn't find that set." with "Search cards" | In place |
| `DMD029`, `DMD030`, `DMD031`, `DMD032` | The library did not answer | Where a deck is open: "The card library isn't answering. Your deck is saved. Try again shortly." On card search, card detail and Sets, where there is no deck: "The card library isn't answering. Try again shortly." In "Paste a list": "The card library isn't answering. Your list is still here. Try again shortly." | In place, or a toast after an action |

## Decks

| Code | What happened | What the player reads | Where |
| --- | --- | --- | --- |
| `DMD033` | A deck that does not exist or cannot be seen | "This deck isn't here. It may have been deleted or made private." with "Browse decks" | In place |
| `DMD034` | Signed out, or not the deck's owner | Signed out: sign-in opens with the line for that action. Signed in: "Only this deck's owner can change it." | Sign in, or a toast |
| `DMD035` | A pasted list that could not be read | "We couldn't read that list. Check it and try again." The text stays in the box. | In place |
| `DMD036` | Claiming a guest deck that an account already has | "This deck already belongs to an account." | Toast |
| `DMD044` | A change the deck cannot take | "That change didn't go through. Your deck is as it was." | Toast |
| `DMD048` | The deck changed somewhere else at the same moment | "This deck changed on another device. Here is the latest. Try your change again." The deck is loaded again. | Toast |
| `DMD049` | Favoriting your own deck | The app does not offer it. If it happens: "You can't favorite your own deck." | Toast |
| `DMD050` | Pasted text over 20,000 characters | "That list is too long. Paste 20,000 characters or fewer." | On the box |

## Counsel

| Code | What happened | What the player reads | Where |
| --- | --- | --- | --- |
| `DMD025`, `DMD026`, `DMD027`, `DMD028`, `DMD040` | The assistant could not finish | "The dracolich couldn't finish its counsel. Your deck is unchanged. Ask again." | In the Counsel panel |
| `DMD037` | The model declined | "The dracolich declined to answer that. Your deck is unchanged." | In the Counsel panel |
| `DMD038`, `DMD039` | The model is rate limited or overloaded | "The dracolich is busy. Ask again in a minute." | In the Counsel panel |
| `DMD041` | The assistant's service did not answer | "Counsel isn't answering. Your deck is unchanged. Try again in a moment." | In the Counsel panel |
| `DMD042` | Counsel asked for on a deck with no cards | "Add some cards first. The dracolich reads the deck you have." | In the Counsel panel |

## Codes that take the general line

`DMD001` to `DMD011`, `DMD023`, `DMD024`, `DMD043` and `DMD045` to `DMD047` report a fault in the app or the service, or are left from the toolkit the shared library grew out of. A player can do nothing about them but try again, so they read "Something went wrong on our side. Try again in a moment." `DMD022` is not in use.

## Keeping this current

A service that takes a new code adds its row here in the same piece of work. Each service's own list of codes says which numbers are its.
