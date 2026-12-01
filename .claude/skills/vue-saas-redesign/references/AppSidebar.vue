<!--
  Reference sidebar for the SaaS redesign. Adapt to the project:
  - replace NAV_ITEMS with the app's real routes and label source (t() keys or plain labels)
  - drop sections if the app has only a handful of items
  - swap the brand block for the project's logo/company name
  Requires tokens.css to be loaded globally.
-->
<template>
  <aside class="app-sidebar" :class="{ open }" aria-label="Sidebar">
    <div class="sidebar-brand">
      <div class="brand-mark" aria-hidden="true">{{ brandInitial }}</div>
      <div class="brand-text">
        <span class="brand-name">{{ brandName }}</span>
        <span v-if="brandSubtitle" class="brand-subtitle">{{ brandSubtitle }}</span>
      </div>
      <button class="sidebar-close" type="button" aria-label="Close navigation" @click="$emit('close')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>

    <nav class="sidebar-nav" aria-label="Main">
      <div v-for="section in sections" :key="section.name" class="nav-section">
        <div v-if="section.name" class="nav-section-label">{{ section.name }}</div>
        <router-link
          v-for="item in section.items"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :exact-active-class="item.exact ? 'is-active' : ''"
          :active-class="item.exact ? '' : 'is-active'"
        >
          <span class="nav-icon" aria-hidden="true" v-html="item.icon" />
          <span class="nav-label">{{ item.label }}</span>
        </router-link>
      </div>
    </nav>

    <div class="sidebar-footer">
      <slot name="footer" />
    </div>
  </aside>
</template>

<script>
import { computed } from 'vue'

// 18px stroke icons; they inherit color via currentColor.
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`

export const ICONS = {
  grid: icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  box: icon('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>'),
  list: icon('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>'),
  dollar: icon('<path d="M12 2v20"/><path d="M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>'),
  trend: icon('<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>'),
  refresh: icon('<path d="M21 12a9 9 0 01-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0115.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>'),
  file: icon('<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
  settings: icon('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>')
}

export default {
  name: 'AppSidebar',
  props: {
    open: { type: Boolean, default: false },
    brandName: { type: String, required: true },
    brandSubtitle: { type: String, default: '' },
    // [{ to, label, icon (svg string), section?, exact? }]
    items: { type: Array, required: true }
  },
  emits: ['close'],
  setup(props) {
    const brandInitial = computed(() => props.brandName.trim().charAt(0).toUpperCase())

    // Preserve the order sections first appear in.
    const sections = computed(() => {
      const map = new Map()
      for (const item of props.items) {
        const name = item.section || ''
        if (!map.has(name)) map.set(name, [])
        map.get(name).push(item)
      }
      return [...map].map(([name, items]) => ({ name, items }))
    })

    return { brandInitial, sections }
  }
}
</script>

<style scoped>
.app-sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  width: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  border-right: 1px solid var(--sidebar-border);
  z-index: 40;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-height);
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--sidebar-border);
}
.brand-mark {
  width: 28px; height: 28px;
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: #fff;
  display: grid; place-items: center;
  font-weight: 700; font-size: var(--text-sm);
}
.brand-text { display: flex; flex-direction: column; min-width: 0; }
.brand-name { color: #fff; font-weight: 600; font-size: var(--text-base); line-height: var(--leading-tight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.brand-subtitle { color: var(--sidebar-section); font-size: var(--text-xs); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sidebar-close { display: none; margin-left: auto; background: none; border: 0; color: var(--sidebar-text); cursor: pointer; padding: var(--space-1); border-radius: var(--radius-sm); }

.sidebar-nav { flex: 1; overflow-y: auto; padding: var(--space-4) var(--space-3); }
.nav-section + .nav-section { margin-top: var(--space-5); }
.nav-section-label {
  padding: 0 var(--space-3) var(--space-2);
  font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase;
  color: var(--sidebar-section);
}
.nav-item {
  position: relative;
  display: flex; align-items: center; gap: var(--space-3);
  height: 36px;
  padding: 0 var(--space-3);
  margin-bottom: 2px;
  border-radius: var(--radius-md);
  color: var(--sidebar-text);
  font-size: var(--text-base); font-weight: 500;
  text-decoration: none;
  transition: background var(--transition), color var(--transition);
}
.nav-item:hover { background: var(--sidebar-item-hover); color: #e2e8f0; }
.nav-item.is-active { background: var(--sidebar-item-active); color: var(--sidebar-text-active); }
.nav-item.is-active::before {
  content: ""; position: absolute; left: -12px; top: 8px; bottom: 8px; width: 3px;
  border-radius: 0 3px 3px 0; background: var(--color-accent);
}
.nav-item:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.nav-icon { display: inline-flex; flex-shrink: 0; }
.nav-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.sidebar-footer { padding: var(--space-3); border-top: 1px solid var(--sidebar-border); }
.sidebar-footer:empty { display: none; }

@media (max-width: 900px) {
  .app-sidebar {
    position: fixed; left: 0; top: 0;
    transform: translateX(-100%);
    transition: transform 200ms ease;
    box-shadow: var(--shadow-lg);
  }
  .app-sidebar.open { transform: translateX(0); }
  .sidebar-close { display: inline-flex; }
}
</style>
