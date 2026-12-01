import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

/*
 * Collapsed/expanded state for the sidebar icon rail.
 *
 * Size classes (must match the CSS breakpoints in App.vue / AppSidebar.vue):
 *   mobile  (<= 900px)        -> off-canvas drawer, collapse state is ignored
 *   medium  (901px - 1280px)  -> defaults to collapsed
 *   desktop (> 1280px)        -> defaults to expanded
 *
 * An explicit toggle is stored per size class, so collapsing on a laptop-width
 * window doesn't force the rail on a wide monitor (and vice versa).
 */
const STORAGE_KEY = 'sidebar-collapsed'
const MEDIUM_QUERY = '(min-width: 901px) and (max-width: 1280px)'
const DESKTOP_QUERY = '(min-width: 1281px)'

const DEFAULTS = { medium: true, desktop: false }

// Storage can throw (private mode, blocked site data); fall back to defaults.
const readPrefs = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const writePrefs = (prefs) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    /* non-essential: the toggle still works for this session */
  }
}

const currentSizeClass = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'desktop'
  if (window.matchMedia(DESKTOP_QUERY).matches) return 'desktop'
  if (window.matchMedia(MEDIUM_QUERY).matches) return 'medium'
  return 'mobile'
}

export function useSidebarCollapse() {
  // Resolved synchronously so the first paint already has the right width (no flash).
  const sizeClass = ref(currentSizeClass())
  const prefs = ref(readPrefs())

  // Mobile always reports "not collapsed": the drawer shows full labels.
  const collapsed = computed(() => {
    if (sizeClass.value === 'mobile') return false
    const stored = prefs.value[sizeClass.value]
    return typeof stored === 'boolean' ? stored : DEFAULTS[sizeClass.value]
  })

  const toggleCollapsed = () => {
    if (sizeClass.value === 'mobile') return
    prefs.value = { ...prefs.value, [sizeClass.value]: !collapsed.value }
    writePrefs(prefs.value)
  }

  const mediaLists = []
  const onChange = () => { sizeClass.value = currentSizeClass() }

  onMounted(() => {
    if (!window.matchMedia) return
    for (const q of [MEDIUM_QUERY, DESKTOP_QUERY]) {
      const mql = window.matchMedia(q)
      mql.addEventListener('change', onChange)
      mediaLists.push(mql)
    }
  })

  onBeforeUnmount(() => {
    mediaLists.forEach(mql => mql.removeEventListener('change', onChange))
  })

  return { collapsed, toggleCollapsed }
}
