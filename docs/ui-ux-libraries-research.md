# UI Component Libraries — React Bits and 21st.dev

- **Researched:** 2026-12-01 (from each site's public landing page and the React Bits GitHub README)
- **Purpose:** facts the UI Designer, UX Designer, and Frontend Engineer agents rely on. Research only; nothing installed.
- **Labels:** [Documented] = stated on the site. [Unverified] = not confirmed.

## React Bits — https://reactbits.dev

- **What:** free library of 220+ animated React components and backgrounds. [Documented]
- **Categories:** Text Animations, Animations, Components, **Micro**, Backgrounds. [Documented]
- **Flavors:** JavaScript or TypeScript, with plain CSS or Tailwind (JS-CSS, JS-TW, TS-CSS, TS-TW). [Documented]
- **Install:** shadcn or jsrepo CLI copies the source into your project; no runtime dependency. Example: `npx shadcn@latest add @react-bits/Aurora-TS-TW`. Registry: `@react-bits` → `https://reactbits.dev/r/{name}.json`. [Documented]
- **Frameworks:** React: Vite, Next.js, Astro, Remix. Ports exist for Vue, Svelte, Solid. [Documented]
- **License:** **MIT + Commons Clause.** Free for personal and commercial use, including client work; you may not sell, sublicense, or redistribute the components themselves. [Documented]
- **Pro tier:** paid (255 more components, 400 page sections, 300 app UI blocks, 18 templates, 35 agent skills). Plans from $79/year or $129 lifetime as listed. [Documented; price subject to change]
- **Free tools:** Background Studio, Center Stage, Shape Magic, Texture Lab, Sound Lab (interface sounds). [Documented]
- **AI-friendly:** "Copy for AI" prompts, `llms.txt`, works with the shadcn MCP server. [Documented]
- **Relevant example:** *Hold Button* (Micro category) could suit a "hold to confirm" interaction. [Documented as existing; fit untested]

## 21st.dev — https://21st.dev

- **What:** marketplace of 12,000+ React + TypeScript + Tailwind components, templates, and shadcn themes from many authors. [Documented]
- **Format:** shadcn registry format; runs in Next.js, Vite, Remix, Astro. [Documented]
- **Install:** "Copy prompt" into an AI coding tool, shadcn CLI command, `npx 21st add ...`, or MCP server. [Documented]
- **Free tier:** browse/search everything; **copy two prompts or install commands per day**; five Design Bug Bot reviews. No card needed. [Documented]
- **Paid:** from $6/month billed yearly (unlimited copies/installs; Builder + AI adds generation and more Design Bug Bot). [Documented; price subject to change]
- **Licensing of individual components:** [Unverified] — the landing page does not state a per-component license. Check each component before use.
- **Relevant examples seen:** Number Ticker, Spotlight Card, Shimmer Button, Gradient Button, Star Button. [Documented as existing; fit untested]

## Implications for the proof of concept

1. **Stack:** both are React-first, so the practical stack is React + Vite + TypeScript + Tailwind + shadcn CLI on Netlify. The Solutions Architect confirms.
2. **Install budget:** 21st.dev's free tier allows 2 copies/installs per day, so the UI Designer must **plan the full component list before installing anything**, or rely mostly on React Bits (free, no stated install cap) plus custom glass styling.
3. **License hygiene:** record the source, author, and license for each adopted component in the repo.
4. **Performance:** many featured components are shader/WebGL/canvas effects. Treat them as optional and test on mid-range mobile.
5. **Glassmorphism is mostly custom CSS** (backdrop blur, translucency, borders). The libraries supply motion and interaction; neither is a glass-specific kit as far as the sites show. [Observation from the pages reviewed]
