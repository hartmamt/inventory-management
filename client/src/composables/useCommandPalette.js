import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import { NAV_ITEMS } from '../components/AppSidebar.vue'
import { useI18n } from './useI18n'
import { useFilters } from './useFilters'
import { formatCurrency } from '../utils/currency'

// Shared open state (singleton) so any component can open the palette.
const isOpen = ref(false)

// Short aliases for `goto`. Keys are the route path minus the slash; labels from the
// sidebar (in the current language) are also accepted, so "goto finance" and
// "goto 財務" both work.
const ROUTE_ALIASES = {
  overview: '/', dashboard: '/', home: '/',
  inventory: '/inventory', stock: '/inventory',
  orders: '/orders',
  restocking: '/restocking', restock: '/restocking',
  demand: '/demand', forecast: '/demand',
  finance: '/spending', spending: '/spending',
  reports: '/reports'
}

const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Backordered']
const FILTER_KEYS = ['period', 'warehouse', 'category', 'status']

export const PALETTE_COMMANDS = ['help', 'goto', 'sku', 'lowstock', 'orders', 'restock', 'filter', 'lang', 'clear', 'exit']

export function useCommandPalette() {
  const router = useRouter()
  const { t, setLocale, currentCurrency } = useI18n()
  const filters = useFilters()
  const money = (n) => formatCurrency(n, currentCurrency.value)
  const pad = (s, n) => String(s).padEnd(n).slice(0, n)

  const open = () => { isOpen.value = true }
  const close = () => { isOpen.value = false }
  const toggle = () => { isOpen.value = !isOpen.value }

  // Each line: { text, kind } where kind is 'out' | 'ok' | 'warn' | 'err' | 'dim'
  const out = (text, kind = 'out') => ({ text, kind })

  // Plain-language filtering (shared parser with the filter bar). Used as the fallback for
  // any input that isn't a command, and by `filter <free text>`.
  const runPlainLanguage = (text) => {
    const { filters: parsed, unrecognized } = filters.applyFilterQuery(text)
    if (!Object.keys(parsed).length) return null
    const lines = [out(t('palette.nl.applied'), 'ok')]
    const refs = {
      period: filters.selectedPeriod,
      warehouse: filters.selectedLocation,
      category: filters.selectedCategory,
      status: filters.selectedStatus
    }
    FILTER_KEYS.forEach((k) => lines.push(out(`  ${pad(k, 10)} ${refs[k].value}`, refs[k].value === 'all' ? 'dim' : 'out')))
    if (unrecognized.length) lines.push(out(t('palette.nl.ignored', { words: unrecognized.join(' ') }), 'warn'))
    return lines
  }

  const commands = {
    help: () => [
      out(t('palette.help.title'), 'ok'),
      ...['goto', 'sku', 'lowstock', 'orders', 'restock', 'filter', 'lang', 'clear', 'exit']
        .map((c) => out(`  ${pad(t(`palette.help.usage.${c}`), 22)} ${t(`palette.help.desc.${c}`)}`)),
      out(t('palette.nl.hint'), 'dim'),
      out(t('palette.help.keys'), 'dim')
    ],

    goto: ([target]) => {
      if (!target) {
        return [out(t('palette.goto.usage'), 'warn'), out('  ' + Object.keys(ROUTE_ALIASES).join(' '), 'dim')]
      }
      const q = target.toLowerCase()
      let path = ROUTE_ALIASES[q]
      if (!path) {
        const hit = NAV_ITEMS.find((n) => t(n.labelKey).toLowerCase().startsWith(q) || n.to.slice(1).startsWith(q))
        path = hit?.to
      }
      if (!path) return [out(t('palette.goto.unknown', { page: target }), 'err')]
      router.push(path)
      const item = NAV_ITEMS.find((n) => n.to === path)
      return [out(t('palette.goto.done', { page: item ? t(item.labelKey) : path }), 'ok')]
    },

    sku: async (args) => {
      const q = args.join(' ').trim().toLowerCase()
      if (!q) return [out(t('palette.sku.usage'), 'warn')]
      const items = await api.getInventory()
      const exact = items.find((i) => i.sku.toLowerCase() === q)
      if (exact) {
        const low = exact.quantity_on_hand <= exact.reorder_point
        return [
          out(`${exact.sku}  ${exact.name}`, 'ok'),
          out(`  ${t('palette.sku.onHand')}: ${exact.quantity_on_hand}   ${t('palette.sku.reorderAt')}: ${exact.reorder_point}${low ? '   ' + t('palette.lowFlag') : ''}`, low ? 'warn' : 'out'),
          out(`  ${t('palette.sku.unitCost')}: ${money(exact.unit_cost)}   ${exact.warehouse} / ${exact.location}`),
          out(`  ${exact.category}`, 'dim')
        ]
      }
      const hits = items.filter((i) => i.sku.toLowerCase().includes(q) || i.name.toLowerCase().includes(q))
      if (!hits.length) return [out(t('palette.sku.none', { q }), 'err')]
      return [
        out(t('palette.sku.matches', { n: hits.length }), 'ok'),
        ...hits.slice(0, 10).map((i) => out(`  ${pad(i.sku, 9)} ${pad(i.name, 32)} ${String(i.quantity_on_hand).padStart(5)}`)),
        ...(hits.length > 10 ? [out(t('palette.more', { n: hits.length - 10 }), 'dim')] : [])
      ]
    },

    lowstock: async () => {
      const items = await api.getInventory(filters.getCurrentFilters())
      const low = items.filter((i) => i.quantity_on_hand <= i.reorder_point)
        .sort((a, b) => a.quantity_on_hand / a.reorder_point - b.quantity_on_hand / b.reorder_point)
      if (!low.length) return [out(t('palette.lowstock.none'), 'ok')]
      return [
        out(t('palette.lowstock.title', { n: low.length }), 'warn'),
        ...low.slice(0, 12).map((i) => out(`  ${pad(i.sku, 9)} ${pad(i.name, 30)} ${String(i.quantity_on_hand).padStart(5)} / ${i.reorder_point}`)),
        ...(low.length > 12 ? [out(t('palette.more', { n: low.length - 12 }), 'dim')] : [])
      ]
    },

    orders: async ([status]) => {
      let match = 'all'
      if (status) {
        match = ORDER_STATUSES.find((s) => s.toLowerCase().startsWith(status.toLowerCase()))
        if (!match) return [out(t('palette.orders.unknown', { status }), 'err'), out('  ' + ORDER_STATUSES.join(' '), 'dim')]
      }
      const orders = await api.getOrders({ ...filters.getCurrentFilters(), status: match })
      const total = orders.reduce((s, o) => s + (o.total_value || 0), 0)
      return [
        out(t('palette.orders.title', { n: orders.length, status: match === 'all' ? t('palette.all') : match, total: money(total) }), 'ok'),
        ...orders.slice(0, 8).map((o) => out(`  ${pad(o.order_number, 14)} ${pad(o.customer, 24)} ${pad(o.status, 11)} ${money(o.total_value)}`))
      ]
    },

    restock: async ([budget]) => {
      const n = Number(String(budget ?? '').replace(/[$,]/g, ''))
      if (!budget || !Number.isFinite(n) || n <= 0) return [out(t('palette.restock.usage'), 'warn')]
      const rec = await api.getRestockRecommendations(n)
      if (!rec.lines?.length) return [out(t('palette.restock.none'), 'warn')]
      return [
        out(t('palette.restock.title', { budget: money(rec.budget) }), 'ok'),
        ...rec.lines.map((l) => out(`  ${pad(l.sku, 9)} ${pad(l.name, 26)} x${String(l.quantity).padEnd(5)} ${money(l.line_total)}`)),
        out(t('palette.restock.total', { total: money(rec.total_cost), left: money(rec.remaining_budget) }), 'ok'),
        out(t('palette.restock.hint'), 'dim')
      ]
    },

    filter: ([key, ...rest]) => {
      const refs = {
        period: filters.selectedPeriod,
        warehouse: filters.selectedLocation,
        category: filters.selectedCategory,
        status: filters.selectedStatus
      }
      if (key === 'reset') {
        filters.resetFilters()
        return [out(t('palette.filter.reset'), 'ok')]
      }
      if (key) {
        if (!FILTER_KEYS.includes(key)) {
          // `filter tokyo sensors q3` -> treat the rest of the line as plain language
          return runPlainLanguage([key, ...rest].join(' ')) || [out(t('palette.filter.usage'), 'warn')]
        }
        const value = rest.join(' ') || 'all'
        refs[key].value = value
        return [out(t('palette.filter.set', { key, value }), 'ok')]
      }
      return [
        out(t('palette.filter.title'), 'ok'),
        ...FILTER_KEYS.map((k) => out(`  ${pad(k, 10)} ${refs[k].value}`)),
        out(t('palette.filter.usage'), 'dim')
      ]
    },

    lang: ([code]) => {
      if (!['en', 'ja'].includes(code)) return [out(t('palette.lang.usage'), 'warn')]
      setLocale(code)
      return [out(t('palette.lang.done'), 'ok')]
    }
  }

  /**
   * Run one command line. Returns { lines, action } where action is 'clear' or
   * 'close' for the component to handle, otherwise null.
   */
  const run = async (input) => {
    const [name, ...args] = input.trim().split(/\s+/)
    const cmd = (name || '').toLowerCase()
    if (!cmd) return { lines: [], action: null }
    if (cmd === 'clear' || cmd === 'cls') return { lines: [], action: 'clear' }
    if (cmd === 'exit' || cmd === 'quit') return { lines: [], action: 'close' }
    const fn = commands[cmd]
    // Bare SKU-looking input (e.g. "PCB-001") is treated as a SKU lookup.
    if (!fn && /^[a-z]{2,4}-\d{2,4}$/i.test(cmd)) return { lines: await commands.sku([cmd]), action: null }
    if (!fn) {
      // Not a command: try it as a plain-language filter ("tokyo electronics last quarter")
      const nl = runPlainLanguage(input)
      return { lines: nl || [out(t('palette.unknown', { cmd: name }), 'err')], action: null }
    }
    try {
      return { lines: await fn(args), action: null }
    } catch (err) {
      console.error('Palette command failed:', err)
      return { lines: [out(t('palette.error'), 'err')], action: null }
    }
  }

  // Tab completion over command names, then goto targets.
  const complete = (input) => {
    const parts = input.split(/\s+/)
    if (parts.length === 1) {
      const hit = PALETTE_COMMANDS.find((c) => c.startsWith(parts[0].toLowerCase()))
      return hit ? hit + ' ' : input
    }
    if (parts[0] === 'goto' && parts.length === 2) {
      const hit = Object.keys(ROUTE_ALIASES).find((k) => k.startsWith(parts[1].toLowerCase()))
      return hit ? `goto ${hit}` : input
    }
    if (parts[0] === 'orders' && parts.length === 2) {
      const hit = ORDER_STATUSES.find((s) => s.toLowerCase().startsWith(parts[1].toLowerCase()))
      return hit ? `orders ${hit.toLowerCase()}` : input
    }
    return input
  }

  return { isOpen, open, close, toggle, run, complete }
}
