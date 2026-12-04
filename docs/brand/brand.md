# 2TruePrice brand

Tagline: **True Price. Right Ride.** Descriptor: Pre owned 2 wheelers. Light-first, no dark mode.

## Palette

| Token | Hex | Use |
|---|---|---|
| `--brand-red` | #E10600 | primary actions, animation accents, focus ring |
| `--brand-red-deep` | #9E0000 | hover/pressed red, destructive |
| `--brand-ink` | #0B0B0C | text, headings, logo black |
| `--brand-charcoal` | #1C1C1E | secondary text, dark blocks |
| `--surface` | #FFFFFF | page |
| `--surface-2` | #FAFAF8 | bands, cards |
| `--line` | #E4E4E0 | borders, dividers (decorative, not text) |
| `--ink-muted` | #5C5C5F | muted text |

Tailwind utilities: `bg-brand-red`, `text-brand-ink`, `bg-surface-2`, `border-line`, etc. shadcn semantic tokens (`--primary`, `--background`, ...) map onto these.

## Contrast (WCAG AA, measured with contrast-check.py)

| Pair | Ratio | Normal text | Large text |
|---|---|---|---|
| red on white | 4.97:1 | pass | pass |
| white on red | 4.97:1 | pass | pass |
| red on surface-2 | 4.75:1 | pass | pass |
| ink on white | 19.67:1 | pass | pass |
| deep red on white | 8.56:1 | pass | pass |
| ink-muted on white | 6.66:1 | pass | pass |

Red is close to the 4.5:1 floor: never put red text on anything darker than `--surface-2`, and never use a lighter red.

## Type

- Display: Barlow Condensed, 800 and 900 italic, for h1 to h3 (set in `index.css`). Sporty, tight, slanted like the logo.
- Body: Figtree 400 / 600 / 700.
- Scale (px, desktop): display 72 / 56 / 40, h3 28, body 16 (never below), small 14. Headings line-height 1.05, body 1.5.
- Heads are one weight, one colour (ink). No uppercase tracked labels.

## Logo

Files in `Bike-Lo/src/assets/brand/`, use through `components/brand/Logo.tsx` (`variant`: `full`, `horizontal`, `mark`).

- `logo-full.svg`: stacked, with tagline and descriptor. Hero, OG, print.
- `logo-horizontal.svg`: navbar and footer.
- `mark-2t.svg`: 2T mark. Favicon, avatars, loaders.
- `wordmark.svg`: text only, when the mark sits elsewhere.
- Colours: red, ink, white only. Place on white or `--surface-2`. On dark, use a white plate.
- Clear space: the height of the T crossbar on every side. Minimum width: mark 24px, horizontal 120px.
- Do not recolour, stretch, add shadows or glows, or redraw.
- The reference artwork's coloured service icons (blue, orange, green, purple) are not part of the system.

## Motion rule

Red is for animation accents. Motion draws and highlights in `--brand-red` over ink or neutral line work (a stroke being drawn, a part snapping in, a hover underline). Do not animate with other hues, and do not run red motion across large fills. All animation honours `prefers-reduced-motion`.
