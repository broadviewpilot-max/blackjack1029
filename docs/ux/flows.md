# Screens, states, and flows (first draft)

Owner: Marcus Adeyemi (UX). Developers implement from this file. String IDs (e.g. `WEL-01`) are in `/home/user/blackjack1029/docs/microcopy.md`. Micro-interaction IDs (`MI-xx`) are in `/home/user/blackjack1029/docs/ux/microinteractions.md`. Accessibility IDs are in `/home/user/blackjack1029/docs/ux/accessibility.md`.

Labels: **[assumption]**, **[planning target]**, **[recommendation]**.

## 1. Information architecture

One page. Play is never more than one tap from anywhere.

```
Table (main, always present)
 |- Overlay: Welcome (first visit only)
 |- Overlay: Coach marks (3 steps, first visit, replayable)
 |- Overlay: Rules / Help (header "?" button, key ?)
 |- Overlay: Settings (header gear, key ,)
 |- Panel:   Empty bankroll (replaces betting area at 0 chips)
 |- Inline notices (status area): fallback, shuffle, welcome back, interrupted round
 (Feedback: deferred, not in first draft)
```

## 2. Screens and states inventory

### S1 Table (main)
Regions, in DOM and focus order: header (badge, bankroll, Help, Settings), status area (notices), dealer area, player area (1 to 4 hands), bet area (bet spot, chips, Clear), action area (Deal or Hit/Stand/Double/Split).

| Sub-state | ID | What shows | Actions enabled |
|---|---|---|---|
| Betting (idle) | S1a | Bet spot with current bet (default 10, then carried over), chips 10/50/100/500 (never disabled for the maximum: a tap that would pass it sets the bet to the maximum, decision D2), Clear, plain line "Bets: 10 to 500 chips.", Deal | Chips (if affordable), Remove last chip, Clear, Deal (if bet >= 10 and <= bankroll) |
| Dealing | S1b | Cards flying in; "Dealing..." status if slow | None (all action buttons aria-disabled, reason "Dealing...") |
| Player turn | S1c | Active hand outlined and labeled ("Hand 2 of 3" when split); totals; action bar; compact "Total bet: N chips" instead of the chip tray (decision D1: N = sum of all hand bets) | Hit, Stand, Double, Split subject to legality (section 3.3) |
| Dealer turn | S1d | Hole card flips; dealer draws; dealer total updates | None (reason "Dealer is playing.") |
| Result | S1e | Per-hand result tags; result banner; bankroll count-up; Deal button reads "Deal again" | Deal again, Change bet (chips), Clear |
| Shuffling | S1f | "Shuffling a new shoe." status; Deal shows "Shuffling..." | Chips allowed; Deal aria-disabled until ready |
| Empty bankroll | S6 | Panel in place of chips: message and "Reset bankroll" | Reset bankroll, Help, Settings |

Disabled-action rule [mandatory]: use `aria-disabled="true"` (not the `disabled` attribute) so the control stays focusable; the reason is linked with `aria-describedby`, shown visually next to the action bar as text, and announced if the player activates the control (see accessibility.md, `SR-30`).

### S2 Welcome (first visit only)
Dialog over the table. Content: title, play-money statement, 2-line summary, two buttons: "Start playing" (primary), "Show me around". Esc = Start playing. Shown once; never again unless storage is cleared.

### S3 Coach marks
Three steps, non-modal popovers anchored to real controls; table remains visible. Each has "Next" (last step: "Done") and "Skip tour". Esc = Skip. Step counter "1 of 3" as text.

| Step | Anchor | Message ID | Advance condition |
|---|---|---|---|
| 1 Bet | chip tray + Deal | COACH-01 | Next button (not forced to bet) |
| 2 Actions | action bar (shown with disabled-state preview) | COACH-02 | Next button |
| 3 Totals | player area (empty before the first deal) | COACH-03 (revised: "Once cards are dealt, your total shows under them. ...") | Done button |

Rules: never auto-advances (no time limits); never repeats after Done or Skip; replay from Rules overlay ("Replay tour") and Settings.

During coach steps no round is in progress (betting state), so the table is stable behind it.

### S4 Rules / Help overlay
Modal dialog. Sections as headings: Goal, Card values, Your options (Hit, Stand, Double, Split), Dealer, Payouts, Bets and chips, Shoe, Keyboard shortcuts, Play money. Buttons: "Replay tour", "Close". Opens from header "?" and key `?`. Available in all table states, including mid-hand (the round pauses nothing because nothing is timed).

### S5 Settings overlay
Modal dialog. Controls: Reduce effects, Fast mode, Show strategy hints, Keyboard shortcuts (switches); Reset bankroll (button, confirm); Replay tour (button); privacy note (three short paragraphs, `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3`: what stays on the device, what the card service receives, what happens on a local deck). Changes apply immediately; there is no Save button.

### S6 Empty bankroll panel
Shown when bankroll is 0 after settling (or on load with saved 0). Replaces the chip tray. Text `EMPTY-01`, button "Reset bankroll" (`EMPTY-02`). Reset sets bankroll to 1000, bet to 10, and returns to S1a with focus on Deal. No confirm (nothing to lose).

### S7 Notices (status area)
Inline, dismissible with a button, never auto-dismissed (no time limit), at most 2 visible, newest below. Kinds: welcome back, interrupted round, API fallback, offline, shuffle. A persistent small status chip "Local deck" shows while on fallback (text plus icon, not color alone).

### State inventory (every state designed)

| State | Where | Spec |
|---|---|---|
| Loading (first load) | S1 | Static table renders immediately with chips and Deal usable; shoe is requested in the background on first Deal (no blocking spinner). If the shoe is not ready at Deal time: S1b "Dealing..." |
| Empty (new session) | S1a | Bankroll 1000, bet 10, no hands |
| Active | S1c | See above |
| Disabled action with reason | S1 | Text reason adjacent to the action bar (section 3.3) |
| Result: win, lose, push, bust, blackjack | S1e | MI-08 to MI-12 |
| Error: API draw failure | S7 | Silent retry then fallback (flow F4) |
| Error: expired or invalid deck id | none | Handled silently by the shoe (one new service shoe, one retry); no UI signal; `ERR-03` retired (decision D4, 2026-12-01). If that fails too, the normal fallback notice `ERR-01` applies. |
| Error: storage unavailable (private mode) | S7 | Game works; notice `ERR-05` once per session |
| Fallback (local deck) | S1 + S7 | Chip "Local deck" plus notice |
| Offline | S7 | `ERR-04`; plays on local deck |
| Settings changed | S5 | Immediate; announced (`SR-40`) |

## 3. Flows (text diagrams)

Notation: `[Screen/State]`, `->` step, `?` decision, `{}` condition.

### F1 First visit
```
Load
 -> [S1a table renders, header badge "Play money only" visible] (always)
 -> [S2 Welcome dialog: play-money statement]
     ? "Start playing" or Esc  -> close -> focus on Deal -> F2
     ? "Show me around"        -> [S3 step 1 Bet] -> Next -> [step 2 Actions] -> Next -> [step 3 Totals] -> Done
                                  (Skip tour or Esc at any step -> close)
                               -> focus on Deal -> F2
 -> set flag onboardingSeen=true when the Welcome dialog closes
```
Fast path [planning target]: from load to first Deal in 2 interactions: "Start playing", "Deal" (bet pre-set to 10). Acceptance: AC-F1.

### F2 A full round
```
[S1a Betting]
  -> add/remove chips (MI-06) ; bet must be a multiple of 10, >= 10, <= bankroll
  -> Deal (MI-01) -> bankroll reduced by bet immediately
[S1b Dealing] order: player, dealer upcard, player, dealer hole (face down)
  ? player has blackjack OR dealer upcard is Ace/10-value
      -> dealer checks hole card [assumption: dealer peeks; see open questions]
        ? dealer blackjack AND player blackjack -> reveal -> push (RES-BJ-PUSH)  -> [S1e]
        ? dealer blackjack                      -> reveal -> loss (RES-DLR-BJ)    -> [S1e]
        ? player blackjack only                 -> reveal -> pays 3:2 (RES-BJ)    -> [S1e]
        ? neither                               -> continue
[S1c Player turn, hand i of n]
  Actions (legality in 3.3):
   Hit    (MI-03) -> card ; ? total > 21 -> bust (MI-11) -> next hand or dealer
                           ; ? total = 21 -> auto-stand (announce) -> next hand or dealer
                           ; else stay
   Stand  (MI-04) -> next hand or dealer turn
   Double (MI-05) -> bet on this hand doubles; exactly one card; hand ends -> next hand or dealer
   Split  (MI-07) -> see split path below
  After the last hand ends:
   ? every hand is bust -> dealer does not draw; reveal hole card (MI-02) then results
   ? otherwise          -> [S1d Dealer turn]
[S1d] reveal hole card (MI-02) -> dealer draws until 17+ (stands on all 17s) -> dealer total final
[S1e Result] per-hand result, payout, bankroll count-up (MI-13)
  -> {bankroll = 0}      -> F3
  -> {shoe <= 25% left}  -> [S1f Shuffling] (MI-14) -> S1a
  -> else                -> [S1a] bet carried over (never auto-raised); focus on "Deal again"
```

Split path:
```
[S1c] pair of same value on a hand AND hands < 4 AND bankroll >= bet
  -> Split (MI-07): second bet equal to first is taken; hand splits into two; each gets one new card
     (new cards dealt one at a time: first hand's card, then second's)
  ? split aces: each ace gets exactly one card; both hands end immediately; no Hit, Double, or re-split
  ? otherwise: play hand 1 to completion, then hand 2, etc.
     - after splitting, Double is allowed (double after split)
     - re-split allowed until 4 hands total (3 splits)
     - 21 after a split is a plain 21 (pays 1:1), not blackjack  [assumption]
  -> all hands done -> dealer turn (as above) -> per-hand results + net line
```

Double path:
```
[S1c] Double enabled on first two cards of ANY hand (including split hands, not split aces)
  ? setting "confirm" is off (default) -> press Double -> executes
  ? hold-to-confirm variant [optional, section MI-05] -> hold 600 ms or two-step confirm -> executes
  -> extra bet equal to the hand's bet is taken; one card; hand ends
  ? bankroll < extra bet -> Double aria-disabled, reason DIS-DOUBLE-FUNDS
```

### 3.3 Action legality table (Game Logic confirms)

| Action | Enabled when | Disabled reason ID |
|---|---|---|
| Hit | Hand active, total < 21, not a split-ace hand | `DIS-HIT-ACES` (split aces) ; otherwise hand ends automatically at 21 |
| Stand | Hand active | never disabled during player turn |
| Double | Exactly 2 cards on the active hand, not a split-ace hand, bankroll >= hand bet | `DIS-DOUBLE-CARDS`, `DIS-DOUBLE-ACES`, `DIS-DOUBLE-FUNDS` |
| Split | 2 cards of the same value, hands < 4, bankroll >= hand bet | `DIS-SPLIT-PAIR`, `DIS-SPLIT-MAX`, `DIS-SPLIT-FUNDS` |
| Deal | Betting state, 10 <= bet <= bankroll, bet multiple of 10, shoe ready | `DIS-DEAL-BET`, `DIS-DEAL-SHUFFLE` |
| Chip N | N <= bankroll - current bet | `DIS-CHIP-FUNDS` |

Show only the actions that make sense for the state (Deal in betting, the four actions in play) rather than all at once. Within the action bar, keep the four action positions fixed so muscle memory holds.

### F3 Bankroll empty
```
[S1e result] bankroll = 0
 -> status: EMPTY-01 (supportive; no sale language)
 -> [S6] "Reset bankroll" button (focus moves here after the result is announced)
     -> bankroll = 1000, bet = 10 -> [S1a], focus on Deal, announce SR-27
 -> Help and Settings stay available. Closing the tab keeps bankroll 0; return shows S6 (not an automatic reset).
```
Also reachable any time from Settings > Reset bankroll (with confirm, since it discards the current balance).
Edge (Q2): blackjack on a bet of 10 pays 15 (3:2), so bankrolls that are not multiples of 10 can occur (for example 5 chips left). [recommendation] Pay exact 3:2 and treat any bankroll below the minimum bet (10) as empty: show S6 with `EMPTY-03` ("You have {amount} chips left, which is less than the smallest bet.") instead of EMPTY-01. Trigger S6 when bankroll < 10, not only at 0.

### F4 API trouble and fallback
```
Any draw request (new shoe, deal, hit, double, split, dealer draw)
 -> request starts. If no response in 300 ms [planning target]: status "Dealing..." (S1b) (no alarm)
 -> failure OR timeout at 5 s [planning target]
     -> silent retry once after 1 s [planning target]
         ? success -> continue, no notice
         ? failure -> switch this session to the local 6-deck shoe
             -> mid-round: cards already in play stay; the local shoe excludes the cards in play
             -> notice ERR-01 (once), chip "Local deck" shown, round continues, bet intact
 -> invalid/expired deck id (on return or mid-session): new shoe from the service, silently; no notice (ERR-03 retired, decision D4)
 -> offline (navigator offline or fetch failure with offline flag): same as fallback with ERR-04
 -> at each new shoe: try the service once, quietly. If it works, switch back; replace the chip and show ERR-06 once.
 -> no player action is required at any point.
```
Success: a round started on the API can be finished on the local deck with no lost bet and no duplicated card.

### F5 Return visit
```
Load
 -> read saved: bankroll, bet, settings, onboardingSeen, deckId
 ? nothing saved -> F1
 ? saved
     -> skip Welcome and Coach
     -> notice NOTICE-01 "Welcome back. Your bankroll is {amount} chips."
     ? an interrupted round existed (page closed mid-round) [recommendation]
         -> the round's bets are returned to the bankroll; notice NOTICE-02
     ? bankroll = 0 -> S6
     ? saved deckId rejected by the API -> new shoe, silently (no notice)
     ? storage unavailable -> start fresh, ERR-05
 -> [S1a], focus on Deal
```
Only bankroll, bet, settings, onboardingSeen, and deck id are stored (browser localStorage, **[assumption]** pending Frontend confirmation). Bankroll is saved at settlement and when bets change state (see open question Q3).

### F6 Settings
```
Header gear (or key ,) -> [S5] dialog, focus on first switch
 -> toggle Reduce effects   -> applies immediately (MI-15); announce SR-40
 -> toggle Fast mode        -> applies immediately; announce
 -> toggle Show strategy hints -> hint line appears/disappears; announce
 -> toggle Keyboard shortcuts  -> single-key shortcuts on/off; announce
 -> Reset bankroll -> confirm (SET-RESET-CONFIRM) -> bankroll 1000
 -> Replay tour -> closes Settings, starts S3
 -> Esc or Close -> focus returns to the gear button
```
Settings persist. Reduce effects defaults to ON if the OS reports `prefers-reduced-motion: reduce` on the first visit; the OS preference is always respected even if the in-app switch is off.

## 4. Onboarding script (minimal)

| Element | Content ID | Rules |
|---|---|---|
| Welcome | WEL-01 to WEL-05 | First visit only; two buttons; Esc closes |
| Coach 1 Bet | COACH-01 | "Pick chips to set your bet, then press Deal." |
| Coach 2 Actions | COACH-02 | "On your turn you can Hit, Stand, Double, or Split. Options you can't use say why." |
| Coach 3 Totals | COACH-03 | "Once cards are dealt, your total shows under them. Closest to 21 without going over wins." |
| First Double offer | HELP-TIP-DOUBLE | Progressive disclosure: small inline "What's this?" text under the Double button the first time it is enabled; shown once, dismissible |
| First Split offer | HELP-TIP-SPLIT | Same pattern |
| Rules overlay | S4 | Always available |
| Strategy hints | HINT-xx | Off by default; labeled as suggestion |

No insurance explanation exists because insurance is not offered.

## 5. Acceptance criteria per flow (for QA)

| ID | Criterion (testable) |
|---|---|
| AC-F1a | On first load, "Play money only" is visible in the header and in the Welcome dialog before any chip can be added. |
| AC-F1b | A first-time user reaches the first Deal in at most 2 interactions after the Welcome dialog appears ("Start playing", "Deal") [planning target]. |
| AC-F1c | Esc at any coach step ends the tour; the tour never reappears after reload unless replayed from Rules or Settings. |
| AC-F2a | The deal order is player, dealer up, player, dealer hole, and the hole card has the accessible name "Face-down card". |
| AC-F2b | Double is aria-disabled with the visible reason text whenever the active hand has more than 2 cards. |
| AC-F2c | Splitting allows at most 4 hands total; the fifth attempt shows `DIS-SPLIT-MAX`. |
| AC-F2d | Split aces receive exactly one card each and the hands end immediately. |
| AC-F2e | Double after split is enabled on non-ace split hands with 2 cards and sufficient bankroll. |
| AC-F2f | The dealer stands on every 17, including soft 17. |
| AC-F2g | A natural blackjack pays 3 to 2 (bet 10 pays 15; see Q2); a 21 after a split pays 1 to 1. |
| AC-F2h | When 25% or less of the shoe remains at the end of a round, a new shoe is prepared before the next deal and the notice shows. |
| AC-F2i | The bet carries over to the next round unchanged and is never increased automatically. |
| AC-F3 | At bankroll 0, the chip tray is replaced by the empty panel; "Reset bankroll" sets 1000 and no text contains purchase language. |
| AC-F4a | With the API blocked, a round completes on the local deck; the bet is not lost; ERR-01 appears once; the "Local deck" chip is visible. |
| AC-F4b | With the API blocked mid-round (after the deal), no card is duplicated and the round finishes. |
| AC-F5 | After reload, bankroll, bet, and settings are restored; Welcome does not show; NOTICE-01 shows the restored bankroll. |
| AC-F6 | Each settings change takes effect without reload and persists after reload. |
| AC-ALL | Every flow is completable with keyboard only (see accessibility.md). |

## 6. Out of scope for the first draft
Sound, insurance, surrender, side bets, multiple tables, accounts, leaderboards, analytics, feedback form, "erase saved data" button (storage is described in Settings), achievements and any reward mechanics (not planned at all, ethics E5).
