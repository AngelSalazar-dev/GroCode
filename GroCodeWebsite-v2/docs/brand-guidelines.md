# GroCode — Brand Guidelines (v2, internal)

Working reference for anyone touching the product surface. The site is English-only.

## Essence
GroCode is the community where junior and senior developers grow together through
projects, mentorship and collaboration. Voice: direct, honest, technical, no hype.

## Language
English, en-US. No Spanish UI strings, no bilingual mode in v1.

## Color — pure monochrome, dark-first
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#020202` | Page background |
| `--card` | `#0a0a0a` | Cards / surfaces |
| `--card2` | `#121212` | Inputs, nested surfaces |
| `--card3` | `#181818` | Raised dark buttons |
| `--border` | `#1e1e1e` | Hairline borders |
| `--border2` | `#2a2a2a` | Stronger borders |
| `--border3` | `#3f3f46` | Focus borders |
| `--fg` | `#f5f5f5` | Primary text |
| `--fg-soft` | `#e4e4e7` | Body text on cards |
| `--muted` | `#a1a1aa` | Secondary text |
| `--dim` | `#71717a` | Meta / placeholders |
| `--ok` | `#10b981` | Semantic success only |
| `--err` | `#ef4444` | Semantic error only |

No brand accent color. Color is allowed **only** for semantic states (success/error/warning).
Selection: `#f5f5f5` on `#020202`.

## Selection policy
Chrome (nav, buttons, tabs, chips, labels, stats, covers) is NOT selectable.
Real content IS selectable: post bodies, comments, legal/blog prose (`.prose`),
input values and help texts (`.hint`), code blocks.

## Typography
- Sans: **Inter** (UI and prose)
- Mono: **JetBrains Mono** (tags, keyboard hints, numeric meta)
- No display font, no uppercase tracked micro-labels. Sentence case everywhere.
- Wordmark: lowercase `grocode_` in product chrome; `GroCode` in running text.

## Assets
- `public/brand/isotype.png` — white goat mark on transparent/dark. Navbar, favicon.
- `public/brand/logo.png` — full lockup for auth side panel and press.
- Favicon: isotype downscaled. Dark background app icon.

## Iconography
Inline SVG (stroke-based, 24px grid, ~2px stroke, round caps). No emoji as UI icons.

## Imagery
Default = initials avatars (light/mid/dark). Real photos only with explicit consent,
uploaded by the owner, stored in Supabase Storage `avatars` bucket (public read, owner write, 2 MB max).

## Motion
Ambient and subtle, under `prefers-reduced-motion: no-preference` + a `.js` gate.
No-JS and reduced-motion users get the full content statically. No parallax on text.

## Voice rules (marketing copy)
- Never invent metrics, user counts, testimonials or press. Empty/zero states are honest.
- Copy only promises what the product actually does. Demo content must be clearly labeled.
- No em dashes in UI copy.

## Launch blockers tied to brand/legal
- ToS/legal entity data (name, tax ID, address) not yet supplied.
- `support@grocode.dev` / `privacy@grocode.dev` mailboxes pending.
