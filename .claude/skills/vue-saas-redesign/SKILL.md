---
name: vue-saas-redesign
description: Redesign a Vue 3 app's UI shell into a modern SaaS-style interface - a fixed dark left sidebar navigation in place of a top nav bar, a slim top bar for page-level controls, a consistent spacing/type/color token system, and a polished, professional finish across every view, with a responsive off-canvas drawer on small screens. Use this whenever someone wants to modernize, restyle, "make it look like Linear/Stripe/Vercel", move navigation to a sidebar, fix inconsistent spacing, or give a Vue 3 (vue-router) frontend a professional dashboard look - even if they only say the nav feels cramped or the app looks dated.
---

# Vue 3 SaaS Redesign

Turn an existing Vue 3 app into a clean SaaS-style product: dark sidebar on the left, content on a light canvas, one spacing scale, one type scale, and components that look like they belong to the same system.

This is a **visual refactor**, not a rewrite. Users should be able to do everything they could before, in the same places they'd expect, with the same data. Routes, API calls, state, i18n keys and business logic stay put. What changes is the shell, the tokens, and the styling.

## The target look

```
+----------------+---------------------------------------------+
|  [logo] Name   |  Page title / breadcrumb      [lang] [user] |  <- topbar (56px), sticky
|                +---------------------------------------------+
|  MAIN          |  (page-level filters / toolbar, if any)      |
|  > Overview    |                                             |
|    Inventory   |  Page header: H1 + one-line description     |
|    Orders      |                                             |
|  ANALYTICS     |  [stat] [stat] [stat] [stat]                |
|    Reports     |                                             |
|                |  +-----------------------------------------+|
|                |  | Card title                     actions  ||
|  ------------  |  | table / chart                           ||
|  [avatar] user |  +-----------------------------------------+|
+----------------+---------------------------------------------+
   248px, #0f172a          #f8fafc canvas, max-width ~1400px
```

Below ~900px the sidebar leaves the layout and becomes an off-canvas drawer opened by a hamburger in the topbar.

## Workflow

### 1. Audit before touching anything

Read enough to know where things live. You're looking for:

- **The shell**: usually `src/App.vue` or a `layouts/` component. Find the top nav, logo, and any global controls in it (language switcher, profile menu, search, filter bar, notifications).
- **Navigation source**: `<router-link>`s in the header and the route list in `src/main.js` / `src/router/`. Note any nav label that's hard-coded rather than translated.
- **Global styles**: where shared classes (`.card`, `.stat-card`, `.badge`, `.page-header`, tables) are defined, usually an unscoped `<style>` in App.vue or a `main.css`/`style.css`. Note existing colors so the redesign extends the palette instead of fighting it.
- **Project rules**: read `CLAUDE.md` (root and `client/`) and `.claude/agents/`. If the project says .vue work must go to a specific agent, or bans emojis, or prescribes a palette, those rules win over anything here.
- **Dependencies**: check `package.json`. Don't add a UI kit, icon package, or CSS framework unless one is already installed - inline SVG icons are enough and avoid a dependency the user didn't ask for.

Write down (for yourself) the list of nav items, the controls that live in the header, and the global class names in use. Every one of them must have a home after the redesign.

### 2. Establish design tokens

Create one source of truth for the visual system as CSS custom properties, loaded globally (a `src/styles/tokens.css` imported in `main.js`, or the top of the global `<style>` block if that's how the project does it). Start from `references/tokens.css` and adapt colors to the project's existing palette - if the app already uses slate/blue, keep it.

Why tokens first: inconsistent spacing is almost always caused by each component picking its own numbers. Once `--space-*`, `--radius-*`, `--shadow-*` and the text sizes exist, the polish pass becomes "replace literals with tokens", which is mechanical and reviewable.

Spacing uses a 4px base: 4, 8, 12, 16, 20, 24, 32, 40, 48. Anything else in the redesigned CSS is a smell.

### 3. Build the sidebar

Create `src/components/AppSidebar.vue` (or `layout/` if the project has that folder). `references/AppSidebar.vue` is a working starting point - adapt it, don't paste blindly.

- **Nav items come from one array** (`{ to, labelKey or label, icon, section }`), rendered with `<router-link>`. Keep every existing destination and its label source; if labels were i18n keys, keep using `t()`. Group into a couple of sections only when the app has enough items to warrant it (roughly 6+).
- **Active state**: rely on `router-link-active` / `router-link-exact-active`. Use exact matching for `/` so Overview isn't always lit. Active item: lighter background (`rgba(255,255,255,.08)`), white text, and a 3px accent bar on the left.
- **Icons**: small inline SVG components (18px, `stroke="currentColor"`, 1.75 stroke width) so they inherit color. Pick a recognizable icon per item (grid for overview, box for inventory, cart/list for orders, dollar/chart for finance, trend line for forecasts, refresh/truck for restocking, file for reports).
- **Brand block** at the top (existing logo/company name), **user block** at the bottom if the app has a profile menu - otherwise leave the profile menu in the topbar.
- **Accessibility**: `<nav aria-label="Main">`, visible focus ring (`:focus-visible` outline using the accent), `aria-current="page"` comes free with router-link.

### 4. Restructure the shell

Rewrite the shell template into:

```html
<div class="app-shell" :class="{ 'sidebar-open': sidebarOpen }">
  <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />
  <div class="app-main">
    <header class="app-topbar">...hamburger (mobile), page title, existing global controls...</header>
    <!-- existing global filter bar / toolbar, if any, goes here -->
    <main class="app-content"><router-view /></main>
  </div>
  <div v-if="sidebarOpen" class="sidebar-backdrop" @click="sidebarOpen = false" />
  <!-- existing global modals stay at the end, unchanged -->
</div>
```

- Layout: CSS grid `grid-template-columns: var(--sidebar-width) 1fr`, sidebar `position: sticky; top: 0; height: 100vh`, `.app-main` `min-width: 0` (otherwise wide tables blow out the grid).
- **Move, don't delete**: language switcher, profile menu, notifications go to the topbar right side. A global filter bar becomes a sticky sub-bar under the topbar, restyled with tokens. Modals and their event wiring are untouched.
- Page title in the topbar can be derived from the active nav item - cheap and makes the shell feel finished.

### 5. Responsive drawer

At `max-width: 900px`: the grid collapses to one column, the sidebar becomes `position: fixed`, translated off-screen, sliding in when `.sidebar-open` is set, above a semi-transparent backdrop. Show a hamburger button (with `aria-label`, `aria-expanded`) in the topbar only at this size.

Close the drawer on route change (`watch(() => route.path, ...)`), on backdrop click, and on Escape. Without the route-change close, tapping a nav link leaves the drawer covering the page, which is the most common bug here.

### 6. Polish pass across every view

Go through each view and shared component and bring it onto the system. See `references/polish-checklist.md` for the full list; the core of it:

- Replace hard-coded paddings/margins/gaps/radii/shadows/font sizes with tokens.
- One page-header pattern everywhere (H1 24px/600 + muted description, 24px below).
- Cards: white, 1px `--color-border`, `--radius-lg`, `--shadow-sm`, 20-24px padding, header row with title left and actions right.
- Stat cards: label (12px uppercase muted) over value (28px/600, tabular numerals).
- Tables: sticky-feeling header (muted 12px uppercase, light background), 12px vertical cell padding, row hover, numbers right-aligned with `font-variant-numeric: tabular-nums`.
- Buttons/inputs/selects: one height (36px), one radius, visible focus ring.
- Badges: pill, 12px, soft background + strong text from the status palette.

Prefer editing the existing shared classes (so every view benefits) over adding new per-view overrides. If a view has scoped styles that duplicate global ones with different numbers, delete the duplicates rather than adding a third version.

### 7. Verify

Don't call it done from reading the code. Run it and look:

1. `npm run build` (or the project's build) must pass.
2. With the dev server running, load **every route** at desktop width (~1440px) and mobile width (~390px). Prefer a Playwright MCP or browser tool if the session has one. Otherwise use the Playwright CLI driving the installed Chrome (no browser download needed):
   ```bash
   npx -y playwright@1 screenshot --channel chrome --viewport-size "1440, 900" --wait-for-timeout 1500 http://localhost:3000/orders orders-desktop.png
   npx -y playwright@1 screenshot --channel chrome --viewport-size "390, 844" --wait-for-timeout 1500 http://localhost:3000/orders orders-mobile.png
   ```
   Don't rely on plain `chrome --headless --window-size=390,...`: headless Chrome won't render narrower than ~500px, so those "mobile" shots silently show a tablet layout. Also capture one shot with the drawer open on mobile, since that state is otherwise never seen.
3. Check: sidebar visible and active item correct on each route; no horizontal scroll on desktop; drawer opens/closes on mobile and closes after navigating; header controls (language, profile, filters) still work; no new console errors.
4. If the app has i18n, switch language once - longer labels are where sidebars break.

### 8. Report

Tell the user what changed (shell, new files, tokens, views touched), how to see it, and anything you deliberately left alone. Keep the summary short and concrete; screenshots beat prose if you can attach them.

## Things that go wrong

- **Overview always active**: `/` matches every route unless exact.
- **Content wider than viewport**: missing `min-width: 0` on the main grid column, or tables without an `overflow-x: auto` wrapper.
- **Double scrollbars**: don't make both `.app-main` and `body` scroll containers; let the document scroll and keep the sidebar sticky.
- **Lost features**: a control that lived in the old header and has no home now. Re-check the audit list from step 1.
- **Scoped style leakage**: global shell styles in a scoped block won't reach child components; shared tokens and base classes belong in global CSS.
