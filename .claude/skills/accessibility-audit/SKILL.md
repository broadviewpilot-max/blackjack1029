---
name: accessibility-audit
description: Audit the game against WCAG 2.2 AA with automated and manual checks, including contrast over glass, keyboard play, screen-reader announcements, and reduced motion. Use before any release gate or when accessibility is in question.
---

# Accessibility audit

## Automated
axe-core (via Playwright or the test runner) on every screen and state: betting, dealing, player turn, dealer turn, result, error, fallback, settings, onboarding. Fix or log every violation with severity.

## Manual checklist
- [ ] **Keyboard only:** complete a round; focus order logical; focus visible on glass; no traps.
- [ ] **Screen reader** (VoiceOver and/or NVDA): hands, totals, dealer card, results announced once and in order; buttons named.
- [ ] **Contrast:** measure text and controls against the **worst-case background behind glass** (light and dark card art, animated backgrounds). Text ≥ 4.5:1; large text and UI components ≥ 3:1.
- [ ] **Color independence:** suits, wins/losses not conveyed by color alone.
- [ ] **Reduced motion:** with `prefers-reduced-motion: reduce`, no essential info lost; no large motion.
- [ ] **Reduced transparency / reduce-effects toggle:** glass falls back to a solid, readable surface.
- [ ] **Zoom and reflow:** 200% text, 320 px width, no horizontal scroll.
- [ ] **Targets:** primary controls at least 44×44 CSS px; none smaller than 24×24.
- [ ] **Timing:** no timed actions that can't be extended.
- [ ] **Sound:** off by default; captions or visual equivalents for any sound cue.

## Report format
Per finding: location, WCAG criterion, severity (blocker/major/minor), evidence, suggested fix, owner agent. Separate **found**, **fixed**, and **not tested** (with reasons).

## Limits
Automated tools catch only part of the issues. State what was manual vs. automated, and don't claim "WCAG compliant"; claim "audited against these checks".
