# HailDepot Branding and Design System

Last updated with migration 015 and the design foundation (step 3a).

## Brand feel

Trustworthy and professional. People let tradespeople into their homes, so the
product should feel calm, clear and safe, like a good bank or Airbnb: plenty of
white space, one confident colour, honest wording, no clutter.

## Name and logo

- Name: **HailDepot** (written as one word in text, "Hail" in dark ink and "Depot" in teal in the wordmark).
- Logo: text wordmark for now. A proper logo can replace it later without touching the rest of the system.

## Icons

- **lucide-react only.** No emoji and no unicode symbols (including typed arrows) anywhere in the product.
- Standard size 16 px inside buttons and badges, 20 px in navigation, 24 px in empty states.
- Decorative icons get `aria-hidden="true"`.

## Colour

All colours are CSS variables defined in `src/app/globals.css`. Use the variable, not the hex.

| Variable | Value | Use |
| --- | --- | --- |
| `--hd-primary` | #1F6F8B | Main buttons, links, active navigation |
| `--hd-primary-hover` | #185A72 | Hover for primary |
| `--hd-primary-soft` | #EAF4F7 | Tinted backgrounds, active menu item |
| `--hd-ink` | #0B1F2A | Headings and strong text |
| `--hd-text` | #1F2937 | Body text |
| `--hd-muted` | #6B7280 | Secondary text |
| `--hd-border` / `--hd-border-strong` | #E5E7EB / #D1D5DB | Dividers, input borders |
| `--hd-surface` / `--hd-bg` | #FFFFFF / #F9FAFB | Cards / page background |
| `--hd-success` (+ `-soft`) | #166534 / #DCFCE7 | Completed, approved, verified |
| `--hd-warning` (+ `-soft`) | #B45309 / #FEF3C7 | Waiting, needs attention |
| `--hd-danger` (+ `-soft`) | #B91C1C / #FEE2E2 | Errors, decline, destructive actions |
| `--hd-info` (+ `-soft`) | #1D4ED8 / #DBEAFE | Neutral information |

Colour is never the only signal: status always has text (and usually an icon) too.

## Type

System font stack (fast, no download): `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
Page titles 1.8rem / weight 800, section titles 1.1rem / 800, body 0.95rem, small text 0.85rem.

## Shape and depth

Radius: 8 px (inputs, small buttons), 12 px (list items), 16 px (cards).
Shadows are soft and used sparingly: `--hd-shadow-sm` on cards, `--hd-shadow-lg` on floating things (toasts, menus).

## Shared components (`src/components/ui`)

| Component | Use |
| --- | --- |
| `Button` | `variant` primary / secondary / danger / ghost; `size` sm / md / lg; `icon`, `loading`, `href` |
| `Card` | White bordered surface |
| `Badge` | Status pill; `tone` neutral / primary / success / warning / danger / info |
| `Field` | Label + input/select/textarea + hint + error, wired for screen readers |
| `EmptyState` | Icon, title, description and optional action for empty lists |
| `Skeleton` | Shimmering placeholder while loading, instead of "Loading..." text |
| `Toast` (`useToast`) | Short messages: `toast.success(...)`, `toast.error(...)`. Never use `alert()` |

## Rules

1. New or restyled screens use the tokens and shared components above.
2. Every form field has a visible label; errors appear next to the field and are announced.
3. Loading shows a skeleton or spinner; empty lists show an `EmptyState`; failures show a clear message with a way to retry.
4. Keyboard focus is always visible (global `:focus-visible` ring).
5. Pages that are not built yet are shown greyed out with a "Soon" tag, never as links to a 404.
6. Mobile first: nothing may scroll sideways at 360 px wide.

## Migration plan (gradual, not a rewrite)

1. Foundation: tokens, shared components, toasts (done).
2. Tradespeople page, tradesperson profile and the public home page (done).
3. Dashboards, jobs and messages.
4. Build the Reviews and Settings pages; then Customers and Academy.

## Naming

- **Tradespeople** (bottom tab bar and Explore, `/tradespeople`): finding and booking a person. Page title: "Find a tradesperson".
- **Marketplace** (not live yet, "Soon"): the future shop for plumbing fixtures and materials, linked to estimates.
