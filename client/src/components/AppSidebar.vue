<template>
  <aside class="app-sidebar" :class="{ open, 'is-collapsed': collapsed }" :aria-label="t('nav.aria.sidebar')">
    <div class="sidebar-brand">
      <div class="brand-mark" :title="collapsed ? t('nav.companyName') : null" aria-hidden="true">{{ brandInitial }}</div>
      <div class="brand-text">
        <span class="brand-name">{{ t('nav.companyName') }}</span>
        <span class="brand-subtitle">{{ t('nav.subtitle') }}</span>
      </div>
      <button
        class="sidebar-close"
        type="button"
        :aria-label="t('nav.aria.closeMenu')"
        @click="$emit('close')"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>

    <nav class="sidebar-nav" :aria-label="t('nav.aria.main')">
      <div v-for="section in sections" :key="section.key" class="nav-section">
        <!-- In the icon rail this label is visually hidden (a divider stands in) but stays readable to screen readers -->
        <div class="nav-section-label">{{ t(section.labelKey) }}</div>
        <router-link
          v-for="item in section.items"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :exact-active-class="item.exact ? 'is-active' : ''"
          :active-class="item.exact ? '' : 'is-active'"
        >
          <span class="nav-icon" aria-hidden="true" v-html="item.icon" />
          <!-- Doubles as the hover/focus tooltip in the collapsed rail, so the link keeps its accessible name -->
          <span class="nav-label">{{ t(item.labelKey) }}</span>
        </router-link>
      </div>
    </nav>

    <!-- Collapse toggle: only meaningful above the drawer breakpoint (hidden in the drawer) -->
    <div class="sidebar-footer">
      <button
        class="collapse-toggle"
        type="button"
        :aria-expanded="collapsed ? 'false' : 'true'"
        :aria-label="collapsed ? t('nav.aria.expandSidebar') : t('nav.aria.collapseSidebar')"
        @click="$emit('toggle-collapse')"
      >
        <svg class="collapse-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M9 4v16" />
          <path class="collapse-chevron" d="M15.5 10l-2 2 2 2" />
        </svg>
        <span class="nav-label collapse-label" aria-hidden="true">{{ collapsed ? t('nav.aria.expandSidebar') : t('nav.aria.collapseSidebar') }}</span>
      </button>
    </div>
  </aside>
</template>

<script>
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'

// 18px stroke icons that inherit color through currentColor.
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`

const ICONS = {
  grid: icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  box: icon('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'),
  cart: icon('<circle cx="9" cy="20" r="1.25"/><circle cx="18" cy="20" r="1.25"/><path d="M2 3h3l2.6 12.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21 8H6"/>'),
  truck: icon('<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
  trend: icon('<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>'),
  dollar: icon('<path d="M12 2v20"/><path d="M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>'),
  file: icon('<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>')
}

/*
 * Single source of truth for navigation. App.vue also reads this to derive
 * the topbar title, so a new page only needs one entry here.
 */
export const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.overview', icon: ICONS.grid, section: 'operations', exact: true },
  { to: '/inventory', labelKey: 'nav.inventory', icon: ICONS.box, section: 'operations' },
  { to: '/orders', labelKey: 'nav.orders', icon: ICONS.cart, section: 'operations' },
  { to: '/restocking', labelKey: 'nav.restocking', icon: ICONS.truck, section: 'operations' },
  { to: '/demand', labelKey: 'nav.demandForecast', icon: ICONS.trend, section: 'planning' },
  { to: '/spending', labelKey: 'nav.finance', icon: ICONS.dollar, section: 'planning' },
  { to: '/reports', labelKey: 'nav.reports', icon: ICONS.file, section: 'planning' }
]

export const NAV_SECTIONS = {
  operations: 'nav.sections.operations',
  planning: 'nav.sections.planning'
}

export default {
  name: 'AppSidebar',
  props: {
    open: { type: Boolean, default: false },
    // Icon-rail mode; App.vue only sets it above the 900px drawer breakpoint
    collapsed: { type: Boolean, default: false }
  },
  emits: ['close', 'toggle-collapse'],
  setup() {
    const { t } = useI18n()

    const brandInitial = computed(() => t('nav.companyName').trim().charAt(0).toUpperCase())

    // Group items by section, preserving first-seen order.
    const sections = computed(() => {
      const map = new Map()
      for (const item of NAV_ITEMS) {
        if (!map.has(item.section)) map.set(item.section, [])
        map.get(item.section).push(item)
      }
      return [...map].map(([key, items]) => ({ key, labelKey: NAV_SECTIONS[key], items }))
    })

    return { t, brandInitial, sections }
  }
}
</script>

<style scoped>
.app-sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  /* Inherits --sidebar-current-width from .app-shell so it animates with the grid column */
  width: var(--sidebar-current-width, var(--sidebar-width));
  display: flex;
  flex-direction: column;
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  z-index: 40;
  transition: width 200ms ease;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-height);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--sidebar-border);
  flex-shrink: 0;
}

.brand-mark {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: var(--weight-semibold);
  font-size: var(--text-sm);
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-name {
  color: #fff;
  font-weight: var(--weight-semibold);
  font-size: var(--text-base);
  line-height: var(--leading-tight);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-subtitle {
  color: var(--sidebar-section);
  font-size: var(--text-xs);
  line-height: var(--leading-tight);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-close {
  display: none;
  margin-left: auto;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  background: none;
  border: 0;
  color: var(--sidebar-text);
  cursor: pointer;
  border-radius: var(--radius-md);
  flex-shrink: 0;
}
.sidebar-close:hover {
  background: var(--sidebar-item-hover);
  color: #fff;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-4) var(--space-3);
}

.nav-section + .nav-section {
  margin-top: var(--space-6);
}

.nav-section-label {
  padding: 0 var(--space-3) var(--space-2);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--sidebar-section);
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 36px;
  padding: 0 var(--space-3);
  margin-bottom: 2px;
  border-radius: var(--radius-md);
  color: var(--sidebar-text);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  text-decoration: none;
  transition: background var(--transition), color var(--transition);
}

.nav-item:hover {
  background: var(--sidebar-item-hover);
  color: #e2e8f0;
}

.nav-item.is-active {
  background: var(--sidebar-item-active);
  color: var(--sidebar-text-active);
}

/* Accent bar sits flush against the sidebar edge */
.nav-item.is-active::before {
  content: "";
  position: absolute;
  left: calc(-1 * var(--space-3));
  top: var(--space-2);
  bottom: var(--space-2);
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--color-accent);
}

.nav-item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-accent);
}

.nav-icon {
  display: inline-flex;
  flex-shrink: 0;
}

.nav-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---------- Footer / collapse toggle ---------- */
.sidebar-footer {
  padding: var(--space-3);
  border-top: 1px solid var(--sidebar-border);
}

.collapse-toggle {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  height: 36px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-md);
  background: none;
  color: var(--sidebar-text);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition: background var(--transition), color var(--transition);
}

.collapse-toggle:hover {
  background: var(--sidebar-item-hover);
  color: #e2e8f0;
}

.collapse-toggle:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-accent);
}

.collapse-icon {
  flex-shrink: 0;
}

.collapse-chevron {
  transform-origin: 14.5px 12px;
  transition: transform 200ms ease;
}

/* ---------- Collapsed icon rail (desktop/medium only; the drawer ignores it) ---------- */
@media (min-width: 901px) {
  .app-sidebar.is-collapsed .sidebar-brand {
    justify-content: center;
    padding: 0;
  }

  .app-sidebar.is-collapsed .brand-text {
    display: none;
  }

  /* Tooltips extend past the 64px rail, so the nav can't clip overflow here */
  .app-sidebar.is-collapsed .sidebar-nav {
    overflow: visible;
  }

  /* Keep the section label for screen readers, replace it visually with a divider */
  .app-sidebar.is-collapsed .nav-section-label {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  .app-sidebar.is-collapsed .nav-section + .nav-section {
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--sidebar-border);
  }

  .app-sidebar.is-collapsed .nav-item,
  .app-sidebar.is-collapsed .collapse-toggle {
    justify-content: center;
    padding: 0;
    gap: 0;
  }

  /* Chevron flips to point outward when the rail can be expanded */
  .app-sidebar.is-collapsed .collapse-chevron {
    transform: scaleX(-1);
  }

  /*
   * The label becomes a tooltip to the right of the rail. It stays in the DOM
   * (opacity, not display:none) so it is still the link's accessible name.
   */
  .app-sidebar.is-collapsed .nav-label {
    position: absolute;
    left: calc(100% + var(--space-3));
    top: 50%;
    transform: translate(-4px, -50%);
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--color-text);
    color: #fff;
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    box-shadow: var(--shadow-menu);
    opacity: 0;
    pointer-events: none;
    overflow: visible;
    text-overflow: clip;
    z-index: 70;
    transition: opacity var(--transition), transform var(--transition);
  }

  .app-sidebar.is-collapsed .nav-item:hover .nav-label,
  .app-sidebar.is-collapsed .nav-item:focus-visible .nav-label,
  .app-sidebar.is-collapsed .collapse-toggle:hover .nav-label,
  .app-sidebar.is-collapsed .collapse-toggle:focus-visible .nav-label {
    opacity: 1;
    transform: translate(0, -50%);
  }
}

@media (max-width: 900px) {
  .app-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 60;
    transform: translateX(-100%);
    /* Hidden from tab order when closed; visibility flips after the slide-out ends */
    transition: transform 200ms ease, visibility 0s linear 200ms;
    visibility: hidden;
  }
  .app-sidebar.open {
    transform: translateX(0);
    visibility: visible;
    transition: transform 200ms ease, visibility 0s;
    box-shadow: var(--shadow-drawer);
  }
  .sidebar-close {
    display: inline-flex;
  }
  /* The drawer always shows full labels, so there is nothing to collapse */
  .sidebar-footer {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-sidebar,
  .collapse-chevron,
  .nav-label { transition: none !important; }
}
</style>
