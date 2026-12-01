# Microcopy (first draft)

Owner: Marcus Adeyemi (UX). Voice: clear, calm, a little warm; plain words; no hype, no pressure.

Rules for all strings:
- **Play money only** (assumption pending user confirmation). Never use "$", "cash", "deposit", "buy", "real money wagering", or "cash out". Amounts are in **chips**.
- No urgency, no "you're due", no loss-chasing, no guilt on exit.
- Every message answers: what happened, what now.
- Placeholders in `{braces}` are filled by a number/text formatter. No concatenated sentences (localization-ready). Numbers use thousands separators ("1,000").
- Messages shown visually are also announced where marked in "A11y" (live-region IDs are defined in `/home/user/blackjack1029/docs/ux/accessibility.md` section 6, which holds the exact announcement strings for the live region; the visible strings below are the source of truth for on-screen text).
- Privacy and trust statements must be literally true. In particular never write "Nothing is sent anywhere": card requests go to deckofcardsapi.com (see `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3`).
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
| PM-06 | Rules overlay order (review 2026-12-01) | (no new text) | The "Play money" section (`RULES-PLAY-H`, `PM-03`) moves to the TOP of the Rules overlay, before "Goal". On a 320 px screen the current last position is several screens down. |
| BRAND-01 | Header brand / visible `<h1>` | Blackjack | Replaces `MISSING-BRAND`. May be visually hidden on very narrow screens but the `<h1>` stays in the DOM. |
| BANK-LABEL | Header, visible label before the amount | Bankroll | Replaces `MISSING-BANKROLL-LABEL`. Visual only (`aria-hidden`); the accessible name is `PM-05`. |
| BANK-UNIT | Header, visible unit after the amount | chips | Replaces `MISSING-CHIPS-UNIT`. Visual only (`aria-hidden`); the accessible name is `PM-05`. |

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
| COACH-03 | Coach step 3 (Totals) | Once cards are dealt, your total shows under them. Closest to 21 without going over wins. | Anchored to the (still empty) player area, so the wording must not describe cards that are not there yet. Revised 2026-12-01 (review finding m-05); old text: "Your total shows under your cards. ..." |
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
| BET-EMPTY | Empty bet spot, visible text | Place your bet | Replaces `MISSING-BET-PLACEHOLDER`. Not a button. The section name is still `BET-LABEL` ("Bet: 0 chips"). Hidden when the bankroll is empty (see EMPTY-01). |
| BET-CHIPS-GROUP | Chip tray group accessible name | Chips | Replaces the hard-coded `aria-label="Chips"`. |
| BET-RANGE | Persistent helper under the chips in the betting state (replaces the "Bets are limited to 500 chips." line) | Bets: {min} to {max} chips. | Plain statement, not an error; `{min}`/`{max}` come from config (10 / 500). Shown only while betting. |
| BET-MAX-SET | Chip tap would pass the maximum, bankroll allows the maximum | Bet set to the maximum of {max} chips. | Visible helper under the chips (non-error style) AND live region `SR-05`. See decision D2. |
| BET-AT-MAX | Chip tap while the bet is already at the maximum | Your bet is already at the maximum of {max} chips. | Visible helper AND live region `SR-05b`. |
| BET-TOTAL | Compact bet view while a round is in play | Total bet: {amount} chips | Sum of every hand's bet (after Double or Split it is larger than the bet that was placed). Section accessible name identical. See decision D1. |
| DIS-CHIP-MAX | RETIRED 2026-12-01 | (removed) | Chips are no longer disabled for the maximum; see `BET-MAX-SET` / `BET-AT-MAX`. Delete the `DIS_CHIP_MAX` function. |
| DEAL-LABEL | Deal button (betting state) | Deal {bet} | Accessible name same. |
| DEAL-AGAIN | Deal button (after result) | Deal again {bet} | Keeps previous bet; not increased. |

## 5. Actions and disabled reasons

| ID | Context | Text | Notes |
|---|---|---|---|
| ACT-GROUP | Action bar group accessible name | Actions | Replaces the hard-coded `aria-label="Actions"`. |
| KEY-ENTER | Visible key cap on Deal | Enter | Key names are literal and `aria-hidden`; shown only when shortcuts are on. |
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
| HAND-ACTIVE | Tag for active hand | Playing | Plus outline, not color alone. Replaces `MISSING-LIVE-PLAYING` (same text). |
| HAND-YOURS | Player section name when 2 or more hands | Your hands | Replaces `${t('HAND-YOU')}s` (a concatenation that breaks localization). |
| HAND-NAME-YOU | Player hand group accessible name | {heading}, total {total} | `{heading}` = `HAND-YOU` or `HAND-N`; `{total}` = "17" or "soft 17". |
| HAND-NAME-YOU-ACTIVE | Same, active hand | {heading}, total {total}, playing | Replaces the hard-coded ", active" (uses the same word as the visible tag). |
| HAND-NAME-DEALER | Dealer group accessible name, hole card face up | Dealer, total {total} | |
| HAND-NAME-DEALER-UP | Dealer group accessible name, hole card face down | Dealer, showing {total} | Replaces `MISSING-DEALER-SHOWING` ("showing" as a loose word). |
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
| BADGE-WIN | Per-hand result badge | Win | Replaces `MISSING-BADGE-WIN`. Always with a check icon (text plus icon, not color alone). |
| BADGE-LOSE | Per-hand result badge | Lose | Replaces `MISSING-BADGE-LOSE`. X icon. |
| BADGE-PUSH | Per-hand result badge | Push | Replaces `MISSING-BADGE-PUSH`. Equals icon. |
| BADGE-BLACKJACK | Per-hand result badge | Blackjack | Replaces `MISSING-BADGE-BLACKJACK`. Star icon. The bust badge stays `TAG-BUST` ("Bust {total}"). |
| RES-WIN | Player wins vs. dealer total | You win {amount}. | Neutral-positive. |
| RES-WIN-DBUST | Dealer busts | Dealer busts at {dealerTotal}. You win {amount}. | |
| RES-LOSE | Dealer has higher total | Dealer has {dealerTotal}. You lose {amount}. | No jab. |
| RES-BUST | Player busts | Bust at {total}. You lose {amount}. | |
| RES-PUSH | Tie | Push. Your bet of {amount} chips is returned. | Final 2026-12-01 (decision D3): states the amount, so a push is as informative as a win or loss. `{amount}` = the hand's bet. Old text: "Push. Your bet is returned." |
| RES-BJ | Player blackjack | Blackjack! Pays 3 to 2. You win {amount}. | Pays exactly 3:2 (bet 10 pays 15). |
| RES-BJ-PUSH | Both blackjack | Both have blackjack. Push. Your bet of {amount} chips is returned. | Final 2026-12-01. The SR string must keep "Both have blackjack." (currently dropped, see `SR-17` row in the mapping section). |
| RES-DLR-BJ | Dealer blackjack | Dealer has blackjack. You lose {amount}. | |
| RES-21-SPLIT | Note shown on a 21 reached after a split (only if the player might expect blackjack) | 21 after a split pays 1 to 1. | [assumption] Shown once inside the first-split tip; optional. |
| RES-HAND | Per-hand line when several hands | Hand {n}: {outcome} | `{outcome}` = "win {amount}", "lose {amount}", "push", or "bust". |
| RES-NET-WIN | Net line for several hands | Net: you win {amount} this round. | |
| RES-NET-LOSE | Net line | Net: you lose {amount} this round. | |
| RES-NET-EVEN | Net line | Net: even this round. | |
| RES-DELTA-UP | Bankroll delta text | +{amount} | With "+" and an up icon. |
| RES-DELTA-DOWN | Bankroll delta text | -{amount} | With "-" and a down icon. |
| RES-DELTA-EVEN | Bankroll delta text when the round nets 0 (push, or several hands that cancel out) | No change | Final 2026-12-01 (decision D3). Equals icon, neutral tone, same placement and lifetime as the up/down deltas. Not "+0" or "±0" (screen readers read those inconsistently). Not announced separately: `SR-17`/`SR-18` already say "Push..." / "Net: even". |

A11y: results are announced once per round as a single combined message (accessibility.md SR-17 to SR-19). Result text stays until the player acts. Results are shown as text plus icon, never color alone.

## 8. Shoe, errors, notices

| ID | Context | Text | Notes |
|---|---|---|---|
| SHOE-SHUFFLING | New shoe in progress | Shuffling a new shoe. | Status text; SR-25. |
| SHOE-READY | New shoe ready | New shoe ready. | SR-26. |
| ERR-01 | API fallback | Couldn't reach the card service. Playing with a local deck. | Calm info style, not red. Dismiss button "Dismiss" (`NOTICE-DISMISS`). SR-31. |
| ERR-02 | Reserved: slow service during fallback attempt | Still trying the card service... | Not used in first draft unless Frontend needs it. |
| ERR-03 | RETIRED for the first draft (decision D4, 2026-12-01) | (no on-screen or spoken text) | The shoe wrapper replaces an expired or exhausted deck with one new service shoe and retries the draw, silently (`src/shoe/fallbackShoe.ts` rule 3/6). The player's bet, bankroll, and rules are unaffected, so there is nothing to tell them. If the replacement also fails, the existing `ERR-01` fallback notice covers it. Delete `'ERR-03'` from `copy.ts` (it has no consumer). Optional, only if the user later wants full transparency: "New shoe from the card service." as a non-announced status line; not recommended. |
| ERR-04 | Offline | You're offline. Playing with a local deck. | SR-32. |
| ERR-05 | Storage unavailable | Couldn't save your progress in this browser. You can keep playing. | Shown once per session. SR-37. |
| ERR-06 | Service available again at the next shoe | Card service is back. New shoe from the service. | Shown once. SR-33. |
| ERR-07 | Unexpected failure (catch-all, rare) | Something went wrong. Your bet is safe. Press Deal to start a new round. | Only if the round cannot continue; bet returned to bankroll. |
| NOTICE-01 | Return visit | Welcome back. Your bankroll is {amount} chips. | SR-35. |
| NOTICE-02 | Interrupted round on return | Your last round was interrupted. Your bet was returned. | [recommendation]; SR-34. |
| NOTICE-DISMISS | Dismiss notice | Dismiss | Visible button text. |
| NOTICE-DISMISS-NAME | Dismiss button accessible name | Dismiss notice | Replaces `` `${t('NOTICE-DISMISS')} notice` `` (concatenation). |
| SHOE-LOCAL-HELP | Rules overlay, "The shoe" section, one extra sentence (see `RULES-LOCAL`) | (see RULES-LOCAL) | Explains the "Local deck" chip, which today has no explanation anywhere. |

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
| RULES-LOCAL | Body, directly after `RULES-SHOE` | If you see "Local deck", the cards are being shuffled on your device because the online card service couldn't be reached. The rules and payouts are the same. | New 2026-12-01. Also true for the `?shoe=local` mode. |
| RULES-STORAGE | Body | Your bankroll and settings are saved on this device only. Cards come from an online card service unless "Local deck" is showing. See Settings for details. | Rewritten 2026-12-01 (privacy fix, see `SET-STORAGE`). Old text: "...saved in this browser only." |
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
| SET-STORAGE | Footer note, paragraph 1 (privacy fix 2026-12-01) | Your bankroll, bet, and settings are saved on this device only. | Replaces "Your bankroll and settings are saved in this browser only. Nothing is sent anywhere." The old last sentence was false: card requests go to deckofcardsapi.com. Wording "on this device" is accurate for browser storage and plainer than "in this browser". |
| SET-STORAGE-2 | Footer note, paragraph 2 | To deal cards, the game asks an online card service (deckofcardsapi.com) to shuffle and draw. Those requests don't include your bankroll, bet, or settings. Like any website, the service can see your device's network address. | New. Truthful nuance kept on purpose: any web request exposes the IP address and standard browser details to the server, so "nothing about you" would again be inaccurate. [assumption] No cookies or custom headers are sent to that service; Theo/Elias to confirm from `src/shoe/http.ts`. |
| SET-STORAGE-3 | Footer note, paragraph 3 | While "Local deck" shows, cards are shuffled on this device and no card requests are made. The game may try the card service again when a new shoe starts. | New. The second sentence is required for accuracy: after a fallback the shoe tries the service once at each new shoe (flows F4). With `?shoe=local` no request is ever made. |
| SET-RESET-CONFIRM-ROUND | Reset confirm text when a round is in play | Reset your bankroll to {amount} chips? This also ends the current round, and your {current} chips will be replaced. | New 2026-12-01 (review finding m-09). Same buttons as `SET-RESET-CONFIRM`. Use only when `round` exists and is not settled. |
| SET-TOGGLE-ANNOUNCE | Live region on toggle | {setting} on. / {setting} off. | SR-40. |
| SET-CLOSE | Close | Close | |

## 13. Live-region strings
Canonical text, timing, and queue rules: `/home/user/blackjack1029/docs/ux/accessibility.md` section 6 (IDs SR-01 to SR-42). Frontend must use those strings, with the same placeholders, so that screen-reader text and visible text do not drift. If visible text changes, update the SR string in the same change.

New or changed SR strings from the 2026-12-01 review (also added to accessibility.md section 6):

| ID | Fires when | Exact text |
|---|---|---|
| SR-05 (new) | Chip tap raised the bet to the maximum (`BET-MAX-SET`) | "Bet set to the maximum of {max} chips." |
| SR-05b (new) | Chip tap while already at the maximum (`BET-AT-MAX`) | "Your bet is already at the maximum of {max} chips." |
| SR-17 (changed, push) | Single-hand push | "Push. Your bet of {amount} chips is returned. Bankroll {bankroll} chips." |
| SR-17e (new) | Single-hand push when both have blackjack | "Both have blackjack. Push. Your bet of {amount} chips is returned. Bankroll {bankroll} chips." |
| SR-18 (unchanged) | Several hands, net 0 | "... Net: even. Bankroll {bankroll} chips." (visible: `RES-NET-EVEN` plus the `RES-DELTA-EVEN` chip) |

No new SR string is needed for `RES-DELTA-EVEN`, `BET-TOTAL`, `BET-RANGE`, or `SET-STORAGE*`: they are static text read in browse mode.

## 15. Replacement mapping for `src/state/copy.ts` (apply mechanically; added 2026-12-01)

Every `MISSING-*` key and every hard-coded string found in `src/components/` and `src/state/`. Decisions D1 to D4 are in `/home/user/blackjack1029/docs/ux/review.md`.

| Old (code today) | New ID | Final text / action |
|---|---|---|
| `'MISSING-BRAND'` ("Blackjack") | `BRAND-01` | "Blackjack" (text unchanged; rename the key) |
| `'MISSING-BANKROLL-LABEL'` | `BANK-LABEL` | "Bankroll" |
| `'MISSING-CHIPS-UNIT'` | `BANK-UNIT` | "chips" |
| `'MISSING-BET-PLACEHOLDER'` | `BET-EMPTY` | "Place your bet" |
| `'MISSING-BADGE-WIN'` | `BADGE-WIN` | "Win" |
| `'MISSING-BADGE-LOSE'` | `BADGE-LOSE` | "Lose" |
| `'MISSING-BADGE-PUSH'` | `BADGE-PUSH` | "Push" |
| `'MISSING-BADGE-BLACKJACK'` | `BADGE-BLACKJACK` | "Blackjack" |
| `'MISSING-LIVE-PLAYING'` | `HAND-ACTIVE` | Delete the key (no consumer; `HAND-ACTIVE` = "Playing" exists) |
| `'MISSING-DEALER-SHOWING'` | `HAND-NAME-DEALER-UP` | Delete the key (no consumer). Use the template "Dealer, showing {total}" in `DealerArea.tsx` instead of `` `${t('HAND-DEALER')}, showing ${...}` `` |
| `'MISSING-SHOE-LABEL'` | none | Delete the key (no consumer; the shoe graphic is decorative and stays `aria-hidden`) |
| `'MISSING-CLEAR-RESULT'` | none | Delete the key (no consumer; the result is announced by the live region, no landmark needed) |
| `'MISSING-TOUR-TITLE'` | `COACH-NAME` | Delete the key (no consumer; `COACH_NAME(n,total)` already exists) |
| `DIS_CHIP_MAX(max)` "Bets are limited to {max} chips." | `BET-MAX-SET`, `BET-AT-MAX`, `BET-RANGE` | Delete the function. See D2 for the new chip behavior. `chipReason()` must no longer return a max reason; chips stay enabled for the max. |
| `aria-label="Chips"` (BetArea) | `BET-CHIPS-GROUP` | "Chips" |
| `aria-label="Actions"` (ActionBar, twice) | `ACT-GROUP` | "Actions" |
| `` `${t('HAND-YOU')}s` `` (PlayerArea) | `HAND-YOURS` | "Your hands" |
| `` `${heading}, total ${...}${active ? ', active' : ''}` `` (PlayerArea) | `HAND-NAME-YOU` / `HAND-NAME-YOU-ACTIVE` | "{heading}, total {total}" / "{heading}, total {total}, playing" |
| `` `${t('NOTICE-DISMISS')} notice` `` (StatusArea) | `NOTICE-DISMISS-NAME` | "Dismiss notice" |
| `Enter` key cap (ActionBar) | `KEY-ENTER` | "Enter" |
| `BET_LABEL(view.bet)` in the compact view (BetArea, in-play branch) | `BET-TOTAL` | "Total bet: {amount} chips", where `{amount}` = sum of `round.hands[].bet` (D1) |
| `'RES-PUSH'`, `'RES-BJ-PUSH'` (text), and the push SR text in `narration.ts` | `RES-PUSH`, `RES-BJ-PUSH`, `SR-17`, `SR-17e` | New texts above; both need `{amount}` = hand bet. The both-blackjack SR must start with "Both have blackjack." |
| `delta: res.net !== 0 ? res.net : null` (finalize) and the Header delta | `RES-DELTA-EVEN` | When the round settled with net 0, show "No change" (equals icon, neutral) |
| `'COACH-03'` | `COACH-03` | New text above |
| `'RULES-STORAGE'` | `RULES-STORAGE` | New text above; add `RULES-LOCAL` after `RULES-SHOE`; move the "Play money" section first (`PM-06`) |
| `'SET-STORAGE'` | `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3` | Three paragraphs, see section 12 |
| `SET_RESET_CONFIRM` | `SET-RESET-CONFIRM` / `SET-RESET-CONFIRM-ROUND` | Use the "-ROUND" variant when a round is in play |
| `'ERR-03'` | none | Delete (D4) |
| `<p className="helper">{PM05(view.bankroll)}</p>` (Settings, last line) | none | Delete: duplicates the header and reads as clutter (review m-12) |

Where the old claim "Nothing is sent anywhere" must change in code (privacy fix):
1. `src/state/copy.ts` line 112, `'SET-STORAGE'`.
2. `src/state/copy.ts` line 96, `'RULES-STORAGE'` (not false, but now needs the card-service sentence).
3. `src/components/Overlays.tsx` line 183 (`<p className="helper">{t('SET-STORAGE')}</p>`): render three paragraphs.
4. `src/App.test.tsx` line 259 asserts the exact old string; Hattie/Theo update the test to the new strings.
5. `README.md` line 27 says "Nothing is sent anywhere except the Deck of Cards API calls"; that sentence is accurate and may stay, but note it also lists "the shoe" among saved data, which the UI copy should not contradict.

## 14. Words to avoid [assumption: consistent with voice]
"Jackpot", "lucky", "hot streak", "you're due", "almost!", "last chance", "hurry", "don't miss", "bet more", "win it back", "free chips" (reset is not a gift), "cash", "money" without "play", "deposit", "buy". Use "chips", "bankroll", "play money".
