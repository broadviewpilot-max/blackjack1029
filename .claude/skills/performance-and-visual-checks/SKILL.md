---
name: performance-and-visual-checks
description: Measure performance on throttled mobile profiles and run visual regression across breakpoints and themes, especially for backdrop-filter and animation cost. Use before release or after adding effects or library components.
---

# Performance and visual checks

## Performance
1. **Lighthouse** (mobile profile) on the deploy preview: record Performance, Accessibility, Best Practices scores and the main metrics; keep the report file.
2. **Chrome Performance profile** with 4× CPU throttling during: initial load, deal animation, a round with a dealer reveal, shoe reshuffle.
3. **Bundle:** report total JS/CSS size and the largest dependencies.
4. **Effects ablation:** measure with and without heavy effects (canvas/WebGL background, blur layers); recommend cutting effects whose cost isn't justified.
5. Report device/throttle settings with every number. No number without a measurement. If not measured: **[not run]**.

## Visual regression
- Playwright screenshots at breakpoints: 320, 375, 768, 1280 px; light and dark themes; reduced-motion on; reduce-transparency/fallback on.
- States: betting, mid-hand, dealer reveal, bust, blackjack, win, loss, error banner, API fallback notice.
- Compare against the UI Designer's approved baselines; flag legibility regressions (text over glass), clipping, and layout shift.
- Use `deviceScaleFactor: 2` for screenshots a person will view, `1` for comparisons only you read.

## Cross-browser
Check `backdrop-filter` rendering and fallbacks in Chromium, Firefox, and WebKit (Playwright can run all three where installed). Note what wasn't available.

## Output
A table: check, tool, device/profile, result, evidence path, pass/fail/not run. Recommend fixes with the owner (UI, Frontend).
