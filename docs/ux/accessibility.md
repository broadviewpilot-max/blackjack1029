# Accessibility requirements (WCAG 2.2 AA)

Owner: Marcus Adeyemi (UX owns the requirement). Frontend implements; QA audits (skill `accessibility-audit`). **Mandatory; UI cannot waive any item.** Known gaps are listed in section 9; do not claim full conformance without an audit.

Labels: **[planning target]**, **[assumption]**, **[recommendation]**, **[verify]**.

## 1. Requirements by WCAG 2.2 criterion

| Ref | Level | Requirement for this game | Test |
|---|---|---|---|
| 1.1.1 Non-text content | A | Cards, chips, icons have text alternatives. Cards: name such as "King of spades". Hole card: "Face-down card". Decorative glass/background: `aria-hidden` or empty alt. | Screen reader pass |
| 1.3.1 Info and relationships | A | Semantic landmarks: header, main, status region. Hands are labeled groups ("Dealer", "Your hand", "Hand 2 of 3"). Settings are `role=switch`. Dialogs use `role=dialog`/`aria-modal`. | Inspect accessibility tree |
| 1.3.4 Orientation | AA | Works in portrait and landscape. | Rotate |
| 1.3.5 Identify input purpose | AA | No personal input fields exist. n/a | |
| 1.4.1 Use of color | A | Suits show symbol plus name text; results use icon plus word; disabled and active states have text or shape cues; "Local deck" is a text chip. | Grayscale and color-blind simulation |
| 1.4.3 Contrast (min) | AA | Text 4.5:1 (large 3:1) against the **worst-case** background behind any glass surface, measured with the backdrop at its lightest and darkest. Suit glyphs on cards 4.5:1. | Contrast tool at both extremes |
| 1.4.4 Resize text | AA | 200% zoom with no loss of content or function. | Zoom |
| 1.4.10 Reflow | AA | No two-dimensional scrolling at 320 CSS px wide (400% zoom of 1280). Four split hands wrap in a grid with overlapped cards. | 320 px viewport |
| 1.4.11 Non-text contrast | AA | Focus rings, chip edges, switch tracks, hand outlines, and icons at least 3:1 against adjacent colors. | Contrast tool |
| 1.4.12 Text spacing | AA | No clipping when line, paragraph, letter, and word spacing are increased. | Bookmarklet |
| 1.4.13 Content on hover/focus | AA | Reasons and tooltips are dismissible (Esc), hoverable, persistent; critical reasons are not tooltip-only (visible text near the action bar). | Hover and focus |
| 2.1.1 Keyboard | A | Every function by keyboard (section 3). | Keyboard-only run |
| 2.1.2 No keyboard trap | A | Modal dialogs trap focus legitimately and release on Esc/Close. Coach marks never trap. | Tab test |
| 2.1.4 Character key shortcuts | A | Single-key shortcuts (H, S, D, P, C, R, 1-4, ?, ,) can be turned off in Settings; active only when focus is not in a text field and no modifier key is held; do not fire inside dialogs except Esc. | Toggle test |
| 2.2.1 Timing adjustable | A | No time limits on any decision. Notices and results never auto-dismiss. | Wait test |
| 2.2.2 Pause, stop, hide | A | No auto-moving content lasting more than 5 s; no looping animation. | Observe |
| 2.3.1 Three flashes | A | No flashing at all. | Observe |
| 2.4.1 Bypass blocks | A | "Skip to table" link first in the tab order. | Tab |
| 2.4.3 Focus order | A | Logical order (section 4). | Tab |
| 2.4.6 Headings and labels | AA | Headings in dialogs; button labels state the action and cost. | Review |
| 2.4.7 Focus visible | AA | Visible focus on all controls, at least 3:1, not removed by glass effects. | Visual |
| 2.4.11 Focus not obscured (min) | AA | A sticky action bar, notices, or coach popovers never fully cover a focused control. | Scroll and focus test at 320 px |
| 2.5.1 Pointer gestures | A | No multi-point or path gestures. | Review |
| 2.5.2 Pointer cancellation | A | Activation on pointer-up; hold-to-confirm cancels on release or leave. | Pointer test |
| 2.5.3 Label in name | A | Visible label text is in the accessible name ("Double (+20)" contains "Double"). | Inspect |
| 2.5.7 Dragging movements | AA | No drag required (chips tap or key). | Review |
| 2.5.8 Target size (min) | AA | At least 24x24 CSS px for all; primary controls (chips, action buttons, Deal, switches) at least 44x44 [planning target]. | Measure |
| 3.1.1 Language of page | A | `lang="en"`. | Inspect |
| 3.2.1 / 3.2.2 On focus/input | A | No context change on focus or toggle; toggles apply in place. | Review |
| 3.2.3 / 3.2.4 Consistent navigation and identification | AA | Header buttons (Help, Settings) and action-bar positions never move. | Review |
| 3.2.6 Consistent help | A | Help (?) is in the same header position on every state. | Review |
| 3.3.1 / 3.3.3 Error identification and suggestion | A/AA | Every message says what happened and what to do (microcopy ERR, DIS). | Review |
| 3.3.4 Error prevention | AA | No legal or financial commitment; hold/confirm option for Double and Split. | Review |
| 4.1.2 Name, role, value | A | Native `button`, `role=switch` with `aria-checked`, dialogs named. Disabled game actions use `aria-disabled`. | Accessibility tree |
| 4.1.3 Status messages | AA | Live region (section 6). | Screen reader |

Also: respect `prefers-reduced-motion` and `prefers-contrast`; support Windows forced-colors mode (outlines and icons must survive); `prefers-reduced-transparency` has limited support **[verify]**, so the in-app "Reduce effects" is the dependable path. Text minimum size [planning target]: 16 px body, 14 px caption at normal zoom. Readable in bright light: avoid light-gray-on-glass text.

## 2. Names, roles, and descriptions for key controls

| Control | Accessible name | Role/state notes |
|---|---|---|
| Header badge | "Play money only" | Visible text, not a button |
| Bankroll | "Bankroll: 1,000 chips" | In the header; static text, updated at final value |
| Chip | "Add 50 chips" | Button; aria-disabled if unaffordable with `aria-describedby` reason |
| Bet spot | "Bet: 50 chips. Remove last chip." | Button when removable |
| Clear | "Clear bet" | Button |
| Deal | "Deal 50" or "Deal again, bet 50" | Button; aria-disabled with reason |
| Hit / Stand | "Hit" / "Stand" | Visible label equals name |
| Double | "Double, adds 20 chips" (visible "Double (+20)") | aria-disabled with reason |
| Split | "Split, adds 10 chips" (visible "Split (+10)") | aria-disabled with reason |
| Card | "{Rank} of {suit}" e.g. "Queen of hearts"; hole card "Face-down card" | `role=img` inside a labeled hand group |
| Hand group | "Your hand, total 17" / "Hand 2 of 3, total 14, active" / "Dealer, showing 10" | `role=group`; total text visible |
| Switch | "Reduce effects" with helper text | `role=switch`, `aria-checked` |
| Help / Settings | "Rules and help" / "Settings" | Buttons in the header |

Totals wording: soft totals read as "soft 18" in text and speech; hard totals "17". Aces in names: "Ace of spades".

## 3. Keyboard map

All shortcuts are single keys, case-insensitive, active only on the table when no dialog is open, no coach step is open, no text field is focused, and no Ctrl/Alt/Meta modifier is down. They can all be turned off (Settings > Keyboard shortcuts). Every function is also reachable by Tab and Enter/Space.

| Key | Action | Available when | Notes |
|---|---|---|---|
| Tab / Shift+Tab | Move focus | always | Order in section 4 |
| Enter or Space | Activate focused control | always | Native button behavior |
| Enter (focus on table, not on a control) | Deal / Deal again | Betting or result state | Same legality as the Deal button |
| 1 | Add 10-chip | Betting | Aria-disabled if unaffordable |
| 2 | Add 50-chip | Betting | |
| 3 | Add 100-chip | Betting | |
| 4 | Add 500-chip | Betting | |
| Backspace | Remove last chip | Betting | |
| C | Clear bet | Betting | |
| R | Repeat last bet | Result / betting | Sets the bet to the previous round's total bet if affordable |
| H | Hit | Player turn | |
| S | Stand | Player turn | |
| D | Double | Player turn | With confirm option: first press opens confirm, Enter confirms, Esc cancels |
| P | Split | Player turn | Same as Double |
| ? (Shift+/) | Open Rules and help | Any time | `F1` is deliberately not used (browser conflict) |
| , (comma) | Open Settings | Any time | |
| Esc | Close the topmost overlay or cancel a confirm; skip coach | Overlay open | Always works even if shortcuts are off |

When shortcuts are on, the shortcut letter is shown as small text on the button (for example "Hit H"); the accessible name stays "Hit" with `aria-keyshortcuts="H"`. When off, hints are hidden and `aria-keyshortcuts` removed.

If a shortcut is illegal (for example D with 3 cards), nothing executes and the reason is announced (`SR-30`).

Dialogs: opening moves focus to the first control (or the dialog heading if long content); Tab cycles inside; Esc and a Close button exit; focus returns to the opener.

## 4. Focus order and focus management

Initial tab order on the table:

1. "Skip to table" link (visible on focus)
2. Header: Rules and help, Settings (the badge and bankroll are text, readable by browse mode; they are not tab stops)
3. Status area: Dismiss buttons of any open notice
4. Dealer area and player hands (no tab stops; hands are readable groups)
5. Chip tray: 10, 50, 100, 500, then Remove last chip (bet spot), Clear
6. Action area: Deal (betting) or Hit, Stand, Double, Split (player turn)

Focus rules:
- After Deal: focus moves to Hit, or Stand if Hit is not available.
- When an action becomes unavailable while focused, it stays focused and becomes aria-disabled (never `disabled`), so focus is not lost.
- After a hand ends and the next hand starts: focus stays on the same action button (first enabled one if that is aria-disabled with a reason, it is still focusable).
- After the round result: focus moves to Deal again (or to Reset bankroll in S6). Result text is announced before this move; do not move focus until the announcement is queued.
- After Reset bankroll: focus on Deal.
- Overlays return focus to the control that opened them; if it no longer exists, to Deal.
- Coach marks: focus on Next; at the end focus on Deal.
- Dismissing a notice moves focus to the next focusable control in order, or Deal.
- Focus is never moved by a timer.

## 5. Visual and motion requirements (tied to microinteractions)

- Reduced mode (OS reduced motion or "Reduce effects") per `/home/user/blackjack1029/docs/ux/microinteractions.md` section 0.
- Fast mode must not remove any information.
- Contrast pairs must be verified by UI against a gradient or image background at the lightest and darkest points; if the glass cannot achieve 4.5:1, UI must add a solid scrim. Not negotiable.
- Palette must be color-blind-safe: results never rely on red versus green; suits differ by shape. Red and black suits still carry the suit symbol and name.
- Dimmed (busted) hands keep text at 4.5:1.

## 6. Live region: announcements

**Implementation (Frontend):**
- One visually hidden `role="status"` (`aria-live="polite"`, `aria-atomic="true"`) region for all game announcements. Use `role="alert"` for nothing in the first draft (no urgent errors exist).
- One message per event; messages are queued and written one at a time with at least 300 ms between them (planning target); a queued message is never dropped, and duplicates (same ID within 1 s) are dropped.
- Announce at the moment of the state commit, not after the animation ends, so screen-reader users are not delayed. Fast and Reduced modes announce identically.
- Chip messages are debounced 400 ms (only the last one is spoken).
- Intermediate animated values (bankroll count-up) are never announced.
- `{card}` = "Queen of hearts"; lists use commas and "and" before the last item; `{total}` = "17" or "soft 18"; `{amount}` and `{bankroll}` formatted with a number formatter ("1,000"), unit "chips".

| ID | Fires when | Exact text |
|---|---|---|
| SR-01 | Chip added (debounced) | "Bet {bet} chips." |
| SR-02 | Chip removed (debounced) | "Chip removed. Bet {bet} chips." |
| SR-03 | Bet cleared | "Bet cleared." |
| SR-04 | Rebet (R key) | "Bet set to {bet} chips." |
| SR-05 | Chip tap raised the bet to the maximum (added 2026-12-01) | "Bet set to the maximum of {max} chips." |
| SR-05b | Chip tap while the bet is already at the maximum (added 2026-12-01) | "Your bet is already at the maximum of {max} chips." |
| SR-10 | After the initial deal, once all cards are committed | "Dealt. You have {card1} and {card2}, {total}. Dealer shows {upcard}." |
| SR-10b | Initial deal when the player has blackjack | "Dealt. You have {card1} and {card2}: blackjack. Dealer shows {upcard}." |
| SR-11 | Player Hit | "You drew {card}. {handLabel}Total {total}." (handLabel is "Hand 2. " only when split) |
| SR-11b | Hit reaches 21 | "You drew {card}. 21. Standing." |
| SR-12 | Player Stand (or auto-stand at 21) | "{handLabel}You stand on {total}." |
| SR-13 | Double executed | "Doubled. Bet is now {handBet} chips. You drew {card}. Total {total}." |
| SR-13b | Double ends in bust | "Doubled. You drew {card}. Bust at {total}." |
| SR-14 | Hole card revealed | "Dealer reveals {card}. Dealer has {total}." |
| SR-15 | Each dealer draw | "Dealer draws {card}. Dealer has {total}." |
| SR-16 | Dealer finishes | "Dealer stands on {total}." or "Dealer busts at {total}." |
| SR-16b | Dealer blackjack on reveal | "Dealer reveals {card}. Dealer has blackjack." |
| SR-17 | Round result, single hand (one combined message) | win: "You win {amount}. Bankroll {bankroll} chips." / lose: "Dealer has {dealerTotal}. You lose {amount}. Bankroll {bankroll} chips." / push: "Push. Your bet of {amount} chips is returned. Bankroll {bankroll} chips." (both blackjack: SR-17e, "Both have blackjack. Push. Your bet of {amount} chips is returned. Bankroll {bankroll} chips.") |
| SR-17b | Player blackjack result | "Blackjack. Pays 3 to 2. You win {amount}. Bankroll {bankroll} chips." |
| SR-17c | Player bust (at the moment of bust) | "Bust at {total}." (the final result message later states the loss) |
| SR-17d | Dealer busts, player wins | "Dealer busts at {total}. You win {amount}. Bankroll {bankroll} chips." |
| SR-18 | Round result, several hands | "Hand 1: {outcome}. Hand 2: {outcome}. Net: {net}. Bankroll {bankroll} chips." (outcome examples: "win 10", "lose 10", "push", "bust"; net: "you win 10", "you lose 10", "even") |
| SR-19 | Dealer blackjack, player has none | "Dealer has blackjack. You lose {amount}. Bankroll {bankroll} chips." |
| SR-20 | Split executed | "Split. Hand 1: {card1}, total {t1}. Hand 2: {card2}, total {t2}." (split aces: add " Aces get one card each.") |
| SR-21 | Active hand changes | "Playing hand {n} of {m}." |
| SR-25 | New shoe starts | "Shuffling a new shoe." |
| SR-26 | New shoe ready | "New shoe ready." |
| SR-27 | Bankroll reset | "Bankroll reset to 1,000 chips." |
| SR-28 | Slow request (over 300 ms) | "Dealing..." |
| SR-29 | Slow request (over 3 s) | "Still dealing..." |
| SR-30 | Player activates an aria-disabled action or presses an illegal shortcut | The reason string (see microcopy `DIS-*`), for example "Double is only available on your first two cards." |
| SR-31 | API fallback | "Couldn't reach the card service. Playing with a local deck." |
| SR-32 | Offline | "You're offline. Playing with a local deck." |
| SR-33 | Service back (next shoe) | "Card service is back. New shoe from the service." |
| SR-34 | Interrupted round restored | "Your last round was interrupted. Your bet was returned." |
| SR-35 | Welcome back | "Welcome back. Your bankroll is {bankroll} chips." |
| SR-36 | Empty bankroll | "You're out of chips. Reset your play-money bankroll to keep playing." |
| SR-37 | Storage unavailable | "Couldn't save your progress in this browser. You can keep playing." |
| SR-40 | Setting toggled | "{Setting} on." / "{Setting} off." |
| SR-41 | Coach step opens | "Tour, step {n} of 3. {step text}" |
| SR-42 | Strategy hint changes (only if hints are on, once per decision) | "Suggested: {action}." |

Order within a round (example, a win after Hit then Stand): SR-10, SR-11, SR-12, SR-14, SR-15 (each draw), SR-16, SR-17.

Rules for interleaving:
- Result messages (SR-17..19) come after the last dealer message.
- A shuffle message (SR-25) queues after the result message.
- Never speak a message for the same hand/state twice.
- Dialog opening and closing are announced by the dialog role, not the live region.

## 7. Screen-reader reading order check
A screen-reader user in browse mode reads: header (Play money only; Bankroll), status, Dealer (cards, total), Your hand(s), bet, controls. Hole card reads "Face-down card". Hand totals are text.

## 8. Test checklist for QA (acceptance)

| ID | Test |
|---|---|
| A-01 | Complete one full round by keyboard only, including a Double and a Split. |
| A-02 | Turn shortcuts off; letter keys do nothing; Tab and Enter still work. |
| A-03 | At 320 px width and 200% zoom, no horizontal scroll with 4 hands. |
| A-04 | All text and icons meet contrast on the lightest and darkest backdrop (list measured values). |
| A-05 | OS reduced motion on: no card movement, flip, count-up, or pulse. |
| A-06 | Screen reader (NVDA/VoiceOver [not run until tested]): each SR string in section 6 is spoken once, in order, for a round with a split. |
| A-07 | Focus is visible and never lost after Deal, after each action, after a result, and after closing a dialog. |
| A-08 | Targets: primary controls measured at least 44x44 px; all at least 24x24 px. |
| A-09 | Forced-colors mode: outlines, icons, and tags remain visible. |
| A-10 | No hover-only or color-only information anywhere (grayscale pass). |
| A-11 | No flashing; no animation loops. |
| A-12 | Disabled actions show a reason in text and announce it on activation. |

## 9. Known gaps and verifications needed
- Screen-reader behavior (VoiceOver, NVDA, TalkBack) is **not tested**: no build exists yet **[not run]**.
- Perceived pace of the live-region queue (300 ms spacing) is a **[planning target]** to tune with real use.
- `prefers-reduced-transparency` support in target browsers: **[verify]**.
- Glass contrast depends on UI's final palette; unverified.
- Local-storage use means no cookies; if analytics or a feedback form are added, a privacy statement update is required.
- Privacy wording (2026-12-01): the Settings note must not say "Nothing is sent anywhere". Card requests go to deckofcardsapi.com. Use `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3` in `/home/user/blackjack1029/docs/microcopy.md`.
