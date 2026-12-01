---
name: accessibility-implementation
description: Implement accessibility in the React card game: semantic markup, keyboard play, focus management, ARIA live announcements for deals and results, touch targets, color independence. Use when building or reviewing UI components against the UX accessibility requirements.
---

# Accessibility implementation

Target: **WCAG 2.2 AA** (requirements come from the UX Designer's `accessibility-requirements`).

## Structure and semantics
- Real `<button>`s for actions (Hit, Stand, Double, Split, Deal); never clickable `<div>`s.
- The table is a labeled region; hands are lists with text equivalents: "Your hand: 10 of hearts, 6 of clubs, total 16."
- Cards are images with meaningful `alt` text ("Queen of spades"); the hidden hole card has alt "Dealer's face-down card".
- Headings in order; a skip link if the layout grows.

## Keyboard
- All actions reachable with Tab/Shift+Tab; visible `:focus-visible` ring that works on glass (contrast ≥ 3:1 against both the glass and the background).
- Optional shortcuts (H/S/D/P) must be discoverable, can be turned off, and never fire while typing in a field.
- Disabled actions are `disabled` or `aria-disabled` with an explanation available, not just dimmed.

## Announcements
- One polite live region (`aria-live="polite"`, `role="status"`) updated in order: "Dealer shows 9 of diamonds. You have 18. Your move."
- Results are announced once; avoid duplicate announcements from animation callbacks.
- Don't move focus unexpectedly; after a round, move focus to the primary "Next hand" control.

## Visual
- Text contrast ≥ 4.5:1 (large text and UI components ≥ 3:1), checked over the worst-case background behind glass.
- Do not rely on color alone for suits, wins, or losses: pair with shape, text, or icon.
- Touch targets at least 24×24 CSS px (WCAG 2.2 minimum); aim for 44×44 for primary actions.
- Respect `prefers-reduced-motion`; offer an in-app reduce-effects toggle.
- Text resizes to 200% without loss of function; layout reflows at 320 px width.

## Tools (QA runs the audit)
axe-core in tests, keyboard-only walkthrough, screen-reader pass (VoiceOver/NVDA), contrast checks. Report what was **not** tested.
