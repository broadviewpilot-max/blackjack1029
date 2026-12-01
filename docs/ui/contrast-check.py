#!/usr/bin/env python3
"""WCAG 2.x contrast check for the blackjack design tokens.
Run:  python3 -I docs/ui/contrast-check.py
Composites every translucent layer over the WORST-CASE backdrop, then computes ratios.
Keep the hex/alpha values here in sync with src/styles/tokens.css.
Exit code 1 if any pair fails.
"""
import sys

def h(x):
    x = x.lstrip('#'); return tuple(int(x[i:i+2], 16) for i in (0, 2, 4))
def lin(c):
    c /= 255; return c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
def lum(rgb):
    r, g, b = [lin(v) for v in rgb]; return .2126*r + .7152*g + .0722*b
def ratio(a, b):
    la, lb = lum(a), lum(b)
    if la < lb: la, lb = lb, la
    return (la+.05)/(lb+.05)
def over(fg, a, bg): return tuple(a*f + (1-a)*b for f, b in zip(fg, bg))

fails = 0
def chk(name, fg, bg, need):
    global fails
    r = ratio(fg, bg); ok = r >= need
    if not ok: fails += 1
    print(f"{'PASS' if ok else 'FAIL'}  {r:6.2f}  (>= {need:<3})  {name}")

WHITE = h('#FFFFFF'); BLACK = h('#000000')

# ======================= DARK THEME =======================
print("\n## DARK THEME")
TABLE_LIGHT = h('#1A7A62')   # lightest point of the table gradient (worst case for light text on dark glass)
TABLE_EDGE  = h('#04120F')
TINT = h('#0A181C')
A_GLASS, A_STRONG = 0.72, 0.86   # was 0.58 / 0.80 (review 2026-12-01: ghosting of cards under the sticky header)
TEXT, MUTED, DISABLED = h('#F4F8F6'), h('#B7C6C1'), h('#93A39E')
GOLD_TXT = h('#F5C451'); FOCUS = h('#9AD8FF')
WIN, LOSS, PUSH = h('#6EE7B0'), h('#FF9B8E'), h('#C9D3FF')

# Backdrops: .glass is only used where no card sits behind it (layout rule) -> worst case = lightest table point.
# .glass-strong (overlays, coach marks, banners) -> worst case = pure white behind.
panel      = over(TINT, A_GLASS,  TABLE_LIGHT)
panel_str  = over(TINT, A_STRONG, WHITE)
for label, p in (("glass over table-light", panel), ("glass-strong over white", panel_str)):
    print(f"-- {label}: composite rgb{tuple(round(c) for c in p)}")
    chk("text on panel", TEXT, p, 4.5)
    chk("text-muted on panel", MUTED, p, 4.5)
    chk("accent gold text on panel", GOLD_TXT, p, 4.5)
    chk("win text on panel", WIN, p, 4.5)
    chk("loss text on panel", LOSS, p, 4.5)
    chk("push text on panel", PUSH, p, 4.5)
    chk("focus ring vs panel (UI 3:1)", FOCUS, p, 3.0)
    border = over(WHITE, 0.56, p)
    chk("glass-button border (white .56) vs panel (UI 3:1)", border, p, 3.0)
    for nm, a, base in (("default fill white .08", .08, WHITE), ("hover fill white .16", .16, WHITE)):
        b = over(base, a, p)
        chk(f"button text on {nm}", TEXT, b, 4.5)
    pressed = over(TINT, .35, p)
    chk("button text on pressed (tint .35)", TEXT, pressed, 4.5)
    dis = over(WHITE, .04, p)
    chk("disabled text (informational, aim 3:1)", DISABLED, dis, 3.0)

print("-- primary button (solid gold)")
GOLD_A, GOLD_B, GOLD_H, GOLD_P = h('#F7CB62'), h('#E5AA2C'), h('#FFD775'), h('#D49E23')
GOLD_TEXT_ON = h('#1A1405')
for n, c in (("gold top", GOLD_A), ("gold bottom", GOLD_B), ("gold hover", GOLD_H), ("gold pressed", GOLD_P)):
    chk(f"dark text on {n}", GOLD_TEXT_ON, c, 4.5)
# NOTE: gold button 2.53:1 vs bare table-light -> rule: it only ever sits inside a glass panel (action bar).
chk("gold button vs panel (UI 3:1)", GOLD_B, panel, 3.0)
chk("focus ring vs gold button gap/panel", FOCUS, panel, 3.0)


print("-- extra: sheen, bare-table text, reduced-transparency solids")
SHEEN = 0.06
for label, p_ in (("glass over table-light + sheen", over(WHITE, SHEEN, panel)), ("glass-strong over white + sheen", over(WHITE, SHEEN, panel_str))):
    chk(f"text-muted on {label}", MUTED, p_, 4.5)
    chk(f"text on {label}", TEXT, p_, 4.5)
zone = over(TINT, 0.45, TABLE_LIGHT)   # --surface-zone
chk("text on .panel zone over table-light", TEXT, zone, 4.5)
chk("text-muted on .panel zone over table-light", MUTED, zone, 4.5)
chk("accent gold on .panel zone", GOLD_TXT, zone, 4.5)
chk("win/loss/push text on .panel zone", WIN, zone, 4.5); chk("loss text on .panel zone", LOSS, zone, 4.5); chk("push text on .panel zone", PUSH, zone, 4.5)
tot = over(TINT, .78, TABLE_LIGHT)
chk("hand total text on .total pill over table-light", TEXT, tot, 4.5)
chk("hand total text on .total pill over white (card behind)", TEXT, over(TINT, .78, WHITE), 4.5)
solid = over(h('#0E1E22'), .96, WHITE)
chk("text on --surface-solid over white", TEXT, solid, 4.5)
chk("text-muted on --surface-solid over white", MUTED, solid, 4.5)
red_ = over(TINT, .96, WHITE)
chk("reduce-effects glass (a=.96) muted over white", MUTED, red_, 4.5)

print("-- review 2026-12-01: pairs added after the real-render check")
# A white card face blurred behind the sticky header (worst case: glass at .72 / strong .86 over a white card).
pc = over(TINT, A_STRONG, WHITE)
chk("header text on glass-strong (.86) over a white card behind", TEXT, pc, 4.5)
chk("header muted label on glass-strong (.86) over a white card behind", MUTED, pc, 4.5)
chk("banner info icon (focus-ring blue) on glass-strong (.86) over white (UI 3:1)", FOCUS, pc, 3.0)
# Evidence for the layout rule (INFO, not counted): plain .glass (.72) over a white card fails muted text,
# so the sticky header and the action bar MUST use .glass-strong, never .glass.
_r = ratio(MUTED, over(TINT, A_GLASS, WHITE))
print(f"INFO    {_r:6.2f}  muted text on plain .glass over a white card (below 4.5: do not put .glass over cards)")
# Switch: knob and track. On = dark knob on gold track; off = light knob on tinted track.
chk("switch ON: dark knob on gold track (UI 3:1)", GOLD_TEXT_ON, GOLD_TXT, 3.0)
off_track = over(WHITE, .08, panel_str)
chk("switch OFF: light knob on track (UI 3:1)", TEXT, off_track, 3.0)
chk("switch OFF: track border (white .56) vs panel (UI 3:1)", over(WHITE, .56, panel_str), panel_str, 3.0)
# Active-hand label (gold) sits on .panel zone; the notch/border are gold on zone.
chk("active hand gold border/notch vs .panel zone (UI 3:1)", GOLD_TXT, zone, 3.0)

print("-- table / cards / chips")
CARD_FACE = h('#FCFBF7'); RED = h('#B3122B'); BLACKSUIT = h('#12161C')
CLUB4 = h('#17673B'); DIAMOND4 = h('#1F4FBF')
chk("red suit/rank on card face", RED, CARD_FACE, 4.5)
chk("black suit/rank on card face", BLACKSUIT, CARD_FACE, 4.5)
chk("four-color club green on card face", CLUB4, CARD_FACE, 4.5)
chk("four-color diamond blue on card face", DIAMOND4, CARD_FACE, 4.5)
chk("card face vs table-light (UI 3:1)", CARD_FACE, TABLE_LIGHT, 3.0)
chk("card face vs table-edge (UI 3:1)", CARD_FACE, TABLE_EDGE, 3.0)
BACK = h('#1E2F66'); BACK_EDGE = h('#F4F4F0')
chk("card-back edge (face-colored 2px border) vs table-light", BACK_EDGE, TABLE_LIGHT, 3.0)
chk("card-back edge vs table-edge", BACK_EDGE, TABLE_EDGE, 3.0)
chk("focus ring vs table-light (hand selection)", FOCUS, TABLE_LIGHT, 3.0)
CHIPS = {"10": h('#2457C5'), "50": h('#C42B3F'), "100": h('#2A313B'), "500": h('#6A35B0')}
for k, c in CHIPS.items():
    chk(f"chip {k}: white label on body", WHITE, c, 4.5)
    chk(f"chip {k}: rim (white .85) vs table-light (UI 3:1)", over(WHITE, .85, c), TABLE_LIGHT, 3.0)
chk("chip 100 rim (white .85 over body) vs table-edge", over(WHITE, .85, CHIPS["100"]), TABLE_EDGE, 3.0)

print("-- status badges (solid pill on glass; dark text on tinted fill)")
for nm, fill in (("win", h('#6EE7B0')), ("loss", h('#FF9B8E')), ("push", h('#C9D3FF')), ("blackjack", h('#F5C451'))):
    chk(f"badge {nm}: dark text #0A181C on {nm} fill", h('#0A181C'), fill, 4.5)

print("-- neutral notice banner (glass-strong) and coach mark (solid)")
chk("banner info icon/ring (focus-ring color) vs glass-strong over white (UI 3:1)", FOCUS, panel_str, 3.0)
chk("coach border (white .56 over solid) vs solid surface (UI 3:1)", over(WHITE, .56, over(h('#0E1E22'), .96, WHITE)), over(h('#0E1E22'), .96, WHITE), 3.0)
chk("coach accent outline vs table-light (UI 3:1)", GOLD_TXT, TABLE_LIGHT, 3.0)
sc = over(TINT, .78, TABLE_LIGHT)
chk("status chip text on tint .78 over table-light", TEXT, sc, 4.5)
chk("status chip text on tint .78 over white (worst)", TEXT, over(TINT, .78, WHITE), 4.5)

print("-- dimmed cards (lose brightness .82, bust brightness .88; ink and face scale together)")
for nm, k in (("lose", .82), ("bust", .88)):
    f = tuple(c*k for c in CARD_FACE)
    chk(f"{nm}: black ink on dimmed face", tuple(c*k for c in BLACKSUIT), f, 4.5)
    chk(f"{nm}: red ink on dimmed face", tuple(c*k for c in RED), f, 4.5)
# bust also desaturates (saturate .3): approximate red ink by mixing toward its luminance gray
g = lum(RED)
import math
def sat(rgb, k):  # CSS saturate() matrix approximation
    r,gc,b = rgb
    l = .2126*r + .7152*gc + .0722*b
    return tuple(max(0,min(255,l + (c-l)*k)) for c in rgb)
f = tuple(c*.88 for c in CARD_FACE)
chk("bust: red ink after saturate(.3)+brightness(.88) on dimmed face", sat(tuple(c*.88 for c in RED), .3), f, 4.5)

print("-- overlay scrim")
scrim = over(h('#020808'), .55, WHITE)
print(f"   scrim over white -> rgb{tuple(round(c) for c in scrim)} (text never sits on scrim directly)")

# ======================= LIGHT THEME =======================
print("\n## LIGHT THEME")
L_TINT = h('#F6FAF8'); L_TEXT = h('#0E1F1B'); L_MUTED = h('#3F524D'); L_ACC = h('#6B4100'); L_FOCUS = h('#084A8C')
L_TABLE_DARK = h('#7FB8A5')  # darkest table point in light theme
L_A, L_AS = 0.86, 0.94
# worst case for dark text on light glass = BLACK behind (dark card back / dark chip)
for label, a, bd in (("glass over black", L_A, BLACK), ("glass over table-dark", L_A, L_TABLE_DARK), ("glass-strong over black", L_AS, BLACK)):
    p = over(L_TINT, a, bd)
    print(f"-- {label}: composite rgb{tuple(round(c) for c in p)}")
    chk("text on panel", L_TEXT, p, 4.5)
    chk("text-muted on panel", L_MUTED, p, 4.5)
    chk("accent (dark amber) on panel", L_ACC, p, 4.5)
    chk("focus ring vs panel (UI 3:1)", L_FOCUS, p, 3.0)
    chk("border (text color .62) vs panel (UI 3:1)", over(L_TEXT, .62, p), p, 3.0)
for nm, c in (("win", h('#07552F')), ("loss", h('#8E1D12')), ("push", h('#2B3A86'))):
    p = over(L_TINT, L_A, BLACK)
    chk(f"light {nm} text on panel", c, p, 4.5)
chk("light focus ring vs table-dark", L_FOCUS, L_TABLE_DARK, 3.0)


print("-- extra light: reduced transparency, bare table text")
chk("light text on reduce-effects glass (a=.96) over black", L_TEXT, over(L_TINT, .96, BLACK), 4.5)
chk("light text-muted on reduce-effects glass over black", L_MUTED, over(L_TINT, .96, BLACK), 4.5)
for nm, c in (("win", h('#07552F')), ("loss/bust", h('#8E1D12')), ("push", h('#2B3A86')), ("blackjack (accent)", L_ACC)):
    chk(f"light badge {nm}: white text on fill", WHITE, c, 4.5)
lz = over(WHITE, 0.55, L_TABLE_DARK)   # light --surface-zone over darkest table point
chk("light text on .panel zone", L_TEXT, lz, 4.5)
chk("light text-muted on .panel zone", L_MUTED, lz, 4.5)
chk("light accent on .panel zone", L_ACC, lz, 4.5)
chk("light win text on .panel zone", h('#07552F'), lz, 4.5)
chk("light loss text on .panel zone", h('#8E1D12'), lz, 4.5)
chk("light push text on .panel zone", h('#2B3A86'), lz, 4.5)
print(f"\n{fails} failing pair(s)")
sys.exit(1 if fails else 0)
