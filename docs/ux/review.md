# UX review of the first-draft build (2026-12-01)

Author: Marcus Adeyemi (UX). Method: Nielsen heuristic evaluation (skill `usability-testing-and-metrics`) from Theo's static screenshots and a read of the code. **No users, no screen reader, no keyboard session, no motion.** Every finding below is labeled **observed** (seen in a named screenshot or in the code) or **hypothesis** (inferred). Nothing here is research with players.

Screenshots are in `/tmp/claude-0/-home-user-blackjack1029/0566edda-f7cf-574e-9645-ec4ca752c11c/scratchpad/shots/` (cited by file name).

Severity scale: **Blocker** = breaks a hard rule or makes the core task fail; fix before the first-draft push. **Major** = real confusion, obscured information, or an accessibility risk; fix before release. **Minor** = polish, consistency, or a small trust gap.

Owners: Theo (frontend), Luna (UI), Vinnie (game logic), Sofia (shoe/API), Hattie (QA, verification). Copy fixes reference IDs in `/home/user/blackjack1029/docs/microcopy.md` (section 15 holds the old-to-new mapping).

## 0. What works (keep it)

- **Play money is unmissable (observed):** the "Play money only" badge is in the header in every screenshot at 1280, 360 and 320 px, and the Welcome dialog repeats it in amber before any chip can be added (`d1280-1-welcome.png`, `m360-1-welcome.png`).
- **Disabled actions explain themselves in text (observed):** "Double is only available on your first two cards. Split needs two cards of the same value." (`m360-4-hit.png`); "You can have up to 4 hands." (`1280-4hands.png`).
- **Results are text plus icon, neutral in tone (observed):** "Bust at 27. You lose 10." with a "Bust 27" badge; "You win 10." with a check badge; delta chip with an arrow (`d1280-5-result.png`, `m360-5-result.png`).
- **Active hand is outlined, tagged "Playing", and labeled "Hand 2 of 4" (observed, `1280-4hands.png`):** not color alone.
- **Settings are short and immediate, no Save button (observed, `1280-settings.png`).**
- **No dark patterns seen:** no timers, streaks, confetti, or bet suggestions; the bet carries over unchanged and "Deal again 10" never raises it.

## 1. Findings

### Blocker

| ID | Heuristic | Where | Finding | Fix (exact) | Owner |
|---|---|---|---|---|---|
| B-1 | Help/trust; honesty (hard rule) | Settings footer (`1280-settings.png`: "Your bankroll and settings are saved in this browser only. Nothing is sent anywhere."), `copy.ts` `SET-STORAGE` | **Observed.** The claim is false: every shuffle and draw is a request to deckofcardsapi.com. A player (or an evaluator) who reads it and opens the network tab sees the contradiction. | Replace with three paragraphs: `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3` (text in microcopy section 12). Rewrite `RULES-STORAGE`. Update the one test that asserts the old string. Code locations are listed at the end of microcopy section 15. | Theo (code), Hattie (test) |

### Major

| ID | Heuristic | Where | Finding | Fix (exact) | Owner |
|---|---|---|---|---|---|
| M-1 | Visibility of system status; consistency | `BetArea.tsx` compact branch; `1280-4hands.png`, `320-4hands.png` | **Observed.** With 4 hands of 10 on the table (bankroll 960 in the header) the compact view says "Bet: 10 chips". It shows the bet that was placed, not what is at risk. After a Double or Split it is wrong in every case. | Use `BET-TOTAL` "Total bet: {amount} chips" with `{amount}` = sum of `round.hands[].bet`, for both the visible text and the section's `aria-label`. | Theo |
| M-2 | Visibility; error prevention | Docked action bar and sticky header on mobile; `m360-3-dealt.png`, `320-4hands.png` | **Observed.** (a) At 360 px on the first Double offer, the one-time tip ("Double: add a bet ...") makes the docked bar about 230 px tall and it covers the active hand's bet and "Playing" pills. (b) At 320 px with 4 hands the bar covers the bet row of Hand 3, and the sticky header covers the "Hand 1 of 4" / "Hand 2 of 4" labels. The player cannot see the whole hand they are deciding on. WCAG 2.2 2.4.11 (Focus Not Obscured) is about the focused control; the risk here is the same family: required information hidden behind fixed UI. | (1) Move the one-time tip out of the docked bar into the table flow, directly under the player panel, so the bar keeps a constant height (two button rows plus one reason line). (2) Set a CSS variable with the measured bar height (ResizeObserver) and use it as `padding-bottom` on `.table`; set `scroll-margin-top` on `.hand` to header height + 8 px and `scroll-margin-bottom` to bar height + 8 px so `scrollIntoView({block:'nearest'})` leaves the active hand fully visible. (3) At 320 px let the sticky header scroll away (non-sticky below 400 px) or collapse to one row. | Luna (CSS, tip placement), Theo (measured variable) |
| M-3 | Consistency; visibility | Header, 375 px width, after a win (`blocked-api-after.png`) | **Observed.** The "+10" delta chip is overlapped and clipped by the "Local deck" chip. | Give the header at <= 400 px a layout with the bankroll row and a second row for status chips (Local deck, delta) that wrap instead of overlap; the delta chip sits right of the bankroll amount, never under another chip. | Luna |
| M-4 | Recognition; minimalist design | First screen on mobile, `360-coach1.png`, `360x640-betting2.png` | **Observed (360 x 740).** Two large empty panels (dealer, player) take about 60 percent of the first screen. The chip tray starts below the fold and is partly covered by the docked Deal bar, so the first real action (choose a bet) is off-screen. | Before the first deal, collapse the empty dealer and player panels to a single short placeholder (about 96 px each at <= 400 px wide); keep the chip tray and Deal visible together at 360 x 640 without scrolling. Acceptance (Hattie): at 360 x 640 the chips, "Bet: N chips" and Deal are fully visible with no scroll. | Luna, Theo |
| M-5 | Error prevention; user control | Chip tray, bet pre-set to 10; `d1280-2-betting.png` | **Observed.** The default bet 10 plus the 500 chip exceeds `maxBet` 500, so the 500 chip starts dimmed with the line "Bets are limited to 500 chips." The line does not say why the chip is dead or what to do; the only way out is "Clear bet" first. A dimmed chip on the very first screen reads as broken. | Decision D2 below: a chip is never disabled for the max; a tap sets the bet to the max, with `BET-MAX-SET` + `SR-05`; add `BET-RANGE`. | Theo (logic, copy), Luna (no dimmed 500 chip) |

### Minor

| ID | Heuristic | Where | Finding | Fix (exact) | Owner |
|---|---|---|---|---|---|
| m-01 | Consistency of feedback | Push result; `finalize()` sets `delta: null` when net is 0 | **Observed in code.** Wins and losses get a delta chip; a push gets nothing, so the header looks like nothing happened. | Decision D3: `RES-DELTA-EVEN` "No change" with an equals icon, plus the amount in `RES-PUSH`. | Theo, Luna (icon) |
| m-02 | Consistency | Empty-bankroll state, `BetArea.tsx` (not in any screenshot) | **Hypothesis from code.** When the bankroll is below 10, the bet spot still renders "Place your bet" and "Bet: 0 chips" next to "You're out of chips. Reset your play-money bankroll to keep playing." That is a contradictory invitation. | When `isEmpty(view)` render only the empty panel (`EMPTY-01`/`EMPTY-03` and `EMPTY-02`), no bet spot, no bet label. Hattie to check the state. | Theo |
| m-03 | Visibility of system status | API fallback notice; `blocked-api-after.png` | **Observed gap.** The "Local deck" chip is visible but I cannot see the `ERR-01` banner ("Couldn't reach the card service. Playing with a local deck.") in that screenshot, and acceptance AC-F4a requires it. Also `addNotice('fallback', ..., 'deal')` removes the banner when the next Deal is pressed, whereas flows S7 says "never auto-dismissed". Removing it on the player's own next action is acceptable (no timer). | Hattie verifies AC-F4a with a screenshot taken immediately after the first deal with the API blocked. If the banner is absent, Theo fixes it. If present, update flows S7 to say "stays until dismissed or the next Deal". | Hattie, Theo |
| m-04 | Help and documentation | "Local deck" chip, all 1280 screenshots | **Observed.** The chip has no explanation anywhere in the app. | Add `RULES-LOCAL` after `RULES-SHOE` in the Rules overlay. | Theo |
| m-05 | Match with real world; recognition | Coach step 3, `360-coach3.png` | **Observed.** The step points at an empty outlined player panel and says "Your total shows under your cards." There are no cards. | New `COACH-03` text: "Once cards are dealt, your total shows under them. Closest to 21 without going over wins." | Theo |
| m-06 | Visibility | Coach step 2, `1280-coach2.png` | **Observed.** The popover for the action bar sits on top of the chip tray and "Bet" label, hiding the controls the player was just told about in step 1. It never covers its own anchor, so it passes the MI-18 rule, but it hides step 1's subject. | Place step 2's popover above the action bar but offset so it does not overlap the chip tray at >= 1024 px (right-align to the bar, or dock it to the right of the tray). At mobile, keep it as is. | Theo |
| m-07 | Consistency; localization-ready | `PlayerArea.tsx`, `StatusArea.tsx`, `BetArea.tsx`, `ActionBar.tsx` | **Observed in code.** Concatenations (`` `${t('HAND-YOU')}s` ``, `` `${...} notice` ``, ", active") and hard-coded "Chips"/"Actions"/"Enter" break the "no concatenated sentences" rule. | New IDs `HAND-YOURS`, `HAND-NAME-YOU(-ACTIVE)`, `NOTICE-DISMISS-NAME`, `BET-CHIPS-GROUP`, `ACT-GROUP`, `KEY-ENTER` (mapping in microcopy section 15). | Theo |
| m-08 | Help and documentation | Rules overlay, section order | **Observed in code.** "Play money" is the last section, after Keyboard shortcuts. On a 320 px screen that is several screens of scrolling. | `PM-06`: move the "Play money" section (`RULES-PLAY-H`, `PM-03`, `RULES-STORAGE`) to the top, before "Goal". | Theo |
| m-09 | Error prevention | Settings > Reset bankroll, mid-round | **Hypothesis from code.** `resetBankroll()` ends the current round (clears `round`), but the confirmation text only talks about replacing chips. | Use `SET-RESET-CONFIRM-ROUND` when a round is in play. | Theo |
| m-10 | Consistency of visible vs spoken text | `narration.ts` push case | **Observed in code.** Visible text for a double blackjack is "Both have blackjack. Push. ...", the live-region text drops "Both have blackjack." | Add `SR-17e` (text in accessibility.md section 6). | Theo |
| m-11 | Aesthetic and minimalist design; hierarchy | `m360-3-dealt.png`, `1280-4hands.png` | **Observed.** (a) The dealer's "Showing 3" pill is larger than the player's own total ("15"), inverting the hierarchy; the player's total is what drives the decision. (b) With 4 hands the hands do not align vertically (Hand 4's total and bet sit on one row, the others wrap to two). (c) A 7-card hand is a thin stack where ranks are unreadable; the total is still right, so this is cosmetic. | (a) Same pill size and weight for both totals; the dealer's "Showing" prefix may be smaller. (b) Set a fixed `min-height` on `.hand__meta` for the largest wrap case so rows align. (c) Accept for the first draft; rare. | Luna |
| m-12 | Minimalist design | Settings, last line | **Observed (`1280-settings.png`).** "Bankroll: 960 chips" repeats the header and adds nothing. | Delete the `PM05` helper at the bottom of Settings. | Theo |

## 2. Decisions (UX, as requested)

### D1. Compact "Total bet" view during play instead of disabled chips: ACCEPT, with conditions

Reason: S1b/MI-01 asked for four disabled chips plus reason lines for the whole round. In the screenshots that would be four dimmed controls and extra helper text in a space that is already tight on mobile, all inert for 100 percent of the round. Hiding them follows "show only the actions that make sense for the state" (flows section 3.3), removes dead controls (error prevention), and gives the action bar room. Nothing is lost: bets cannot be changed in play, so there is nothing to recall.

Conditions:
1. The compact view must show the **total** at risk (`BET-TOTAL`), fixing M-1.
2. No layout jump: the bet area keeps the same position and a stable minimum height between the betting and in-play states, so the player's eyes and the Deal/Hit buttons do not move (consistency). Luna to confirm the target height.
3. After the result, the full tray returns (it does in `d1280-5-result.png`). On mobile the docked "Deal again" bar covers it (`m360-5-result.png`), so the tray must be reachable by scrolling and the page must end with enough bottom padding (M-2 fix 2).
4. Update S1b and MI-06 text: done in `/home/user/blackjack1029/docs/ux/flows.md` and `/home/user/blackjack1029/docs/ux/microinteractions.md`.

### D2. Maximum bet and the pre-set 10: CLAMP TO THE MAXIMUM, never disable for the max

Behavior (final):
- Chips are disabled only for insufficient funds (`DIS-CHIP-FUNDS`, existing) or while dealing (`DIS-BUSY`, existing).
- Tap on a chip when `bet + value > maxBet` and the bankroll can cover `maxBet`: set `bet = min(maxBet, floor(bankroll / betUnit) * betUnit)`; rebuild the stack with `decompose()`; show the helper line **"Bet set to the maximum of 500 chips."** (`BET-MAX-SET`) and announce **`SR-05`**: "Bet set to the maximum of 500 chips." Use the same polite live region; debounce as for other chip taps.
- Tap on a chip when the bet is already `maxBet`: no change; helper and **`SR-05b`**: "Your bet is already at the maximum of 500 chips." (`BET-AT-MAX`).
- Check order in `addChip()`: funds first (`DIS-CHIP-FUNDS`), then the clamp. A tap that cannot be paid for is rejected, never partly applied.
- A persistent plain line under the chips replaces "Bets are limited to 500 chips.": **"Bets: 10 to 500 chips."** (`BET-RANGE`), shown in the betting state only.

Why this rather than "keep disabled with the message": a disabled chip on the first screen looks broken (M-5) and forces Clear-then-tap, which a first-timer will not discover. Clamping never exceeds what the player's own tap asked for (they asked for at least the max), it announces what happened, and it never raises a bet on its own, so it does not touch the "never auto-raised" rule (E3). Edge: a tap of 500 on the default 10 therefore gives a bet of 500; that is the intended meaning of "500 chip", and Deal shows "Deal 500" and the bet label shows "Bet: 500 chips" before anything is committed.

Exact Theo mapping: remove `DIS_CHIP_MAX` and the max branch of `chipReason()`; in `addChip()` replace the `DIS_CHIP_MAX` line with the clamp described above; add a short-lived helper line (cleared on the next chip action, on Deal, or on Clear).

### D3. Push: say the amount, show "No change"

- Banner (`RES-PUSH`): **"Push. Your bet of 10 chips is returned."** Both blackjack (`RES-BJ-PUSH`): **"Both have blackjack. Push. Your bet of 10 chips is returned."**
- Header delta chip (`RES-DELTA-EVEN`): **"No change"** with an equals icon, neutral tone, same lifetime as the other deltas (until the player acts).
- SR: `SR-17` "Push. Your bet of 10 chips is returned. Bankroll 1,000 chips." and `SR-17e` for both blackjack. The delta chip has no separate announcement.
- Several hands with net 0: banner `RES-NET-EVEN` ("Net: even this round."), delta "No change".

Vinnie: confirm that a push on a doubled hand returns the doubled bet (`{amount}` = `hand.bet` at settlement).

### D4. ERR-03 (expired deck): no copy needed

Confirmed from `src/shoe/fallbackShoe.ts` lines 109 to 124: an expired or exhausted deck triggers one new service shoe and one retry of the same draw, silently; only a second failure falls through to the local shoe, which raises the existing `ERR-01`/`ERR-04` notice. The player's bet, bankroll, and rules are unaffected. `ERR-03` has no consumer in the UI (`copy.ts` line 58 is the only reference). It is retired in microcopy.md; flows F4/F5 and the state inventory are updated. Optional wording, not recommended: "New shoe from the card service." as an unannounced status line.

Two things for others to confirm (no UX change unless the answer differs): Sofia, that a mid-round replacement shoe cannot deal a card that is already on the table (the docs in flows F4 promise "no duplicated card" for the local shoe; the API replacement path is not stated); Vinnie, whether the 25 percent reshuffle counter resets cleanly when the shoe is replaced.

## 3. Journey walkthrough (assumption-based; no user research exists)

Each stage is my reading of the screenshots and code. Personas are **assumptions** (curious first-timer, rules-learner, casual returner, evaluator).

| Stage | Result | Notes |
|---|---|---|
| First visit | Mostly clear | Welcome says play money in amber, then goal, then the starting bankroll. Two buttons. Good. On mobile the Welcome sheet is a bottom sheet and the buttons stack (`m360-1-welcome.png`). The unexplained "Local deck" chip (m-04) and the buried privacy claim (B-1) are the issues. |
| First bet and deal | Confusing on mobile | M-4, M-5. The pre-set bet of 10 means Deal works with zero taps (good: 2 interactions to the first deal, matching AC-F1b). |
| A round | Good | Fixed action positions, reasons shown as text, hit/stand legible. M-2 on small screens. |
| Split | Works, crowded | Active hand outlined and tagged (`1280-4hands.png`). Total bet is wrong (M-1); alignment (m-11b); header/bar overlap at 320 (M-2). |
| Bust | Good | Neutral banner, "Bust 27" badge with icon, "-10" delta. No teasing. (Dealer sequence pacing: not judgeable from stills.) |
| Empty bankroll | Cannot confirm | No screenshot. See m-02 and "could not judge". |
| API fallback | Unverified | Chip seen; banner not seen (m-03). |
| Settings | Good | Short; switches have visible On/Off text (not color alone); privacy copy needs B-1. |
| Return visit / interrupted round | Cannot confirm | No screenshot. |

## 4. Play money, re-confirmed

- **First screen:** yes, "Play money only" badge in the header at 1280, 360, and 320 px (all screenshots), and `PM-02` in the Welcome dialog ("Play money only. No real money is bet, won, or lost.").
- **Rules:** yes, `PM-03` under "Play money" (`Overlays.tsx`), but it is the last section (m-08, fix `PM-06`).
- **Amounts:** shown as "chips"; no "$", "cash", "deposit", or "buy" anywhere I saw in code or screenshots.
- **Status:** play-money-only is still a **[assumption]**; the user has not confirmed it (CLAUDE.md). Open item for Skip to put to the user.

## 5. What I could not judge from static screenshots

- Motion: deal, flip, count-up, chip fly, result-in timing and reduced-motion/Fast variants.
- Live-region behavior: order, spacing, duplicates, and whether the new `SR-05`/`SR-17e` strings are spoken once. Needs a real screen reader (VoiceOver, NVDA, TalkBack); **not run**.
- Keyboard path and focus order: focus after Deal, after a result, after the empty-bankroll reset, return of focus from dialogs; focus visibility on the amber Deal button.
- Contrast numbers on glass at worst-case backgrounds (the screenshots look adequate but I have no measurements); the dimmed 500 chip.
- 200 percent text zoom and 320 px reflow beyond the one 320 px set provided.
- Touch target sizes on real devices (the chips and "Clear bet" look at least 44 px but I did not measure).
- The empty-bankroll, welcome-back, interrupted-round, storage-unavailable, `ERR-07`, offline, and "Service is back" states: no screenshots.
- Whether the `ERR-01` banner appears (m-03).
- Real latency from deckofcardsapi.com: `docs/deck-of-cards-api.md` notes it was not live-tested; the screenshots use the local deck.

## 6. Metrics and next research (unchanged; none run)

Plan stays as in `/home/user/blackjack1029/docs/ux/journey.md` section 5. After these fixes: 5 participants per segment is a rule-of-thumb **[planning target]**, moderated, think-aloud, including a keyboard-only and a screen-reader session if available. Priority questions: Do people notice and believe "Play money only"? Do they find the chips on a 360 px phone without scrolling? Do they understand the 500-chip clamp message?
