---
name: netlify-forms-and-blobs
description: Netlify Forms and Netlify Blobs for lightweight feedback collection and stored data, and when not to use them. Use when the UX Designer wants a feedback channel or the Architect considers saved state or a leaderboard.
---

# Netlify Forms and Blobs

**Starting knowledge, not verified. Follow `netlify-docs-verification` for availability, quotas, and syntax on the user's plan.**

## Forms (feedback channel)
- Works by marking a form for Netlify to detect at build time (a `data-netlify="true"` attribute, per general knowledge; verify).
- **React/SPA catch:** Netlify detects forms in the static HTML at deploy; client-rendered forms need a hidden static copy of the form in `index.html` (verify).
- Add spam protection (honeypot field) and a clear success state; the UX Designer defines the copy and states.
- Privacy: say what is collected; collect nothing you don't need; no personal data by default.
- Quota and spam limits: **[unverified]**; look up before promising capacity.

## Blobs (stored data)
- Key-value storage accessed from functions (verify package, API, and limits).
- Only needed for features beyond the PoC: cross-device bankroll, leaderboard, saved stats.
- Cost: adds a function, an API, and tests. Park behind the scope gate (`poc-scoping-and-risk-review`).

## Default for the PoC
- Feedback: a simple Netlify Form **only if** the UX Designer's journey calls for it.
- Saved progress: **`localStorage`** (per device, zero infrastructure), with try/catch for private-mode failures.
- Blobs: not used.

## Decision template to hand the Architect
Need → simplest option → what it costs in code, tests, and quota → verified or unverified → recommendation.
