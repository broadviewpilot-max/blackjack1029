# Micro-interaction specs (first draft)

Owner: Marcus Adeyemi (UX). Template: skill `microinteraction-spec` (trigger, rules, feedback, timing, loops/modes, reduced-motion, accessibility, edge cases, success criterion, handoffs).

All durations are **[planning targets]**, to be tuned by UI and Frontend with real devices. Nothing is measured yet. String IDs refer to `/home/user/blackjack1029/docs/microcopy.md`; `SR-xx` live-region strings are in `/home/user/blackjack1029/docs/ux/accessibility.md`.

## 0. Global rules

- **Feedback within 100 ms** of any input: a pressed state or visible change [planning target].
- **Three motion modes** resolved once and applied everywhere:
  - **Normal:** durations in the table below.
  - **Fast mode:** setting "Fast mode"; every duration and stagger x0.5 (rounded), dealer pause between draws 250 ms. Same order, same information.
  - **Reduced (Reduce effects ON or OS `prefers-reduced-motion: reduce`):** no movement across the screen (no flying cards, no flips, no scaling, no count-up, no glow or pulse). State changes are instant or a crossfade of at most 100 ms. Information is never removed: results, totals, and tags still appear as text. Reduce effects additionally swaps glass blur and transparency for solid surfaces (UI to define). Reduced overrides Fast; Fast does nothing when Reduced is active except dealer pause 250 ms.
- **Sequencing never blocks reading:** nothing auto-dismisses; results and notices stay until the player acts.
- **No flashing:** nothing blinks; no element changes luminance more than 3 times in any second (WCAG 2.3.1).
- **Not skippable by accident:** a click or key press during a deal or dealer sequence does not skip it; a visible "Skip animation" is not provided in the first draft because Fast mode exists [recommendation]. Pressing Deal/Hit while an animation runs is queued once, never repeated.
- **No loops:** every animation plays once. No idle pulsing, no looping glow, no confetti.
- **Sound:** off in the first draft. Every effect has a visual and text equivalent.
- **Haptics:** none in the first draft.
- **Input lock:** while a sequence runs, action buttons are `aria-disabled` with reason `DIS-BUSY` ("Dealing...") and the logical state, not the animation, determines legality, so a keyboard user never waits on a hidden visual.

## Recommended default durations (planning targets)

| Token | Normal | Fast | Reduced | Used by |
|---|---|---|---|---|
| press-feedback | 80 ms | 80 ms | 0 ms (state change only) | all buttons |
| card-flight | 280 ms, ease-out | 140 ms | 0 ms, instant place | deal, hit, double, split |
| deal-stagger | 140 ms between cards | 70 ms | 0 ms | initial deal |
| card-flip | 400 ms, ease-in-out | 200 ms | 0 to 100 ms crossfade | hole-card reveal |
| dealer-pause | 500 ms between dealer draws | 250 ms | 250 ms | dealer turn |
| pre-reveal-pause | 300 ms (constant, never varied) | 150 ms | 0 ms | before the flip |
| total-update | 150 ms | 80 ms | 0 ms | totals text |
| chip-fly | 200 ms | 100 ms | 0 ms | bet chips |
| result-in | 200 ms fade, 8 px rise | 100 ms | 0 to 100 ms fade | result tags/banner |
| blackjack-highlight | 600 ms, once | 300 ms | static outline, no motion | blackjack only |
| payout-slide | 400 ms | 200 ms | 0 ms | chips to/from bankroll |
| bankroll-count-up | 600 ms, ease-out | 300 ms | 0 ms (final value shown) | bankroll number |
| shuffle-anim | 900 ms | 450 ms | 0 ms (text only) | new shoe |
| notice-in | 250 ms | 125 ms | 0 to 100 ms fade | notices |
| switch-thumb | 150 ms | 100 ms | 0 ms | settings toggles |
| hold-to-confirm | 600 ms hold | 600 ms (same: safety) | 600 ms hold, no animated fill | optional Double/Split confirm |
| loading threshold | show "Dealing..." after 300 ms | same | same | slow draws |
| API timeout | 5 s, one retry after 1 s | same | same | F4 |

Rough end-to-end: initial deal about 280 + 3x140 = 700 ms normal, 350 ms fast [planning target].

---

## MI-01 Deal

- **Name:** Deal
- **Purpose:** The player feels "my bet is placed and cards are coming"; they can follow whose card is whose.
- **Trigger:** Deal button (click, tap, Enter, or key `Enter` when focus is on the table and shortcuts are on).
- **Rules:**
  1. Precondition: S1a, bet valid (multiple of 10, 10 to bankroll), shoe ready. Otherwise Deal is aria-disabled with `DIS-DEAL-BET` or `DIS-DEAL-SHUFFLE`.
  2. Bankroll decreases by the bet at once; bet chips stay on the bet spot.
  3. Chips, Clear, and Deal become aria-disabled (`DIS-BUSY`).
  4. Request 4 cards (or draw as needed). If slow, "Dealing..." after 300 ms (MI-16).
  5. Cards land in order: player 1, dealer up, player 2, dealer hole (face down).
  6. Totals appear as each card lands. State then moves to player turn (or blackjack resolution).
  7. Focus moves to the first enabled action (Hit, or Stand if Hit is disabled).
- **Feedback:** Visual: cards fly from the shoe position to hand slots, each face-up except the hole card; the Deal button shows pressed state in 80 ms. Audio none. Haptic none.
- **Timing targets:** card-flight 280 ms ease-out; deal-stagger 140 ms.
- **Loops and modes:** Fast x0.5. Repeat players: Deal again is the focused control after a round, so one press repeats the same bet.
- **Reduced-motion variant:** all four cards appear at once in their slots (or in order with a 100 ms crossfade, no stagger). Same live-region message.
- **Accessibility:** Live region `SR-10` once after the last card lands (a single combined message, not one per card). Deal button at least 44x44 px. Keyboard: Enter on Deal, or `Enter` shortcut. Focus is never dropped (moves to first action).
- **Edge cases:** double-press queues one deal only; deal with the API failing goes to F4 and finishes on the local deck; a bet greater than bankroll cannot occur because chips are aria-disabled beyond the bankroll.
- **Success criterion:** Press feedback is visible within 100 ms [planning target]; the four cards are placed in the stated order; after the deal, keyboard focus is on Hit or Stand and the live region contains exactly one deal message with both totals and the dealer upcard; with Reduced on, no element moves.
- **Handoffs:** UI: card slots, shoe origin, glass states. Frontend: sequence from state commits, queue one extra input. QA: AC-F2a, sequence order, focus after deal.

## MI-02 Hole-card reveal

- **Name:** Hole-card reveal
- **Purpose:** A clear, fair-feeling moment when the dealer's hidden card is shown; same pace every time (no manufactured suspense).
- **Trigger:** System, when the player's last hand ends (or an immediate blackjack check ends the round).
- **Rules:** 1) pre-reveal-pause; 2) flip the hole card face-up; 3) dealer total shows; 4) if total < 17, dealer draws one card at a time with dealer-pause between, until 17 or more (stands on all 17s); 5) if every player hand busted, flip only (no further draws).
- **Feedback:** Visual: 3D-style flip around the vertical axis (UI may choose a simpler flip); dealer total text updates on completion. Audio none.
- **Timing targets:** pre-reveal-pause 300 ms constant; flip 400 ms; dealer-pause 500 ms.
- **Loops and modes:** Fast: 150 / 200 / 250 ms.
- **Reduced-motion variant:** the card face replaces the back instantly (or 100 ms crossfade). Pause values shrink to 0 and dealer-pause 250 ms so draws remain distinguishable.
- **Accessibility:** `SR-14` on reveal, `SR-15` for each dealer draw, `SR-16` for dealer final or bust. Card accessible name changes from "Face-down card" to the card name. Flip must not rely on color. No flashing.
- **Edge cases:** hole card already flipped by a natural blackjack: the same flip plays, then the result shows; the flip is never skipped, because a card the player can't see is a trust problem.
- **Success criterion:** The hole card is revealed after the last player hand ends and before any dealer draw; the flip lasts 400 ms +/- 50 ms in Normal [planning target]; with Reduced, there is no rotation; the three SR messages fire in order.
- **Handoffs:** UI: flip visual and back design. Frontend: derive the dealer sequence from game state, announce at state commit. QA: order and timing checks.

## MI-03 Hit

- **Name:** Hit
- **Purpose:** "I asked for a card and got one": immediate and unambiguous.
- **Trigger:** Hit button, key `H`.
- **Rules:** Only on the active hand while total < 21 and not a split-ace hand. One card is drawn. Total updates. If total > 21: bust (MI-11). If total = 21: the hand stands automatically with a short text tag "21". Otherwise the player continues.
- **Feedback:** Pressed state in 80 ms; card flies from shoe to the active hand and fans or overlaps with prior cards; total updates over 150 ms.
- **Timing targets:** card-flight 280 ms; total-update 150 ms.
- **Loops and modes:** repeatable; no limit but 21. Fast x0.5.
- **Reduced-motion variant:** card appears in place; total updates instantly.
- **Accessibility:** `SR-11` ("You drew {card}. Total {total}."). Focus stays on Hit (use aria-disabled, never `disabled`, so focus is not lost). Optional strategy hint line updates (HINT).
- **Edge cases:** Hit pressed twice quickly: the second press is queued and executes after the first resolves, only if still legal; API failure: F4; hand reaches 21: auto-stand then focus moves to next hand's first action or the Deal control.
- **Success criterion:** Within 100 ms of pressing Hit the control shows pressed state; exactly one card is added; the live region announces the card and new total once; with 21 the hand ends without further input.
- **Handoffs:** UI: overlap layout up to 11 cards per hand without horizontal page scroll at 320 px. Frontend: debounce/queue. QA: unit and e2e on 21 and bust.

## MI-04 Stand

- **Name:** Stand
- **Purpose:** The player feels in control of ending their turn; the game shows it understood.
- **Trigger:** Stand button, key `S`.
- **Rules:** Active hand ends. If more hands remain, the next hand becomes active; otherwise the dealer turn begins (MI-02).
- **Feedback:** Pressed state; the hand gets a text tag "Stand {total}" (not color only); active-hand outline moves to the next hand over 200 ms.
- **Timing targets:** press 80 ms; tag-in 150 ms; active-hand move 200 ms.
- **Loops and modes:** none. Fast x0.5.
- **Reduced-motion variant:** tag and outline change instantly.
- **Accessibility:** `SR-12`; if another hand is next, `SR-21` ("Playing hand 2 of 3.") follows in the same queue. Focus remains on the action bar (first enabled action of the next hand) or moves to Deal again after the result.
- **Edge cases:** Stand is never disabled during the player's turn. Accidental Stand has no undo; a single clearly labeled button with total shown nearby is the mitigation.
- **Success criterion:** Stand ends exactly the active hand, never another; the live region says which total was stood on; the next hand or the dealer starts within 500 ms in Normal [planning target].
- **Handoffs:** UI: tag styles. Frontend: state transition. QA: split-hand ordering.

## MI-05 Double (with optional confirm)

- **Name:** Double
- **Purpose:** The player understands the cost before committing: "bet 20 more, one card, then done." Avoids accidental doubles.
- **Trigger:** Double button, key `D`.
- **Rules:**
  1. Enabled only with exactly 2 cards, not on split aces, and bankroll >= hand bet (also allowed after a split). Otherwise aria-disabled with a reason (`DIS-DOUBLE-CARDS`, `DIS-DOUBLE-ACES`, `DIS-DOUBLE-FUNDS`).
  2. The button label always states the cost: "Double (+20)". The cost is in the accessible name too.
  3. **Default (confirm OFF):** one activation doubles at once. Safe because the cost is in the label and the action is a clear, frequent blackjack move.
  4. **Optional "Confirm Double and Split" [recommendation; first draft may omit the setting, the spec is here so the structure supports it]:**
     - Pointer/touch: **hold-to-confirm**, hold 600 ms. Text "Keep holding to double" shows while held; release early cancels with no effect.
     - Keyboard and switch users: **two-step**: first activation changes the button to "Confirm double (+20)" with "Cancel" beside it; Enter confirms; Esc cancels. (Holding a key is not required.)
  5. On execute: an extra bet equal to the hand's bet is taken from the bankroll; bet chips on the spot visually double; one card is drawn (rotated 90 degrees is optional UI flourish, not required); the hand ends automatically.
- **Feedback:** chip stack grows with chip-fly 200 ms; card-flight 280 ms; tag "Doubled".
- **Timing targets:** hold 600 ms (kept equal in Fast mode, for safety).
- **Loops and modes:** first appearance shows the one-time inline help `HELP-TIP-DOUBLE`.
- **Reduced-motion variant:** chips and card appear instantly; hold fill is not animated (text only plus a stepped indicator at 0%, 50%, 100% is allowed); the hold duration is unchanged.
- **Accessibility:** `SR-13` on execute. The hold interaction must have the two-step keyboard path and be operable by single pointer without path dragging (WCAG 2.5.1, 2.5.7). Target at least 44x44 px. Reason text visible, not tooltip-only (1.4.13).
- **Edge cases:** bankroll becomes exactly 0 after doubling is allowed; release outside the button cancels; API failure: F4 keeps the doubled bet; when pressing Double twice quickly only one double is executed.
- **Success criterion:** Double never executes with more than 2 cards or on split aces; the bet on the hand exactly doubles; exactly one card is drawn and the hand ends; with confirm ON, a hold shorter than 600 ms never executes; the accessible name contains the cost.
- **Handoffs:** UI: hold visual and disabled-reason style. Frontend: pointer-up/leave/cancel handling; Game Logic: legality. QA: AC-F2b, AC-F2e.

## MI-06 Chip add, remove, clear, and bet confirm

- **Name:** Bet building
- **Purpose:** "My bet is exactly X, and I can change it until I press Deal."
- **Trigger:** chip buttons 10/50/100/500 (tap, Enter/Space, keys `1` to `4`); remove last chip (tap the bet spot, key `Backspace`); Clear (button, key `C`).
- **Rules:** Adding increases the bet by that chip's value, if it is affordable (bet + chip <= bankroll); unaffordable chips are aria-disabled with `DIS-CHIP-FUNDS`. Remove takes off the most recently added chip value. Clear sets the bet to 0 (Deal then aria-disabled with `DIS-DEAL-BET`). **Bet confirm = pressing Deal** (no extra dialog; the bet total is always visible next to Deal: "Deal 50"). The bet carries over after a round and is never auto-raised. Bets lock at Deal.
- **Feedback:** a chip visually flies from the tray to the bet spot (chip-fly 200 ms); the bet total updates in 150 ms; removal reverses; Clear scatters out in 200 ms.
- **Timing targets:** as above; feedback within 100 ms.
- **Loops and modes:** long-press on a chip does not repeat (avoids runaway bets). Fast x0.5.
- **Reduced-motion variant:** chip stack changes instantly; total text updates instantly.
- **Accessibility:** chip buttons named "Add 50 chips". Bet total in a text element near the chip tray (not only in a graphic). `SR-01` (add), `SR-02` (remove), `SR-03` (clear), debounced 400 ms so rapid taps announce only the final bet. Touch targets at least 48x48 px with at least 8 px spacing. No dragging required (WCAG 2.5.7); if UI adds drag, the tap path remains.
- **Maximum bet (revised 2026-12-01, decision D2):** a chip is never disabled because of the maximum. If `bet + chip > maxBet` and the bankroll covers `maxBet`, the bet becomes `maxBet` (rounded down to the bet unit and the bankroll), the helper shows `BET-MAX-SET` and `SR-05` announces it. If the bet is already `maxBet`, the helper shows `BET-AT-MAX` and `SR-05b` announces it. The bet never exceeds what the player's tap asked for. A persistent plain line `BET-RANGE` ("Bets: 10 to 500 chips.") replaces the old "Bets are limited to 500 chips." line. Chips stay disabled only for insufficient funds (`DIS-CHIP-FUNDS`) or while dealing.
- **Compact bet view in play (decision D1):** the chip tray is hidden during play and a compact "Total bet: N chips" (`BET-TOTAL`, sum of all hand bets) is shown. This deviates from S1b "disabled chips" and is accepted with conditions (see review.md D1).
- **Edge cases:** bankroll 30 and bet 20: the 50 chip is disabled with the reason; bet must stay a multiple of 10 (guaranteed by chip values); Clear during betting only; chips ignored while dealing.
- **Success criterion:** after any sequence of chip actions the displayed bet equals the sum of chips on the spot and is a multiple of 10; no chip makes the bet exceed the bankroll; one announcement per burst of taps.
- **Handoffs:** UI: chip art with numerals (not color alone). Frontend: debounce announce. QA: boundary tests at bankroll 10, 30, 1000.

## MI-07 Split

- **Name:** Split
- **Purpose:** The player sees one pair become two hands and knows which hand they are playing.
- **Trigger:** Split button, key `P`.
- **Rules:**
  1. Enabled with a pair of the same value on the active hand, fewer than 4 hands, and bankroll >= hand bet (reasons: `DIS-SPLIT-PAIR`, `DIS-SPLIT-MAX`, `DIS-SPLIT-FUNDS`). The label shows the cost: "Split (+10)".
  2. A second bet equal to the first is taken. The two cards separate into two hands; each receives one new card, dealt first hand then second.
  3. Split aces: each gets one card and both hands end immediately (no hit, double, or re-split).
  4. Otherwise play proceeds hand by hand left to right; re-splitting allowed up to 4 hands; double after split allowed.
  5. A 21 on a split hand is a plain 21 [assumption].
  6. Optional confirm: same as MI-05 when that setting exists.
- **Feedback:** the second card of the pair slides to a new hand slot (300 ms); the other hands shift to make room (200 ms); bet chips duplicate; the active hand has an outline plus a text label "Hand 1 of 2".
- **Timing targets:** slide 300 ms; reflow 200 ms; two new cards 280 ms each with 140 ms stagger.
- **Loops and modes:** first appearance shows `HELP-TIP-SPLIT` once. Fast x0.5.
- **Reduced-motion variant:** hands appear in their new positions at once; the label and outline update instantly.
- **Accessibility:** `SR-20` ("Split. Hand 1: {card}, total {t}. Hand 2: {card}, total {t}.") then `SR-21`. Hands are a labeled group each ("Hand 2 of 3, total 14"). At 320 px width hands wrap in a grid (no horizontal scroll) with overlapped cards. Focus stays on the action bar.
- **Edge cases:** split aces auto-complete; API failure mid-split: F4 (cards already dealt stay); splitting 10-value cards of different ranks (K and Q) depends on rules confirmation (open question Q1); the fifth hand is never possible.
- **Success criterion:** after Split the number of hands increases by 1, total bets increase by exactly one hand bet, each new hand has 2 cards, and the active hand label matches the hand being played; split aces end both hands without input.
- **Handoffs:** UI: multi-hand layouts for 2 to 4 hands at 320, 768, 1280 px. Frontend: hand-ordered state machine. Game Logic: legality and ace rule. QA: AC-F2c, AC-F2d.

## MI-08 to MI-12 Result states

Common rules: a result is a text tag per hand plus (for one hand) a banner line. It appears when the dealer sequence ends. It stays until the player presses Deal or changes the bet (no auto-dismiss). Wins and losses use the same size, position, and timing (ethics E5). No confetti, no sound, no streak display, no "so close" copy. Symbol and wording differ (check, cross, equals), never color alone.

| ID | State | Visual | Text (ID) | Specific timing |
|---|---|---|---|---|
| MI-08 | Win | Tag with check icon; chips slide from the dealer side to the bet spot, then both to the bankroll | RES-WIN, RES-WIN-DBUST | result-in 200 ms; payout-slide 400 ms |
| MI-09 | Lose | Tag with cross icon; bet chips fade away | RES-LOSE | result-in 200 ms; chips fade 250 ms |
| MI-10 | Push | Tag with equals icon; bet returns to the bankroll; header delta chip reads `RES-DELTA-EVEN` ("No change", equals icon, neutral) for the same duration as other deltas (decision D3) | RES-PUSH | result-in 200 ms; payout-slide 300 ms |
| MI-11 | Bust | Hand dims to 70% contrast-safe opacity (text stays at 4.5:1); tag "Bust {total}" with a stop icon appears on the hand immediately when the bust occurs (before the dealer sequence) | RES-BUST | tag-in 150 ms; no shake |
| MI-12 | Blackjack | Tag "Blackjack" with a star icon; a single soft highlight sweep or outline once; 3:2 payout | RES-BJ | blackjack-highlight 600 ms, once |

- **Purpose:** The player knows exactly what happened and why, with equal dignity for wins and losses.
- **Trigger:** system, after the last hand ends (bust tags fire at the moment of bust).
- **Rules:** per hand results; with 2 or more hands also a net line (RES-NET-*). Then the bankroll count-up (MI-13). Then the Deal control gets focus labeled "Deal again".
- **Loops and modes:** one time per round. Fast x0.5.
- **Reduced-motion variant:** tags appear instantly; chips not animated; the blackjack highlight is a static outline and a text tag.
- **Accessibility:** `SR-17` to `SR-19` (single combined message per round with outcome, amount, and bankroll). Tags have text and icon, 4.5:1 contrast on the worst glass background. Dimmed hands stay readable (not below 4.5:1 for text).
- **Edge cases:** dealer blackjack on the upcard ends the round before player turn, with a reveal (MI-02) and result; mixed outcomes on split hands show per-hand tags and the net line; push on a 21 vs 21.
- **Success criterion:** For each of the 5 outcomes, the correct tag text, amount, and bankroll change show; the live region announces once; no result element animates in Reduced mode; wins and losses share the same animation timing and size (QA compares).
- **Handoffs:** UI: tag and icon set. Frontend: derive from settle(). QA: table-driven test of all outcomes including 3:2 and split nets.

## MI-13 Bankroll change (count-up)

- **Name:** Bankroll count-up
- **Purpose:** The player sees the balance change by the right amount without drama.
- **Trigger:** settlement, reset, and bet deduction at Deal.
- **Rules:** Deduction at Deal: the number updates at once (no count-down). Payout: after result tags, the number counts from old to new value. The bankroll is always shown in text with unit "chips". The final value is the source of truth; an interruption (new Deal) jumps to the final value immediately.
- **Feedback:** number rolls with ease-out; a small delta text "+20" or "-10" sits beside it for the same duration as the result stays (not a timed fade).
- **Timing targets:** 600 ms normal, 300 fast, 0 reduced. Delta text stays until the next Deal.
- **Reduced-motion variant:** final value appears instantly with the delta text.
- **Accessibility:** the animated number is `aria-hidden` while counting; a visually hidden static element holds the final value and is what the live region and screen readers read (`SR-17` to `SR-19` include it). Never announce intermediate values. Delta is text, not color-only; loss and gain use different sign and icon.
- **Edge cases:** large jump (500 to 1500): same 600 ms; interrupted by Deal; reset to 1000.
- **Success criterion:** after settlement the displayed bankroll equals previous bankroll plus net result; the accessible value never shows an intermediate number; with Reduced the final value is present within one frame of the result.
- **Handoffs:** UI: number typography with tabular figures (avoids jitter). Frontend: animation clean-up on unmount/interrupt. QA: assert final value and absence of intermediate announcements.

## MI-14 Shuffle and new-shoe notice

- **Name:** New shoe
- **Purpose:** The player knows the cards were reshuffled, which keeps the game honest.
- **Trigger:** after a round ends with 25% or less of the shoe remaining, and at first start or fallback switch.
- **Rules:** After results are shown, the shoe is replaced: "Shuffling a new shoe." status appears and Deal is aria-disabled with `DIS-DEAL-SHUFFLE` until ready. A quick shuffle graphic runs. Then "New shoe ready." replaces the status (kept as text until the next Deal). Chips can still be adjusted during this time. If the service is slow, the same pattern as MI-16 applies.
- **Feedback:** simple fan-and-riffle graphic near the shoe (900 ms) plus the status text.
- **Timing targets:** 900 ms normal, 450 fast, 0 reduced (text only). Real duration may be longer if the network is slower.
- **Reduced-motion variant:** text only.
- **Accessibility:** `SR-25` at start, `SR-26` when ready (polite, queued after the result message). The Deal button keeps focus; its reason is exposed.
- **Edge cases:** shuffle during a result still being read: it starts only after the result and count-up finish; API failure here goes to F4 and uses a local shoe.
- **Success criterion:** whenever remaining <= 25% at the end of a round, the next Deal is preceded by the new-shoe status; Deal cannot start a hand from the old shoe.
- **Handoffs:** UI: shoe graphic. Frontend: shoe lifecycle. QA: simulated penetration test.

## MI-15 Settings toggle

- **Name:** Settings switch
- **Purpose:** "My change took effect now, and I can see which state it is in."
- **Trigger:** switch click, tap, Space, Enter (switch role).
- **Rules:** Applies immediately and persists. Reduce effects: motion and blur change straight away. Fast mode: later animations shorter (no demo needed). Show strategy hints: hint line shows or hides. Keyboard shortcuts: single-key shortcuts enable or disable at once.
- **Feedback:** thumb slides 150 ms; the state is also a text "On" or "Off" next to the switch (not color alone); helper text visible under each label.
- **Timing targets:** 150 ms; Reduced 0.
- **Reduced-motion variant:** thumb jumps.
- **Accessibility:** `role="switch"` with `aria-checked`; label plus helper via `aria-describedby`; `SR-40` ("{Setting} on." or "{Setting} off.") through the live region. Target at least 44 px tall. Focus stays on the switch.
- **Edge cases:** OS reduced-motion on and Reduce effects off: helper text says "Your device also asks for less motion, so motion stays reduced." (SET-REDUCE-OS). Turning shortcuts off removes shortcut hints from button labels.
- **Success criterion:** each switch changes behavior without reload, persists after reload, and its on/off state is exposed as text and as `aria-checked`.
- **Handoffs:** UI: switch with text state. Frontend: settings store plus CSS class on root. QA: toggle and reload tests; AC-F6.

## MI-16 Loading and dealing indicator

- **Name:** Loading / dealing
- **Purpose:** Short waits feel instant; longer waits feel calm, not broken.
- **Trigger:** a draw or shuffle request in flight.
- **Rules:** under 300 ms: no indicator. From 300 ms: status text "Dealing..." in the status area, with a small non-looping-intensity spinner or three static-to-stepped dots (UI choice; Reduced uses text only). From 3 s: text changes to "Still dealing..." (no alarm). At 5 s: retry once quietly; second failure: F4 fallback.
- **Feedback:** subtle; table remains visible; no full-screen block; no blur overlay.
- **Timing targets:** 300 ms threshold, 3 s, 5 s timeout, 1 s retry delay.
- **Reduced-motion variant:** no spinner; text only.
- **Accessibility:** `SR-28` ("Dealing...") announced once if the wait passes 300 ms; "Still dealing..." `SR-29` once at 3 s; never repeated.
- **Edge cases:** response arrives right at 300 ms (no flicker: the indicator has a 400 ms minimum display once shown); Fast mode does not change thresholds.
- **Success criterion:** with the API delayed by 1 s, "Dealing..." shows once; with the API delayed by 100 ms, nothing shows; after 5 s plus one retry failure the fallback notice appears.
- **Handoffs:** UI: indicator style. Frontend: timers, minimum display. QA: network-throttle tests.

## MI-17 API fallback notice

- **Name:** API fallback
- **Purpose:** The player is reassured that the game continues, honestly and calmly.
- **Trigger:** F4 reaches the second failure, or the deck id is invalid, or offline.
- **Rules:** The game continues on the local shoe. A notice appears once per session (per kind): "Couldn't reach the card service. Playing with a local deck." A "Local deck" chip with icon stays visible near the bankroll. The notice has a Dismiss button and stays until dismissed or the next Deal (then it collapses into the chip). No blame, no alarm, no red error styling; neutral informational style with an icon.
- **Feedback:** notice-in 250 ms fade and 8 px rise; chip appears without animation.
- **Timing targets:** 250 ms normal; 0 to 100 ms reduced.
- **Reduced-motion variant:** instant.
- **Accessibility:** `SR-31` via polite live region (not `role=alert`; no player action is required). Dismiss button at least 44x44 px; focus is not moved to the notice. Chip has text, not color alone.
- **Edge cases:** repeated failures do not re-announce; the service returning at the next shoe is silent except `ERR-06` once; mid-round fallback must not duplicate cards.
- **Success criterion:** with the API blocked, exactly one `ERR-01` notice and one live-region message appear per session; play continues; the bet is preserved; the chip stays until the service is used again.
- **Handoffs:** UI: neutral info style. Frontend: fallback state and local shoe excluding in-play cards. QA: AC-F4a, AC-F4b.

## MI-18 Coach mark (onboarding)

- **Name:** Coach marks
- **Purpose:** Orient a new player in three steps without lecturing.
- **Trigger:** "Show me around" in Welcome; "Replay tour" in Rules or Settings.
- **Rules:** non-modal popover anchored to a real control with an arrow; text from `COACH-01..03`; "1 of 3" counter; Next, Skip tour. Never auto-advances; no time limit. Shown once.
- **Feedback:** popover fades in 200 ms; the anchored control gets a visible outline.
- **Timing targets:** 200 ms; Reduced 0.
- **Reduced-motion variant:** instant.
- **Accessibility:** `role="dialog"` non-modal with an accessible name ("Tour, step 1 of 3"); focus moves to Next on open; Esc skips; focus returns to the Deal button at the end; the popover never covers its anchor or the focused control (WCAG 2.4.11); `SR-41` announces the step text when it opens.
- **Edge cases:** viewport 320 px: popover docks above the action area; resize and rotate keep the anchor; keyboard-shortcut keys do not trigger game actions during a coach step.
- **Success criterion:** the tour has exactly 3 steps, can be skipped with one action at any step, and never reappears after Done or Skip unless replayed.
- **Handoffs:** UI: popover and arrow. Frontend: step state, focus handling. QA: AC-F1c.

---

## Acceptance summary for QA (micro-interactions)

1. Pressed-state feedback within 100 ms on every control [planning target].
2. No animation in Reduced mode other than fades of 100 ms or less.
3. Same action sequence in Normal and Fast produces the same states and live-region messages.
4. Every sequence ends with keyboard focus on a logical control.
5. No flashing above 3 per second.
6. No notice or result disappears without player action.
