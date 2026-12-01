---
name: ui-library-installation
description: How to install and adopt React Bits and 21st.dev components safely: shadcn CLI usage, flavors, install budget, license ledger, and cleanup. Use when planning or performing a component install.
---

# UI library installation

Facts from `docs/ui-ux-libraries-research.md` (as of 2026-12-01); re-check the sites if in doubt.

## React Bits (https://reactbits.dev)
- Install: `npx shadcn@latest add @react-bits/<Name>-<flavor>`. Flavors: `JS-CSS`, `JS-TW`, `TS-CSS`, `TS-TW`. This project: **`TS-TW`** (TypeScript + Tailwind).
- Needs the `@react-bits` registry configured (`"@react-bits": "https://reactbits.dev/r/{name}.json"` in `components.json`, per the README).
- The CLI **copies source** into the project; no runtime package. License: **MIT + Commons Clause** (use in the app, including commercially; do not redistribute the components themselves).
- Categories: Text Animations, Animations, Components, Micro, Backgrounds.

## 21st.dev (https://21st.dev)
- React + TypeScript + Tailwind, shadcn registry format; installed by copy-prompt, shadcn CLI command, `npx 21st add ...`, or MCP.
- **Free tier: 2 copies/installs per day.** Plan the whole list first; never burn installs exploring.
- **Per-component licenses are not stated on the landing page: unverified.** Check each component's page and author before adopting.

## Procedure
1. **Plan:** the UI Designer provides the component shortlist (name, library, purpose, weight concerns).
2. **Check license** and **dependencies** (extra npm packages, WebGL/canvas) before installing.
3. **Install** one at a time; run the build and type-check after each.
4. **Adapt** to the design tokens (colors, radii, blur) rather than shipping defaults.
5. **Ledger:** append to `docs/component-ledger.md`: name, library, author, URL, license, date, files added, purpose.
6. **Clean up:** delete unused demo code and files copied but not used.
7. **Perf check** (see `motion-and-performance`); heavy effects are optional and degrade.

## Never
Install without a plan; install a paid/Pro component without user approval (`approval-gates`); keep a component whose license you could not confirm.
