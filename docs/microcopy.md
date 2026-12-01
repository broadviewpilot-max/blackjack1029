# Microcopy (first draft)

Owner: Marcus Adeyemi (UX). Voice: clear, calm, a little warm; plain words; no hype, no pressure.

Rules for all strings:
- **Play money only** (assumption pending user confirmation). Never use "$", "cash", "deposit", "buy", "real money wagering", or "cash out". Amounts are in **chips**.
- No urgency, no "you're due", no loss-chasing, no guilt on exit.
- Every message answers: what happened, what now.
- Placeholders in `{braces}` are filled by a number/text formatter. No concatenated sentences (localization-ready). Numbers use thousands separators ("1,000").
- Messages shown visually are also announced where marked in "A11y" (live-region IDs are defined in `/home/user/blackjack1029/docs/ux/accessibility.md` section 6, which holds the exact announcement strings for the live region; the visible strings below are the source of truth for on-screen text).
- Labels: **[assumption]**, **[recommendation]**.

Columns: ID | Context | Text | Notes (including accessibility behavior).

## 1. Play money and brand

| ID | Context | Text | Notes |
|---|---|---|---|
| PM-01 | Header badge, always visible | Play money only | Text, not an icon alone. Exact words may be tuned; meaning must not change. |
| PM-02 | Welcome dialog, below title | Play money only. No real money is bet, won, or lost. | [assumption] pending user confirmation. |
| PM-03 | Rules overlay, section "Play money" | Chips in this game are play money. They have no cash value and can't be bought, sold, or withdrawn. | Also states there is no purchase. |
| PM-04 | Page title | Blackjack: play-money table | Document title and `<h1>` may differ visually. |
| PM-05 | Bankroll label | Bankroll: {amount} chips | Header. Accessible name identical. |

## 2. Welcome and onboarding

| ID | Context | Text | Notes |
|---|---|---|---|
| WEL-01 | Welcome dialog title | Welcome to the table | Dialog accessible name. |
| WEL-02 | Welcome body line 1 | Beat the dealer by getting closer to 21 without going over. | |
| WEL-03 | Welcome body line 2 | You start with {amount} chips. Rules are one tap away. | `{amount}` = 1,000. |
| WEL-04 | Primary button | Start playing | Esc does the same. |
| WEL-05 | Secondary button | Show me around | Starts the 3-step tour. |
| COACH-01 | Coach step 1 (Bet) | Pick chips to set your bet, then press Deal. | Anchored to chip tray. |
| COACH-02 | Coach step 2 (Actions) | On your turn you can Hit, Stand, Double, or Split. Options you can't use say why. | Anchored to action bar. |
| COACH-03 | Coach step 3 (Totals) | Your total shows under your cards. Closest to 21 without going over wins. | Anchored to hand total. |
| COACH-STEP | Step counter | {n} of {total} | Text, also in the dialog name. |
| COACH-NEXT | Next button | Next | |
| COACH-DONE | Last step button | Done | |
| COACH-SKIP | Skip button | Skip tour | Visible on every step. |
| COACH-NAME | Dialog accessible name | Tour, step {n} of {total} | |
| HELP-TIP-DOUBLE | First time Double is enabled, one-time inline text under the action bar | Double: add a bet equal to your current bet, take one more card, and your turn ends. | Dismissible with "Got it" (`HELP-GOTIT`). Shown once. |
| HELP-TIP-SPLIT | First time Split is enabled | Split: your matching cards become two hands, each with its own bet. | Same pattern. |
| HELP-GOTIT | Dismiss one-time tip | Got it | |

## 3. Header and navigation

| ID | Context | Text | Notes |
|---|---|---|---|
| NAV-HELP | Help button accessible name | Rules and help | Icon button "?" with visible text on wide screens. Same position in every state. |
| NAV-SETTINGS | Settings button accessible name | Settings | |
| NAV-SKIP | Skip link | Skip to table | Visible on focus. |
| NAV-CLOSE | Dialog close button | Close | |

## 4. Betting

| ID | Context | Text | Notes |
|---|---|---|---|
| BET-LABEL | Bet total label | Bet: {amount} chips | Visible text near chips. |
| BET-CHIP | Chip accessible name | Add {value} chips | Chip graphic shows the numeral. |
| BET-REMOVE | Bet spot accessible name (when a chip can be removed) | Remove last chip | Visible text "Undo chip" optional. |
| BET-CLEAR | Clear button | Clear bet | |
| BET-REBET | Rebet (R key hint text) | Repeat last bet | Only in Rules key list; no button needed. |
| DEAL-LABEL | Deal button (betting state) | Deal {bet} | Accessible name same. |
| DEAL-AGAIN | Deal button (after result) | Deal again {bet} | Keeps previous bet; not increased. |

## 5. Actions and disabled reasons

| ID | Context | Text | Notes |
|---|---|---|---|
| ACT-HIT | Hit button | Hit | |
| ACT-STAND | Stand button | Stand | |
| ACT-DOUBLE | Double button visible text | Double (+{amount}) | Accessible name: "Double, adds {amount} chips". |
| ACT-SPLIT | Split button visible text | Split (+{amount}) | Accessible name: "Split, adds {amount} chips". |
| ACT-DOUBLE-CONFIRM | Confirm step (optional setting) | Confirm double (+{amount}) | Paired with `ACT-CANCEL`. |
| ACT-SPLIT-CONFIRM | Confirm step (optional setting) | Confirm split (+{amount}) | |
| ACT-CANCEL | Cancel | Cancel | Esc also cancels. |
| ACT-HOLD | While holding to confirm | Keep holding to {action}. Release to cancel. | `{action}` = "double" or "split". |
| DIS-HIT-ACES | Hit disabled on split aces | Split aces get one card each. | |
| DIS-DOUBLE-CARDS | Double disabled | Double is only available on your first two cards. | Matches the example in microcopy skill. |
| DIS-DOUBLE-ACES | Double disabled on split aces | Split aces get one card each, so you can't double. | |
| DIS-DOUBLE-FUNDS | Not enough chips | You need {amount} more chips to double. | |
| DIS-SPLIT-PAIR | Split disabled | Split needs two cards of the same value. | |
| DIS-SPLIT-MAX | Split disabled | You can have up to 4 hands. | |
| DIS-SPLIT-FUNDS | Not enough chips | You need {amount} more chips to split. | |
| DIS-DEAL-BET | Deal disabled | Place a bet of at least 10 chips to deal. | |
| DIS-DEAL-SHUFFLE | Deal disabled during shuffle | Shuffling a new shoe. Deal will be ready in a moment. | |
| DIS-CHIP-FUNDS | Chip disabled | You don't have enough chips for a {value} chip. | |
| DIS-BUSY | Actions disabled during animation | Dealing... | Not announced separately if SR-28 already fired. |
| STATUS-DEALER | During dealer turn | Dealer is playing. | |
| STATUS-DEALING | Slow request | Dealing... | MI-16. |
| STATUS-DEALING-LONG | Slow request > 3 s | Still dealing... | |

## 6. Hands and tags

| ID | Context | Text | Notes |
|---|---|---|---|
| HAND-DEALER | Dealer area heading | Dealer | |
| HAND-YOU | Player hand heading (one hand) | Your hand | |
| HAND-N | Player hand heading (split) | Hand {n} of {total} | Active hand adds visible tag "Playing". |
| HAND-ACTIVE | Tag for active hand | Playing | Plus outline, not color alone. |
| HAND-TOTAL | Total text | {total} | Soft total: "Soft {total}". Dealer with hidden card: "Showing {total}". |
| HAND-SOFT | Soft total | Soft {total} | |
| HAND-FACEDOWN | Hole card accessible name | Face-down card | |
| TAG-STAND | Tag after Stand | Stand {total} | |
| TAG-DOUBLED | Tag after Double | Doubled | |
| TAG-21 | Tag at 21 | 21 | |
| TAG-BUST | Tag on bust | Bust {total} | |
| CARD-NAME | Card accessible name | {rank} of {suit} | e.g. "Queen of hearts". |
| SHOE-LOCAL | Chip shown while on local deck | Local deck | Text plus icon. |

## 7. Results

Amounts are in chips; "chips" omitted in the short result line to keep it short (the bankroll label states the unit).

| ID | Context | Text | Notes |
|---|---|---|---|
| RES-WIN | Player wins vs. dealer total | You win {amount}. | Neutral-positive. |
| RES-WIN-DBUST | Dealer busts | Dealer busts at {dealerTotal}. You win {amount}. | |
| RES-LOSE | Dealer has higher total | Dealer has {dealerTotal}. You lose {amount}. | No jab. |
| RES-BUST | Player busts | Bust at {total}. You lose {amount}. | |
| RES-PUSH | Tie | Push. Your bet is returned. | |
| RES-BJ | Player blackjack | Blackjack! Pays 3 to 2. You win {amount}. | Pays exactly 3:2 (bet 10 pays 15). |
| RES-BJ-PUSH | Both blackjack | Both have blackjack. Push. Your bet is returned. | |
| RES-DLR-BJ | Dealer blackjack | Dealer has blackjack. You lose {amount}. | |
| RES-21-SPLIT | Note shown on a 21 reached after a split (only if the player might expect blackjack) | 21 after a split pays 1 to 1. | [assumption] Shown once inside the first-split tip; optional. |
| RES-HAND | Per-hand line when several hands | Hand {n}: {outcome} | `{outcome}` = "win {amount}", "lose {amount}", "push", or "bust". |
| RES-NET-WIN | Net line for several hands | Net: you win {amount} this round. | |
| RES-NET-LOSE | Net line | Net: you lose {amount} this round. | |
| RES-NET-EVEN | Net line | Net: even this round. | |
| RES-DELTA-UP | Bankroll delta text | +{amount} | With "+" and an up icon. |
| RES-DELTA-DOWN | Bankroll delta text | -{amount} | With "-" and a down icon. |

A11y: results are announced once per round as a single combined message (accessibility.md SR-17 to SR-19). Result text stays until the player acts. Results are shown as text plus icon, never color alone.

## 8. Shoe, errors, notices

| ID | Context | Text | Notes |
|---|---|---|---|
| SHOE-SHUFFLING | New shoe in progress | Shuffling a new shoe. | Status text; SR-25. |
| SHOE-READY | New shoe ready | New shoe ready. | SR-26. |
| ERR-01 | API fallback | Couldn't reach the card service. Playing with a local deck. | Calm info style, not red. Dismiss button "Dismiss" (`NOTICE-DISMISS`). SR-31. |
| ERR-02 | Reserved: slow service during fallback attempt | Still trying the card service... | Not used in first draft unless Frontend needs it. |
| ERR-03 | Expired or invalid deck id | That deck expired. Starting a fresh shoe. | SR via `SR-25` pattern. |
| ERR-04 | Offline | You're offline. Playing with a local deck. | SR-32. |
| ERR-05 | Storage unavailable | Couldn't save your progress in this browser. You can keep playing. | Shown once per session. SR-37. |
| ERR-06 | Service available again at the next shoe | Card service is back. New shoe from the service. | Shown once. SR-33. |
| ERR-07 | Unexpected failure (catch-all, rare) | Something went wrong. Your bet is safe. Press Deal to start a new round. | Only if the round cannot continue; bet returned to bankroll. |
| NOTICE-01 | Return visit | Welcome back. Your bankroll is {amount} chips. | SR-35. |
| NOTICE-02 | Interrupted round on return | Your last round was interrupted. Your bet was returned. | [recommendation]; SR-34. |
| NOTICE-DISMISS | Dismiss notice | Dismiss | Accessible name "Dismiss notice". |

## 9. Empty bankroll

| ID | Context | Text | Notes |
|---|---|---|---|
| EMPTY-01 | Bankroll is 0 | You're out of chips. Reset your play-money bankroll to keep playing. | Supportive; no sale. SR-36. |
| EMPTY-02 | Button | Reset bankroll | Sets 1,000 chips. |
| EMPTY-03 | Bankroll below the smallest bet but above 0 (e.g. after a 3:2 payout) | You have {amount} chips left, which is less than the smallest bet of 10. Reset your play-money bankroll to keep playing. | [recommendation] see open question Q2. |
| EMPTY-DONE | After reset | Bankroll reset to {amount} chips. | SR-27. |

## 10. Rules and help overlay

Headings are H2 inside a dialog titled `HELP-TITLE`. All numbers should come from the game config, not hard-coded text (Game Logic confirms).

| ID | Context | Text | Notes |
|---|---|---|---|
| HELP-TITLE | Dialog title | Rules and help | |
| RULES-GOAL-H | Heading | Goal | |
| RULES-GOAL | Body | Get a hand total closer to 21 than the dealer's, without going over 21. Going over is a bust and loses. | |
| RULES-VALUES-H | Heading | Card values | |
| RULES-VALUES | Body | Cards 2 to 10 count their number. Jack, queen, and king count 10. An ace counts 1 or 11, whichever is better for the hand. A hand with an ace counted as 11 is "soft". | |
| RULES-OPTIONS-H | Heading | Your options | |
| RULES-HIT | Body | Hit: take another card. | |
| RULES-STAND | Body | Stand: keep your hand and end your turn. | |
| RULES-DOUBLE | Body | Double: on the first two cards of any hand, double your bet, take exactly one more card, and your turn ends. You can also double after a split. | Matches default: double on any first two cards; DAS. |
| RULES-SPLIT | Body | Split: if your first two cards have the same value, split them into two hands. The second hand gets a bet equal to the first. You can split up to 3 times, for 4 hands in total. | [assumption] "same value" means any two 10-value cards may be split; Q1. |
| RULES-ACES | Body | Split aces get one card each, and you can't hit or double them. A 21 after a split counts as 21, not blackjack. | Second sentence is [assumption]. |
| RULES-NONE | Body | Insurance and surrender are not offered. | |
| RULES-DEALER-H | Heading | The dealer | |
| RULES-DEALER | Body | The dealer draws until reaching 17 or more and stands on all 17s, including soft 17. If the dealer has blackjack, the round ends right away. | Peek behavior is [assumption], Q1. |
| RULES-PAY-H | Heading | Payouts | |
| RULES-PAY | Body | A win pays 1 to 1. Blackjack (an ace and a 10-value card as your first two cards) pays 3 to 2. A tie is a push: your bet is returned. | |
| RULES-BETS-H | Heading | Bets and chips | |
| RULES-BETS | Body | Bets are multiples of 10. Chips are worth 10, 50, 100, and 500. You start with {amount} chips. | |
| RULES-SHOE-H | Heading | The shoe | |
| RULES-SHOE | Body | The game uses 6 decks. When 25% or less of the cards remain, a new shuffled shoe is used for the next round. | |
| RULES-KEYS-H | Heading | Keyboard shortcuts | |
| RULES-KEYS | Body (list) | 1, 2, 3, 4: add a 10, 50, 100, or 500 chip. Backspace: remove last chip. C: clear bet. R: repeat last bet. Enter: deal. H: hit. S: stand. D: double. P: split. ?: this help. Comma: settings. Esc: close. You can turn shortcuts off in Settings. | |
| RULES-STORAGE | Body | Your bankroll and settings are saved in this browser only. | Matches `SET-STORAGE`. |
| RULES-TOUR | Button | Replay tour | |

## 11. Strategy hints

Shown only when the setting is on. Never claims certainty. Phrase: "Suggested", not "correct"; scoped to these rules.

| ID | Context | Text | Notes |
|---|---|---|---|
| HINT-LINE | Hint line near actions | Suggested: {action}. | `{action}` = Hit, Stand, Double, or Split. SR-42. |
| HINT-WHY | Optional expansion | Basic strategy for these rules: {action} with {playerTotal} against a dealer {dealerUp}. | Text from Game Logic's strategy table; not invented by UX. |
| HINT-DISCLAIMER | Under the setting and first appearance | Hints use basic strategy for the rules in this game. They are a suggestion and don't guarantee a win. | |
| HINT-FALLBACK | If the preferred action is not available | Suggested: {action}, or {alternative} if {action} isn't available. | e.g. "Double, or Hit if you can't double." |
| HINT-OFF | Hint area when off | (nothing shown; no placeholder) | |

## 12. Settings

| ID | Context | Text | Notes |
|---|---|---|---|
| SET-TITLE | Dialog title | Settings | |
| SET-REDUCE | Switch label | Reduce effects | Default on if the device asks for reduced motion. |
| SET-REDUCE-HELP | Helper | Turns off blur, glow, and most motion. | |
| SET-REDUCE-OS | Helper shown when the OS asks for reduced motion and the switch is off | Your device also asks for less motion, so motion stays reduced. | |
| SET-FAST | Switch label | Fast mode | Default off. |
| SET-FAST-HELP | Helper | Shorter animations. Cards still show in order. | |
| SET-HINTS | Switch label | Show strategy hints | Default off. |
| SET-HINTS-HELP | Helper | Suggests a move using basic strategy. A suggestion, not a guarantee. | |
| SET-KEYS | Switch label | Keyboard shortcuts | Default on. |
| SET-KEYS-HELP | Helper | Single-key shortcuts such as H, S, D, and P. Tab and Enter always work. | WCAG 2.1.4. |
| SET-ON | Switch state text | On | Visible text next to the switch. |
| SET-OFF | Switch state text | Off | |
| SET-RESET | Button | Reset bankroll | |
| SET-RESET-HELP | Helper | Sets your play-money bankroll back to {amount} chips. | |
| SET-RESET-CONFIRM | Confirm dialog text | Reset your bankroll to {amount} chips? Your current {current} chips will be replaced. | Buttons: "Reset" / "Keep my chips" (`SET-RESET-YES`, `SET-RESET-NO`). |
| SET-RESET-YES | Confirm button | Reset | |
| SET-RESET-NO | Cancel button | Keep my chips | |
| SET-TOUR | Button | Replay tour | |
| SET-STORAGE | Footer note | Your bankroll and settings are saved in this browser only. Nothing is sent anywhere. | [assumption] "Nothing is sent" is true only if no analytics are added; the card service is contacted for cards only. Frontend must confirm before release. |
| SET-TOGGLE-ANNOUNCE | Live region on toggle | {setting} on. / {setting} off. | SR-40. |
| SET-CLOSE | Close | Close | |

## 13. Live-region strings
Canonical text, timing, and queue rules: `/home/user/blackjack1029/docs/ux/accessibility.md` section 6 (IDs SR-01 to SR-42). Frontend must use those strings, with the same placeholders, so that screen-reader text and visible text do not drift. If visible text changes, update the SR string in the same change.

## 14. Words to avoid [assumption: consistent with voice]
"Jackpot", "lucky", "hot streak", "you're due", "almost!", "last chance", "hurry", "don't miss", "bet more", "win it back", "free chips" (reset is not a gift), "cash", "money" without "play", "deposit", "buy". Use "chips", "bankroll", "play money".
