---
name: design-tokens-and-theming
description: Define design tokens (color, blur, opacity, radius, elevation, motion, type) and map them to Tailwind and shadcn CSS variables with light and dark themes. Use when establishing or changing the visual system.
---

# Design tokens and theming

## Token groups (name them semantically, not by value)
| Group | Examples |
|---|---|
| Color | `--bg-table`, `--surface-glass`, `--surface-glass-strong`, `--text`, `--text-muted`, `--accent`, `--win`, `--loss`, `--focus-ring` |
| Glass | `--glass-blur-sm/md/lg`, `--glass-alpha`, `--glass-border`, `--glass-highlight` |
| Radius | `--radius-sm/md/lg/pill` |
| Elevation | `--shadow-1/2/3` |
| Motion | `--dur-fast`, `--dur-base`, `--dur-slow`, `--ease-standard`, `--ease-spring` |
| Type | `--font-ui`, `--font-numeric`, size scale, weight scale |
| Spacing | 4 px base scale |

## Mapping
- Define tokens as CSS variables in `src/styles/tokens.css` on `:root`, with dark/light overrides under `[data-theme="dark"|"light"]` (and `prefers-color-scheme` for the default).
- Map to the shadcn variable names (`--background`, `--foreground`, `--primary`, `--card`, `--border`, `--ring`, `--radius`) so library components inherit the theme. Verify current shadcn variable names in its docs.
- Extend `tailwind.config`/theme to reference the variables, so classes like `bg-glass`, `rounded-lg`, `shadow-2` exist.

## Rules
- Every color token has a documented contrast pair (foreground/background) and measured ratio.
- Motion tokens include reduced-motion values (durations near 0 or opacity-only).
- Win/loss never rely on color alone (pair with icon/text); choose color-blind-safe pairs.
- One source of truth: tokens file plus a short `docs/design-tokens.md` table.

## Deliverables
Token table, `tokens.css` draft (text in the spec until the build is authorized), light and dark previews described with contrast numbers, and a note of every library default overridden.
