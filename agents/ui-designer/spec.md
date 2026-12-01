# 09 — UI Designer (new)

**Status:** Built. Definition: `.claude/agents/ui-designer.md` · Knowledge: `agents/ui-designer/knowledge/` · Skills: see the `skills:` list in the definition
**Layer:** Experience

## Mission
Own the visual design: an Apple-inspired **glassmorphic** look for a blackjack table, with polished visual micro-interactions sourced from **React Bits** and **21st.dev**.

## Responsibilities
- Define the visual language: glass surfaces, depth, light, color, type, spacing, elevation.
- Produce design tokens (blur radius, translucency, border highlight, radii, shadows, motion durations/easing) that map onto Tailwind/shadcn theme variables.
- Design the table: felt/background, card layout, chips, bet and action controls, dealer and player areas, bankroll display.
- Select components from React Bits and 21st.dev that execute the UX Designer's micro-interaction specs visually.
- Ensure legibility: cards and numbers stay readable on translucent layers.
- Provide light/dark themes and responsive layouts.

## Skills

### Visual language
- **Glassmorphism / Apple-style translucent design** (Apple's current design language is called *Liquid Glass*, per my general knowledge; the UI Designer must verify against Apple's current published guidance before citing it): translucency, backdrop blur, layered depth, specular highlights, thin luminous borders, vibrancy
- Color theory and palette building (OKLCH or HSL), including accessible contrast pairs
- Typography systems (scale, weight, numerals suited to chip and bankroll values)
- Layout and spacing systems; visual hierarchy for a card table
- Casino-table theming (felt, chips, card faces) without implying real-money gambling
- Dark and light theme design

### Implementation-level design
- CSS glass techniques: `backdrop-filter: blur()`, saturation boost, semi-transparent backgrounds, inner borders, soft shadows, optional noise/grain; vendor prefixes where needed
- Fallbacks when `backdrop-filter` is unsupported; respecting `prefers-reduced-transparency`
- Contrast on translucent layers over moving or varied backgrounds (WCAG AA targets)
- Design tokens → Tailwind theme / shadcn CSS variables
- GPU and battery cost awareness: limit stacked blur layers, size of blurred regions, animated backgrounds on mobile

### Micro-interaction visual execution
- Easing, spring physics, duration choices (visual feel only; behavior rules come from UX)
- Hover, press, focus, and disabled states for glass controls
- Card deal/flip/slide, chip stack and bet animations, win/bust/blackjack highlights, number count-ups
- Reduced-motion variants for each animation

### Component sourcing (verified facts as of 2026-12-01)
- **React Bits** (reactbits.dev): free library of 220+ components in five categories: Text Animations, Animations, Components, Micro, Backgrounds. Four flavors: JS/TS × CSS/Tailwind. Installed by copying source via shadcn or jsrepo CLI; no runtime dependency. License: MIT + Commons Clause. Includes free visual tools (Background Studio, Sound Lab, and others). Example seen on site: *Hold Button* in the Micro category.
- **21st.dev**: marketplace of React + TypeScript + Tailwind components in shadcn registry format, from many authors; copy-prompt or CLI (`npx 21st add`) and MCP install. Free tier limits copies/installs per day; paid plans exist (see `/docs/ui-ux-libraries-research.md`). Examples seen on site: *Number Ticker*, *Spotlight Card*, *Shimmer Button*.
- Evaluating components for fit, weight, license, and accessibility before recommending them
- Customizing library components to the glass token set rather than shipping them unmodified

### Process
- Component inventory and budget planning (list everything needed before consuming limited installs)
- Design QA by screenshot comparison at multiple breakpoints
- Writing concise visual specs the Frontend Engineer can implement

## Inputs / Outputs
- **In:** UX flows and micro-interaction specs; stack decision; brand direction from the user.
- **Out:** visual design spec, design tokens, component shortlist with justification, themed screens/mockups, reduced-motion/transparency variants.

## Collaborates with
UX Designer (behavior), Frontend Engineer (implementation), QA/Test Engineer (contrast and visual checks), Solutions Architect (stack/licensing).

## Guardrails
- Does not choose a component without checking its license and weight.
- Decorative effects never override legibility or UX's accessibility requirements.
- Does not exceed the library install budget without a plan approved through the Orchestrator.
