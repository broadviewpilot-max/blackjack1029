---
name: glass-css-and-fallbacks
description: Implement glassmorphism in CSS and Tailwind with fallbacks, contrast safeguards, and reduced-transparency handling. Use when writing glass surface styles or reviewing legibility and performance of glass.
---

# Glass CSS and fallbacks

## Core recipe
```css
.glass {
  background: rgb(255 255 255 / 0.10);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  backdrop-filter: blur(20px) saturate(160%);
  border: 1px solid rgb(255 255 255 / 0.22);
  border-radius: 20px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.30),   /* specular top edge */
    0 8px 32px rgb(0 0 0 / 0.25);            /* depth */
}

/* No backdrop-filter support: use a solid, readable surface */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: rgb(24 32 44 / 0.92); }
}

/* Reduced transparency (limited support; verify) and in-app "reduce effects" */
@media (prefers-reduced-transparency: reduce) {
  .glass { background: rgb(24 32 44 / 0.96); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
:root[data-reduce-effects="true"] .glass { background: rgb(24 32 44 / 0.96); -webkit-backdrop-filter: none; backdrop-filter: none; }
```
Tailwind equivalent: `bg-white/10 backdrop-blur-xl backdrop-saturate-150 border border-white/20 rounded-[20px] shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_8px_32px_rgb(0_0_0/0.25)]`.

## Legibility safeguards
- **Contrast is measured on the worst-case background**, not the average. Text on glass ≥ 4.5:1 (UI parts ≥ 3:1).
- Add a faint dark scrim or raise the glass opacity under text-heavy areas.
- Keep blur radius moderate (about 12-24 px); larger costs GPU time and adds little.
- Don't put glass over animated backgrounds that cross light and dark rapidly behind text.

## Performance
Few, small blurred areas; avoid nested `backdrop-filter`; avoid animating the blur radius; test on throttled mobile (see `motion-and-performance`). `will-change` only when proven necessary.

## Compatibility
`backdrop-filter` needs a `-webkit-` prefix in some Safari versions (verify current support on caniuse.com). Test Chromium, Firefox, and WebKit.

## Checklist
- [ ] Fallback solid surface verified
- [ ] Reduced-transparency and reduce-effects verified
- [ ] Contrast numbers recorded for each text-on-glass use
- [ ] Blur layers counted per screen (budget: a handful)
