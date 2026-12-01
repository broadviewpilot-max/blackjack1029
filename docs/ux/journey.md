# Player journey (first draft)

Owner: Marcus Adeyemi (UX). Status: draft v1, 2026-12-01.

**There is no user research.** Every segment, thought, emotion, and pain point below is an **[assumption]** to test. Nothing here is a finding, quote, or statistic. Numbers are **[planning target]** only.

## 1. Assumed segments [assumption]

| ID | Segment | Job to be done | Design consequence |
|---|---|---|---|
| P1 | Curious first-timer | "Let me try blackjack without risk and see how it works." | Play-money notice on first screen; skippable 3-step tour; rules one tap away. |
| P2 | Rules-learner | "Help me learn basic strategy and play better." | Optional strategy hints (off by default); legality reasons on disabled actions. |
| P3 | Casual returner | "A quick hand or two, smooth and pretty." | Saved bankroll, bet carried over, one-press Deal, Fast mode. |
| P4 | Evaluator (portfolio or demo viewer) | "See what this proof of concept can do." | Polished first 10 seconds; graceful API fallback; settings that show care (Reduce effects, keyboard play). |

Cross-cutting [assumption]: some players use keyboard only, a screen reader, a phone one-handed, or bright light outdoors. Accessibility is a requirement for all segments, not a segment.

## 2. Journey stages

Every cell is **[assumption]**. Owner = who acts on the opportunity.

### Stage 1 Arrive
| Field | Content |
|---|---|
| Goal | Understand "this is play-money blackjack" within seconds. |
| Actions | Load page; read header; see table. |
| Thoughts/emotions | "Is this real money?" (wary); "Looks nice" (curious). |
| Pain points | Unclear stakes; slow first paint; a wall of text. |
| Opportunities | "Play money only" badge always visible in the header; welcome card with two buttons. |
| Touchpoint | Welcome card (S2), header badge. |
| Owner | UX (copy, flow), UI (badge), Frontend. |

### Stage 2 Learn
| Field | Content |
|---|---|
| Goal | Know enough to make the first decision. |
| Actions | Choose "Show me around" or "Start playing"; open Rules (?) any time. |
| Thoughts/emotions | "I don't remember what soft means"; impatience with tutorials. |
| Pain points | Forced tutorials; jargon; help hidden. |
| Opportunities | 3-step coach (bet, actions, totals), skippable, shown once; split/double explained when first offered. |
| Touchpoint | Coach marks (S3), Rules overlay (S4). |
| Owner | UX, UI, Frontend. |

### Stage 3 First bet and deal
| Field | Content |
|---|---|
| Goal | Bet and deal with minimum effort. |
| Actions | Tap chips (or keep the pre-set 10); press Deal. |
| Thoughts/emotions | "How much can I bet?"; excitement. |
| Pain points | Unclear chip meaning; Deal disabled with no reason. |
| Opportunities | Default bet of 10 pre-set; bankroll and bet always visible; reason shown if Deal is disabled. |
| Touchpoint | Betting area (S1a). |
| Owner | UX, UI, Frontend. |

### Stage 4 Decide
| Field | Content |
|---|---|
| Goal | Pick Hit, Stand, Double, or Split with confidence. |
| Actions | Read totals; choose action; maybe consult hint. |
| Thoughts/emotions | Tension; fear of misclicking Double or Split. |
| Pain points | Misclick on irreversible actions; not knowing why an action is unavailable; hidden totals. |
| Opportunities | Totals shown as text ("Soft 18"); Double/Split labels state the extra bet; disabled actions explain why; optional confirm. |
| Touchpoint | Action bar (S1c). |
| Owner | UX, UI, Frontend, Game Logic (legality). |

### Stage 5 Resolve
| Field | Content |
|---|---|
| Goal | Understand what happened and what it cost or paid. |
| Actions | Watch dealer reveal; read result; see bankroll change; press Deal again. |
| Thoughts/emotions | Relief, disappointment, curiosity. |
| Pain points | Dealer sequence too slow for repeat players; result unclear on split hands; celebratory noise after a win and silence after a loss (feels manipulative). |
| Opportunities | Neutral, symmetric result presentation; Fast mode; per-hand results plus a net line; result stays until the player acts. |
| Touchpoint | Result banner, bankroll (S1d). |
| Owner | UX, UI, Frontend. |

### Stage 6 Pause or leave
| Field | Content |
|---|---|
| Goal | Stop whenever, with nothing lost. |
| Actions | Close tab. |
| Thoughts/emotions | "Can I just stop?" |
| Pain points | Exit prompts, guilt messaging, lost progress. |
| Opportunities | Bankroll saved after every round; no exit prompts; no "come back" nudges. |
| Touchpoint | None (silent save). |
| Owner | UX, Frontend. |

### Stage 7 Return
| Field | Content |
|---|---|
| Goal | Continue where they left off. |
| Actions | Reopen page. |
| Thoughts/emotions | "Is my balance still here?" |
| Pain points | Silent reset; stale shoe; interrupted round. |
| Opportunities | One calm line: "Welcome back. Your bankroll is 1,240 chips."; an interrupted round returns the bet [recommendation]. |
| Touchpoint | Notice area (S1e). |
| Owner | UX, Frontend. |

### Stage 8 Recover
| Field | Content |
|---|---|
| Goal | Keep playing despite trouble. |
| Actions | Read notice; continue. |
| Thoughts/emotions | Worry that the game is broken or unfair. |
| Pain points | Silent failures; alarming errors; losing a hand to a network fault. |
| Opportunities | Silent retry, then local-deck fallback with a calm notice; empty bankroll offers reset with no sales framing; offline works with a local deck. |
| Touchpoint | Notices (S1e), Empty bankroll panel (S6). |
| Owner | UX, Frontend, Game Logic. |

### Stage 9 Feedback
| Field | Content |
|---|---|
| Goal | Report a problem or idea. |
| Actions | Find feedback link. |
| Thoughts/emotions | "Who do I tell?" |
| Pain points | No channel. |
| Opportunities | **Deferred, not in first draft.** Open question for the Netlify Expert (Netlify Forms). |
| Touchpoint | none yet |
| Owner | UX, Netlify Expert |

## 3. Moments that matter [assumption]

1. **First three seconds:** "Play money only" must be seen before any chip is touched.
2. **First hand dealt:** cards arrive in order, totals are readable, the player knows what they can do next. The player should never wonder "is it my turn?"
3. **First Double or Split offer:** one-time plain explanation; the extra bet is stated before commitment.
4. **First bust:** neutral and factual ("Bust at 24."). No jab, no "so close!" teasing.
5. **Dealer reveal:** the pause before the hole card flips is the emotional peak; keep it short and the same every time (no variable-length suspense).
6. **Empty bankroll:** supportive, no pressure, no purchase language; reset is free and immediate.
7. **API failure mid-round:** the round finishes without loss, bet intact, one calm sentence.
8. **Return visit:** balance is where they left it.

## 4. Ethics checks (must pass before release)

| # | Check | Pass condition |
|---|---|---|
| E1 | Play-money clarity | Visible on first screen, in header at all times, in Rules, in Welcome. No "$", "cash out", "deposit", "buy chips", or "real" wagering words anywhere. Amounts use "chips". |
| E2 | No fake urgency | No timers on decisions; no countdowns; no "limited" anything. |
| E3 | No loss-chasing | No "double up to win it back", no "you're due", no bigger-bet suggestions after a loss. Bet carries over unchanged; it is never raised automatically. |
| E4 | Honest odds | Hints say "Suggested" and are labeled basic strategy for these rules; no win-probability claims unless computed by Game Logic. |
| E5 | No variable rewards | No streak counters, no bonus chips for playing more, no daily gifts. Result presentation is symmetric: wins and losses get the same size and tone of feedback, except blackjack gets one brief highlight. |
| E6 | No near-miss teasing | Never animate a "almost won" moment. |
| E7 | Easy exit | No exit prompts; no guilt copy; bankroll saved automatically. |
| E8 | Reset is free | Reset bankroll is always available in Settings and offered at 0 chips; no penalty copy. |
| E9 | Privacy | Bankroll, bet, settings, onboarding-seen flag, round in progress, and shoe/deck id are stored on this device only. Card requests go to deckofcardsapi.com and carry nothing about the player's bankroll or settings (the service can still see the device's network address, as any website can). Stated truthfully in Settings via `SET-STORAGE`, `SET-STORAGE-2`, `SET-STORAGE-3`; the earlier claim "Nothing is sent anywhere" was inaccurate and is withdrawn (2026-12-01). No analytics without approval. |
| E10 | Sound | Off in the first draft; none to disclose. |

## 5. Research plan (to run after the first draft ships; none done yet)

Method: skill `usability-testing-and-metrics`. All items **[planning target]** until approved.

| What to learn | How | Who |
|---|---|---|
| Can a first-timer bet, deal, and finish a round unaided? | Moderated think-aloud, 5 participants per segment is a rule-of-thumb starting point | UX with QA; participants from the user's network if approved |
| Is "play money only" noticed and believed? | Post-task question: "Is any real money involved?" | UX |
| Do disabled-action reasons and Double/Split labels prevent misclicks? | Observe errors on a scripted hand | UX, QA |
| Is the dealer sequence too slow or too fast? | Observe skips and Fast-mode use; ask | UX |
| Does the keyboard and screen-reader path work end to end? | Sessions with keyboard-only and screen-reader users if available | QA, UX |

Metrics (definitions only, **targets unset until a baseline exists**): first-round completion, time to first deal, interactions to first deal, API errors per 100 rounds, fallback rate, help opens per session. No analytics are implemented without user approval; early numbers come from moderated sessions.

Evidence labels for findings: **observed** (real session evidence) or **hypothesis**.

## 6. Heuristic review (do first; no users needed) [recommendation]
Before any user test, UX reviews the built table against Nielsen's 10 heuristics and logs: finding, severity, location, fix. Template: `ID | heuristic | location | finding | severity (1-4) | fix | status`.
