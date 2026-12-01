# Component shortlist (first draft)

Owner: Luna Ferreira (UI). Facts from `docs/ui-ux-libraries-research.md` (2026-12-01). Method: skill `component-sourcing`.

## Decision: adopt **zero** library components for the first draft

| Interaction (UX spec) | Component | Library | Flavor | License | Extra deps | A11y notes | Install # | Decision |
|---|---|---|---|---|---|---|---|---|
| Bankroll count-up (MI-13) | CountUp (React Bits) | React Bits | TS-TW or TS-CSS | MIT + Commons Clause (research doc) | likely `motion`/`framer-motion` [unverified: could not read source] | UX needs `aria-hidden` while counting plus a static value for screen readers; the component would need a wrapper either way | n/a (React Bits has no stated cap) | **Not adopted.** A ~30-line `requestAnimationFrame` hook with `Intl.NumberFormat` is enough, honors reduced motion by returning the final value, and avoids a dependency. Theo writes it (`src/hooks/useCountUp.ts`). |
| Hold-to-confirm for Double/Split (MI-05, optional) | Hold Button (React Bits, Micro) | React Bits | TS-TW or TS-CSS | MIT + Commons Clause (research doc) | unknown | UX requires a two-step keyboard path, 600 ms equal in Fast mode, cancel on pointer leave. Source not reviewed. | n/a | **Not adopted.** The confirm setting is optional in UX ("first draft may omit"); CSS for the progress fill already exists (`.glass-button__hold`, `--hold` variable, `transform: scaleX`). If the setting is built, Theo drives `--hold` from a pointer timer. |
| Table ambience (aurora/gradient) | Aurora etc. (React Bits Backgrounds) | React Bits | TS | MIT + Commons Clause | often WebGL/canvas (OGL) [unverified] | Moving light behind glass hurts text legibility (skill: avoid animated backgrounds behind text); fails UX "no loops" | n/a | **Rejected.** Static CSS radial gradient felt (`--bg-table`). |
| Button hover glow, press, spotlight, shimmer | Shimmer Button, Spotlight Card, Gradient Button, Star Button (21st.dev) | 21st.dev | TS-TW | **Unverified per component** | n/a | n/a | would cost 1 to 2 of the 2 daily installs | **Rejected** (user rule: no 21st.dev in first draft; license unverified). Custom CSS covers it. |
| Number ticker | Number Ticker (21st.dev) | 21st.dev | TS-TW | Unverified | n/a | n/a | would cost 1 install | **Rejected** (same reason; see CountUp above). |

## Why zero

- **Truly worth it?** No. Every micro-interaction in `docs/ux/microinteractions.md` is a `transform`/`opacity` CSS animation or a tiny hook; UX also forbids loops, glow pulses and confetti, which is most of what the libraries sell.
- **Verification gap:** `reactbits.dev` did not resolve from this sandbox (`getaddrinfo ENOTFOUND`), so I could not read any component source, dependency list or license file. Per the sourcing rule, unknown means do not adopt. [confirmed: fetch attempt failed 2026-12-01]
- **License hygiene:** the only license fact on record is "MIT + Commons Clause" (React Bits) from the research doc; its text and per-file headers were not read. 21st.dev per-component licenses stay unverified.
- **Weight:** 0 bytes of new JS from libraries; CSS total is hand-written (49,122 bytes unminified across tokens.css, glass.css and cards.css, measured with wc -c; not gzipped).
- **Install budget:** 0 of 2 daily 21st.dev installs used. No Pro/paid item considered.

## If the user later wants one (post-first-draft, needs a go)

1. **Hold Button** (React Bits, Micro): only if "Confirm Double and Split" ships. Review source for pointer-cancel handling and keyboard path; restyle with `.glass-button` tokens; record license text and commit hash in `docs/component-ledger.md`.
2. **CountUp** (React Bits): only if the custom hook proves flaky. Check its dependency on a motion library before copying.

Install command shape (from research doc, not run): `npx shadcn@latest add @react-bits/<Name>-TS-TW`. Architecture says shadcn/`components.json` is initialized only if a component is adopted (ADR 0001); with zero adopted, no shadcn setup is needed.

## Ledger entry for `docs/component-ledger.md` (Theo/Orchestrator)

"First draft: no third-party UI components adopted. Glass, chips, cards and motion are original CSS in `src/styles/*.css` (Luna)."
