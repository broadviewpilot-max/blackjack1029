---
name: glass-design-language
description: The glassmorphic (Apple-inspired translucent) visual language for the blackjack table: principles, layers, light, color, type, and what to avoid. Use when defining or critiquing the look and feel.
---

# Glass design language

Apple's current design language is called **Liquid Glass** (per general knowledge; **verify against Apple's current published guidance before citing it**). This project is *inspired by* translucent, layered interfaces; it is not a copy of Apple's UI.

## Principles
1. **Depth through layers:** background (felt/gradient/scene) → glass surfaces (panels, controls) → content (cards, chips, numbers). Each layer is distinguishable.
2. **Translucency with restraint:** glass shows the background through a blur; it never reduces legibility.
3. **Light logic:** a consistent light direction: a thin bright top/inner edge (specular highlight), softer shadow below; subtle gradients, not hard stripes.
4. **Content first:** the cards and totals are the heroes; glass supports them.
5. **Vibrancy and calm:** saturated but controlled color accents; generous spacing; few simultaneous effects.
6. **Consistency:** one blur radius scale, one radius scale, one elevation scale (see `design-tokens-and-theming`).

## Table composition
- **Background:** deep green-teal or night gradient suggesting felt, with soft moving light optional (a React Bits background can supply it; see `component-sourcing`).
- **Glass panels:** bankroll, bet area, action bar, dealer/player zones.
- **Cards:** crisp, **not glass** (opaque faces from the API images) so they read instantly; glass sits around them.
- **Chips:** simple solid colors with a glass rim highlight.
- **Typography:** a clean sans with tabular numerals for bankroll and totals; weights 500-700 for key numbers.

## Color
Define accessible pairs: text on glass must pass AA over the **worst-case** background. Prefer dark glass with light text for the table, light glass variant for a light theme.

## Avoid
Blur over busy animated backgrounds behind text, multiple stacked blur layers, low-contrast pastel text, pure-white glass over light areas, decorative effects during decision moments, and imagery implying real-money casinos.

## Deliverable
A one-page visual spec with tokens, annotated screens (betting, mid-hand, result, error), and the light/dark variants.
