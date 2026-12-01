---
name: release-gate-checklist
description: The go/no-go checklist QA runs before recommending a deploy. Use before any request to the user to deploy a preview or production build.
---

# Release gate checklist

QA **recommends**; the user approves any deploy (`approval-gates`). Mark each line **Pass / Fail / Not run (reason)** with evidence.

## Correctness
- [ ] Rules test suite passes (all suites in `rules-test-design`)
- [ ] State machine and shoe tests pass
- [ ] API client tests pass under the fault-injection matrix
- [ ] Live API smoke test (or **Not run: network blocked**)

## Experience
- [ ] E2E main flows pass on the deploy preview (desktop and mobile viewport)
- [ ] UX acceptance criteria met for each micro-interaction in scope
- [ ] Play-money wording present; no wording implying real wagering
- [ ] Error and fallback states verified

## Accessibility and performance
- [ ] Accessibility audit: no blocker or major open issues
- [ ] Reduced-motion and reduce-effects behavior verified
- [ ] Lighthouse and throttled-profile results recorded; effects cost acceptable

## Platform and hygiene
- [ ] Build passes with a clean install; Node version pinned
- [ ] No secrets in the repo or bundle; env vars documented
- [ ] Netlify config reviewed by the Netlify Expert; rollback target named
- [ ] Component ledger complete; licenses confirmed for every library component
- [ ] Open defects triaged with severity and owner

## Decision
**GO** only if no Fail on correctness, accessibility blockers, or hygiene. **NO-GO** otherwise, with the blocking items. **GO WITH RISKS** lists accepted risks for the user to accept.

## Report
Decision first, then the table, then evidence paths. Never convert a Not run into a Pass.
