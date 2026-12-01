# Polish checklist

Work through this per view after the shell is in place. Prefer fixing the shared/global class once over per-view overrides.

## Spacing
- [ ] Every padding/margin/gap uses a `--space-*` token (4px scale). Remove odd values like 10px, 15px, 18px, 30px.
- [ ] Page content: `padding: var(--space-8)` desktop, `var(--space-4)` mobile; `max-width: var(--content-max-width)`.
- [ ] Vertical rhythm between page sections: `var(--space-6)`.
- [ ] Grids (stat cards, chart cards): `gap: var(--space-4)` or `var(--space-6)`, consistent across views.

## Typography
- [ ] Page title 24px/600, letter-spacing -0.01em; description 14px muted, `margin-top: var(--space-1)`.
- [ ] Card titles 15px/600.
- [ ] Body/table text 14px; labels/meta 12-13px muted.
- [ ] Numbers in stats and tables: `font-variant-numeric: tabular-nums`.
- [ ] No more than ~5 distinct font sizes in the whole app.

## Surfaces
- [ ] Cards: `--color-surface`, `1px solid var(--color-border)`, `--radius-lg`, `--shadow-sm`, padding `--space-5`/`--space-6`.
- [ ] Card header: flex, title left, actions right, `margin-bottom: var(--space-4)`; no heavy divider unless content is a table.
- [ ] Hover lift only on clickable cards (and subtle: `--shadow-md`, no translate > 1px).

## Tables
- [ ] Wrapped in a container with `overflow-x: auto`.
- [ ] Header cells: `--text-xs`, uppercase, `letter-spacing: .04em`, `--color-text-muted`, `--color-surface-muted` background.
- [ ] Cells: `padding: var(--space-3) var(--space-4)`; row border `--color-border`; row hover `--color-surface-muted`.
- [ ] Numeric columns right-aligned.

## Charts
- [ ] Chart cards keep their charts inside the card at 390px: stack side-by-side chart grids below ~900px, and let wide time-series charts scroll horizontally inside the card instead of widening the page.
- [ ] Legends and card headers wrap rather than overflow.
- [ ] Chart colors use the accent/status tokens so they match the rest of the UI.

## Controls
- [ ] Buttons, inputs, selects share `height: var(--control-height)`, `--radius-md`, `--text-base`.
- [ ] Primary button: `--color-text` (slate-900) or accent background, white text; secondary: white with border.
- [ ] Every interactive element has a `:focus-visible` style using `--focus-ring`.
- [ ] Disabled state: reduced opacity + `cursor: not-allowed`.

## Badges & status
- [ ] Pill shape (`--radius-full`), `--text-xs`, 600 weight, `padding: 2px var(--space-2)`.
- [ ] Use `*-soft` background with the matching strong text color; same mapping on every view.

## Shell
- [ ] Topbar: `--topbar-height`, white, bottom border, sticky; title left, global controls right.
- [ ] Any global filter bar sits under the topbar, same horizontal padding as content.
- [ ] Modals use `--radius-lg`, `--shadow-lg`, backdrop `rgba(15,23,42,.5)`.

## Hygiene
- [ ] No emoji in UI if the project forbids them.
- [ ] New user-facing strings added to every locale file if the app has i18n.
- [ ] No duplicated style blocks left behind (delete superseded per-view styles).
