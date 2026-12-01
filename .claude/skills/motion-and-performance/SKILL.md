---
name: motion-and-performance
description: Implement animations and glass effects without hurting frame rate: CSS vs JS animation, reduced-motion handling, backdrop-filter and canvas/WebGL cost, profiling. Use when implementing micro-interactions or when the UI feels slow.
---

# Motion and performance

## Choose the cheapest animation that works
1. **CSS `transform` and `opacity` transitions/keyframes** (compositor-friendly): first choice.
2. **Web Animations API / spring libraries** when physics or sequencing is needed (components from the libraries may bring their own dependency; check).
3. **Canvas/WebGL backgrounds**: optional, one per screen at most, paused when the tab is hidden.
Avoid animating `width`, `height`, `top`, `left`, `box-shadow` blur, and `filter` radius on large areas.

## Glass cost (`backdrop-filter`)
- Cost scales with blurred area and blur radius. Limit to a few small-to-medium surfaces; avoid stacking blurred layers over animated backgrounds.
- Don't animate the blur radius itself; animate opacity/transform of the layer.
- Provide a flat fallback (see UI skill `glass-css-and-fallbacks`).

## Reduced motion and transparency
- Wrap non-essential motion: `@media (prefers-reduced-motion: reduce) { ... }`; replace movement with a quick fade or no animation; never remove information (a card still appears).
- `prefers-reduced-transparency` has limited browser support **[verify before relying]**; also offer an in-app "reduce effects" toggle persisted in `localStorage`.

## Game timing rules (from UX specs)
Deal/flip/settle durations come from the interaction spec; keep total round-start choreography short so play isn't slowed. Skippable sequences for repeat players.

## Profiling procedure
1. Baseline: Lighthouse on the Netlify preview and Chrome Performance panel on a 4× CPU-throttled mobile profile.
2. Record: frame rate during deal, INP-style input delay on buttons, JS bundle size, long tasks.
3. Add one effect at a time; re-measure; keep or cut by evidence.
4. Report numbers with the device/throttle settings used. If not measured, say **[not run]**.

## Targets (planning targets, not facts)
Smooth ~60 fps on mid-range mobile during animations; first load interactive quickly; total JS as small as the effects allow. Confirm targets with the Architect.
