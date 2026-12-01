---
name: accessibility-requirements
description: Define the accessibility requirements for a card game: WCAG 2.2 AA targets, keyboard and screen-reader behavior, color independence, motion and transparency preferences, touch targets, and readability. Use when writing requirements that UI, Frontend, and QA must meet.
---

# Accessibility requirements (UX owns the requirement; Frontend implements; QA audits)

Target: **WCAG 2.2 level AA** as the baseline. Mandatory; UI cannot waive them.

## Requirements
**Perceivable**
- Text contrast ≥ 4.5:1; large text and UI parts ≥ 3:1, measured on the worst-case background behind any glass surface.
- Nothing conveyed by color alone: suits, wins, losses, disabled states have text/shape/icon support.
- Card images have text alternatives; the hidden card is described as face-down.
- Text can be resized to 200% and content reflows at 320 px wide.

**Operable**
- Full keyboard play; visible focus on all controls; no keyboard traps.
- Touch targets ≥ 24×24 CSS px minimum; primary actions aim for ≥ 44×44.
- No time limits on decisions. Animations can be skipped or reduced.
- Optional single-key shortcuts can be turned off.

**Understandable**
- Plain, consistent labels (Hit, Stand, Double, Split); errors say what happened and what to do.
- Actions that can't be used show why.
- Rules help is available at all times.

**Robust**
- Semantic HTML and correct names/roles/states; a polite live region announces deals, totals, and results once, in order.

## Preferences
- Honor `prefers-reduced-motion`. `prefers-reduced-transparency` has limited support **[verify]**, so also offer an in-app "Reduce effects" setting.
- Sound off by default.

## Inclusion notes
Readable for older players and in bright light; color-blind-safe palette; avoid flashing (no content flashing more than three times per second).

## Acceptance
Each requirement has a test in QA's `accessibility-audit`. List known gaps rather than claiming full compliance.
