# Card markup contract (for `PlayingCard.tsx`)

Owner: Luna Ferreira (UI). Styles: `/home/user/blackjack1029/src/styles/cards.css` (needs `tokens.css`). Matches ADR 0003 (cards drawn, no images, `role="img"` + `aria-label`, face-down label "Face-down card").

**Deviation from ADR 0003 (flag to Elias/Theo):** suit shapes are CSS masks (inline-SVG data URIs inside `cards.css`, painted with `currentColor`), so `src/assets/suits.tsx` is **not needed**. Same outcome (no emoji-font risk, color via `currentColor`), zero JS. If Theo prefers React SVG, the `.suit` span can be swapped for an `<svg>` with the same size rule (`1em`).

## 1. One card

```html
<div class="card"
     data-suit="hearts"          <!-- spades | hearts | diamonds | clubs -->
     data-rank="K"               <!-- A 2 3 4 5 6 7 8 9 10 J Q K -->
     data-facing="up"            <!-- up | down -->
     data-anim="deal"            <!-- optional, one-shot: deal | slide | flip -->
     style="--deal-index: 2"     <!-- optional stagger slot for deal -->
     role="img"
     aria-label="King of hearts">
  <div class="card__flipper">
    <div class="card__side card__side--front">
      <span class="card__corner card__corner--tl" aria-hidden="true">
        <span class="card__rank">K</span>
        <span class="suit suit--hearts"></span>
      </span>
      <span class="card__center" aria-hidden="true">
        <span class="suit suit--hearts"></span>
      </span>
      <span class="card__corner card__corner--br" aria-hidden="true">
        <span class="card__rank">K</span>
        <span class="suit suit--hearts"></span>
      </span>
    </div>
    <div class="card__side card__side--back"></div>
  </div>
</div>
```

Rules:
- The same markup is used for every rank. Court cards (J, Q, K) get their framed center letter from CSS (`[data-rank="J|Q|K"]`); Aces get a larger center suit. No pips in the first draft (matches ADR 0003).
- `.suit--{spades|hearts|diamonds|clubs}` must match `data-suit` (the CSS color comes from `data-suit`; the shape comes from the `.suit--*` class).
- Rank text for ten is `10` (two characters).
- Suit is **always a shape** (never color only). Hearts/diamonds ink is `--suit-red`, spades/clubs `--suit-black`; optional `<html data-cards="four-color">` recolors clubs and diamonds.

## 2. Face-down (dealer hole card)

```html
<div class="card" data-facing="down" role="img" aria-label="Face-down card">
  <div class="card__flipper">
    <div class="card__side card__side--front"></div>   <!-- EMPTY while hidden -->
    <div class="card__side card__side--back"></div>
  </div>
</div>
```

- While hidden, **do not put the real rank or suit anywhere in the DOM** (no `data-suit`/`data-rank`, no corner text, label stays "Face-down card").
- Reveal (UX MI-02): render the real `data-suit`, `data-rank`, front content and the new `aria-label` in one commit **with `data-facing="down"` still set**, then on the next frame set `data-facing="up"` and `data-anim="flip"`. The flip plays once (`--dur-flip`, 400 ms, ease-in-out; 200 ms in Fast mode). Remove `data-anim` on `animationend`.
- Reduced motion / Reduce effects: no rotation; front and back crossfade over `--dur-fade` (<= 100 ms) using the same two attributes. Theo changes nothing.

## 3. One-shot animations (`data-anim`)

| Value | Use | Keyframes | Timing | Reduced |
|---|---|---|---|---|
| `deal` | Initial deal, split deals, double card | `card-deal`: from shoe offset (`--shoe-dx/--shoe-dy`) with -14deg and scale .86, fades in | `--dur-deal` 280 ms, stagger `--deal-index * --deal-stagger` (140 ms) | fade only, stagger 0 |
| `slide` | Hit card arrives in a hand | `card-slide`: from +56px/-28px, 7deg | `--dur-deal` | fade only |
| `flip` | Hole-card reveal (with `data-facing="up"`) | `card-flip`: rotateY 180 to 0 | `--dur-flip` 400 ms | crossfade, no rotation |

All use `transform` + `opacity` only, with `both` fill so the end state holds. Theo clears `data-anim` on `animationend` (and also when the global reduce setting is on, since the animation becomes a short fade).

Deal order is set by `--deal-index` (UX MI-01: player 1, dealer up, player 2, dealer hole: indexes 0, 1, 2, 3).

## 4. Hand wrapper

```html
<div class="hands" data-hands="2">                         <!-- 1 | 2 | 3 | 4 ; sets card size + columns -->
  <section class="hand"
           data-active="true"                               <!-- optional: current hand -->
           data-outcome="win"                               <!-- optional: win | lose | push | bust | blackjack -->
           data-dense="true"                                <!-- optional: "true" = 5-6 cards, "max" = 7+ cards -->
           aria-label="Hand 1 of 2, total 17">
    <div class="hand__label">Hand 1 of 2</div>             <!-- text cue for active hand -->
    <div class="hand__cards"> ...cards... </div>
    <div class="hand__meta">
      <span class="total">17</span>                         <!-- add data-soft="true" for soft totals -->
      <span class="hand__bet">Bet 50</span>
      <span class="badge badge--win">Win</span>             <!-- see below; ALWAYS pair outcome with a badge -->
    </div>
  </section>
</div>
```

- The dealer uses one `.hand` with no `.hand__bet` and a single `.hands` (`data-hands="1"`).
- Overlap between cards is `--card-overlap` (x card width) applied to every card after the first. Switch `data-dense` as cards are added (5 and 6 cards: `true`; 7+: `max`) so a hand never causes page-level horizontal scroll at 320 px (UX MI-03 handoff). At `max` the corner of covered cards is partly hidden; the total and the live-region text carry the information.
- `data-active="true"` draws an accent border plus a pointer notch plus the `.hand__label` text. Never rely on the color alone: UX also adds the "Hand 1 of 2" text.
- `data-outcome` visuals: `win` and `blackjack` get a one-time glow fade (`--dur-result`); `blackjack` also gets one 600 ms shimmer across each face and an accent border; `lose` and `bust` dim the cards (static filter; contrast re-checked, red ink 5.7:1 to 6.1:1). There is no shake and no loop (UX MI-08..12). Reduced: no glow, no shimmer; the badge, the accent border and the dimming remain.
- Badge classes (in `glass.css`): `.badge--win` (check), `.badge--lose` (cross), `.badge--push` (equals), `.badge--bust` (stop), `.badge--blackjack` (star). Each shows its icon via `::before` and needs a text label inside (for example "Win", "Bust 25", "Blackjack").

## 5. Sizes

Card width comes from `--card-w` (height follows `aspect-ratio: 5 / 7`). Rank font is `max(14px, 0.27 * width)`; corner suit `max(11px, 0.2 * width)`.

| Viewport | Default `--card-w` | `.hands[data-hands]` overrides |
|---|---|---|
| < 640 px | 56 px | 3 or 4 hands: 48 px (2 columns) |
| >= 640 px | 76 px | 3 or 4 hands: 60 px (3 or 4 columns) |
| >= 1024 px | 96 px | 2: 96, 3: 84, 4: 72 |
| >= 1024 px and height <= 800 | 84 px | 2: 84, 3: 76, 4: 68 |

Heights: 56 px gives 78 px; 96 px gives 134 px. Override locally with `style="--card-w: 64px"` on any ancestor if needed.

## 6. Shoe (deal origin and shuffle indicator)

```html
<div class="shoe" data-state="idle" aria-hidden="true"></div>   <!-- data-state="shuffling" plays one 900 ms wiggle -->
```

Place it in the dealer area; set `--shoe-dx` / `--shoe-dy` on `.hands` or the table root if the real offset from the seat differs from the token defaults (defaults approximate a shoe up and to the right of the seats). Visible text ("Shuffling a new shoe.") always accompanies it.

## 7. Checklist for Theo

- [ ] `role="img"` and `aria-label` on `.card` (name from rank + suit; "Face-down card" when hidden).
- [ ] Inner spans `aria-hidden="true"` (the label carries the name).
- [ ] No `backdrop-filter` on cards (ADR 0003).
- [ ] `data-anim` removed on `animationend`; `data-facing` flips on a later frame than the rank/suit render.
- [ ] Hand `aria-label` includes total; live-region copy comes from UX (`SR-xx`), not from this CSS.
