# MedAssist AR — Design System (PROMPT 02)

A modern, clean, professional, friendly and trustworthy healthcare
interface: light by default, calm teal, generous spacing, subtle shadows,
no aggressive colours, no excessive gradients or glassmorphism, nothing
oversized or overloaded. Comfortable for long usage on small phones,
large phones, tablets and desktop (mobile-first).

Live showcase: run the app and open `/design-system` (linked discreetly
from the footer, not in the main navigation). It is an intentional,
kept internal route — not temporary scaffolding.

## Tokens

Single runtime source of truth: `src/styles/index.css` (`@theme` CSS
custom properties, consumed as Tailwind utilities such as `bg-primary`,
`text-text-primary`, `rounded-xl`, `shadow-card`).
`src/styles/tokens.ts` mirrors the values for code that needs them
(showcase swatches, future AR overlays). **Component code never contains
raw hex values** — only token utilities.

### Palette (exact brief colours)

| Token               | Value     | Usage                                          |
| ------------------- | --------- | ---------------------------------------------- |
| `primary`           | `#2A9D8F` | Large surfaces, icons, accents, chart fills    |
| `primary-dark`      | `#217C73` | Primary buttons, links, active nav, focus ring |
| `background`        | `#F7FAF9` | App background                                 |
| `surface`           | `#FFFFFF` | Cards, panels, inputs                          |
| `surface-secondary` | `#EDF5F3` | Quiet fills, tab track, hover                  |
| `text-primary`      | `#243B3A` | Headings and body text                         |
| `text-secondary`    | `#738583` | Large or decorative text only (see contrast)   |
| `border`            | `#E3ECE9` | Hairlines, card borders                        |
| `success`           | `#3A9D75` | Success icons/fills                            |
| `warning`           | `#E9A23B` | Warning icons/fills                            |
| `error`             | `#D96B6B` | Error icons/fills                              |
| `accent`            | `#A8DCCF` | Soft highlights, selection, hover borders      |

### Derived accessible variants

The brief palette is kept exact. Where a colour cannot carry small text
at WCAG AA (4.5:1), a derived variant is defined instead of silently
changing the palette:

| Token                             | Value                 | Purpose                                      |
| --------------------------------- | --------------------- | -------------------------------------------- |
| `primary-darker`                  | `#1B655D`             | Primary hover/active                         |
| `text-secondary-strong`           | `#526B68`             | Small secondary text, placeholders, captions |
| `success-strong` / `success-soft` | `#256B4E` / `#EAF5F0` | Success text on soft fill                    |
| `warning-strong` / `warning-soft` | `#8A5A12` / `#FCF1DE` | Warning text on soft fill                    |
| `error-strong` / `error-soft`     | `#A63D3D` / `#FAECEC` | Error text, danger button                    |
| `info-soft`                       | `#E6F2F0`             | Info/primary soft fill                       |

### Measured contrast (WCAG 2.x relative luminance)

| Pair                                | Ratio   | Verdict                                   |
| ----------------------------------- | ------- | ----------------------------------------- |
| text-primary on background          | 11.35:1 | AAA body text                             |
| text-primary on surface             | 11.92:1 | AAA body text                             |
| text-primary on surface-secondary   | 10.76:1 | AAA body text                             |
| text-primary on accent              | 7.84:1  | AAA                                       |
| white on primary-dark (buttons)     | 5.01:1  | AA                                        |
| primary-dark on background (links)  | 4.77:1  | AA                                        |
| primary-dark on surface             | 5.01:1  | AA                                        |
| text-secondary-strong on background | 5.46:1  | AA small text                             |
| text-secondary-strong on surface    | 5.73:1  | AA small text                             |
| success-strong on success-soft      | 5.72:1  | AA                                        |
| warning-strong on warning-soft      | 5.29:1  | AA                                        |
| error-strong on error-soft          | 5.61:1  | AA                                        |
| white on primary                    | 3.32:1  | Large/decorative only — never button text |
| text-secondary on background        | 3.70:1  | Large/decorative only                     |
| success / error on surface          | 3.35:1  | Icons/fills only, text uses `-strong`     |
| warning on surface                  | 2.17:1  | Icons/fills only, text uses `-strong`     |

Rules that follow from the measurements:

- Primary buttons use `primary-dark` (hover `primary-darker`), never
  white text on `primary`.
- Small secondary text, captions and placeholders use
  `text-secondary-strong`; `text-secondary` is for large/decorative use.
- Status text always uses the `-strong` variant on the `-soft` fill, and
  status is never carried by colour alone (icon + text accompany it).
- Focus ring: 3px `primary-dark`, 2px offset — 4.77:1 on background,
  above the 3:1 non-text requirement.

## Typography

Inter Variable, bundled via `@fontsource-variable/inter` (no Google
Fonts runtime request). Roles are CSS classes in `index.css`; sizes are
`--text-*` tokens.

| Class           | Size / line-height       | Weight | Use                                  |
| --------------- | ------------------------ | ------ | ------------------------------------ |
| `type-display`  | 40px / 1.1               | 700    | Hero headline (desktop)              |
| `type-h1`       | 32px / 1.15              | 700    | Page titles                          |
| `type-h2`       | 24px / 1.25              | 600    | Section titles, modal titles         |
| `type-h3`       | 18px / 1.35              | 600    | Card titles                          |
| `type-body`     | 16px / 1.6               | 400    | Body text                            |
| `type-body-sm`  | 14px / 1.55              | 400    | Secondary body, alerts               |
| `type-label`    | 14px / 1.4               | 500    | Form labels, button-adjacent labels  |
| `type-caption`  | 12px / 1.45              | 400    | Hints, timestamps (secondary-strong) |
| `type-overline` | 12px, tracked, uppercase | 600    | Eyebrow labels                       |

## Spacing, radius, shadows, breakpoints

- Spacing: Tailwind 4px scale; comfortable defaults — page padding
  16px (24px ≥640px), card padding 20px, section gaps 24–40px.
  Interactive targets are at least 44px tall/wide on mobile.
- Radius: `sm` 8px, `md` 12px (inputs), `lg` 16px (alerts, menus),
  `xl` 20px (cards, modals), `full` for pills/buttons/nav.
- Shadows: `shadow-card` (resting), `shadow-raised` (hover, menus,
  tooltips), `shadow-overlay` (modals). Always subtle, tinted with
  text-primary.
- Breakpoints (mobile-first): base small phones, `sm` 640px large
  phones/small tablets (top nav replaces bottom nav), `md` 768px
  tablets, `lg` 1024px desktop. Content column max-width 1024px.
- Motion: short transitions only; `prefers-reduced-motion` disables
  animation/transition and smooth scrolling (skeleton pulse included).

## Components (`src/components/ui`, exported from `index.ts`)

| Component        | Notes                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `Button`         | primary/secondary/ghost/danger; sm/md/lg; loading (spinner + `aria-busy`, disabled); icon; fullWidth |
| `IconButton`     | `aria-label` required by type; ≥44px target                                                          |
| `Input`          | label + helper + error wired with `aria-describedby`/`aria-invalid`; required marker; optional icon  |
| `SearchInput`    | search icon, clear button, Escape clears and keeps focus                                             |
| `Card`           | surface + border + `shadow-card`; padding scale; `interactive` hover lift                            |
| `Badge`          | primary/neutral/success/warning/error/info, soft fill + strong text                                  |
| `Modal`          | overlay + Escape close, focus trap, initial + return focus, `aria-modal`, bottom-sheet on mobile     |
| `Dialog`         | confirm pattern on Modal, optional destructive action                                                |
| `Dropdown`       | listbox semantics, arrows/Enter/Escape, click-outside close, disabled options                        |
| `Tabs`           | tablist/tab/tabpanel, arrow/Home/End navigation, roving tabindex                                     |
| `Skeleton`       | text/rect/circle pulse, `aria-hidden`, reduced-motion safe                                           |
| `EmptyState`     | icon, title, description, optional action                                                            |
| `LoadingSpinner` | `role="status"` with sr-only label, sizes                                                            |
| `Alert`          | info/success/warning/error; `role="alert"` for warning/error, `status` otherwise; optional dismiss   |
| `Tooltip`        | hover + focus, `role="tooltip"`, Escape dismisses                                                    |

Accessibility rules for every component: semantic HTML first, visible
`:focus-visible` ring, full keyboard operation, ≥44px touch targets,
AA contrast per the table above, no colour-only meaning.

## Do / Don't

- Do use token utilities and the `type-*` classes; don't add hex values,
  ad-hoc greys, or one-off font sizes in components.
- Do keep surfaces light and calm; don't introduce a dark default,
  aggressive colours, heavy gradients or glassmorphism.
- Do reuse a UI component before creating a new one; extend variants
  instead of forking styles.
- Don't present placeholder features or example data as real medical
  functionality; the educational disclaimer stays visible.
