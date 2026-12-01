<template>
  <div class="reports">
    <div class="page-header">
      <h2>{{ t('reports.title') }}</h2>
      <p>{{ t('reports.description') }}</p>
    </div>

    <SkeletonLoader v-if="loading" variant="dashboard" :label="t('reports.loading')" />
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="isEmpty" class="card">
      <div class="empty-state">{{ t('reports.empty') }}</div>
    </div>
    <div v-else class="page-stack">
      <!-- Summary stats -->
      <section class="stat-band" :aria-label="t('reports.summaryLabel')">
        <div class="stat-band-item">
          <div class="stat-label">{{ t('reports.kpi.totalRevenue') }}</div>
          <div class="stat-value">{{ formatMoney(totalRevenue) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('reports.kpi.avgMonthlyRevenue') }}</div>
          <div class="stat-value">{{ formatMoney(avgMonthlyRevenue) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('reports.kpi.totalOrders') }}</div>
          <div class="stat-value">{{ formatCount(totalOrders) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('reports.kpi.bestQuarter') }}</div>
          <div class="stat-value">{{ bestQuarter }}</div>
        </div>
      </section>

      <!-- Quarterly Performance -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.quarterly.title') }}</h3>
        </div>
        <div class="table-container">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t('reports.quarterly.table.quarter') }}</th>
                <th class="num">{{ t('reports.quarterly.table.totalOrders') }}</th>
                <th class="num">{{ t('reports.quarterly.table.totalRevenue') }}</th>
                <th class="num">{{ t('reports.quarterly.table.avgOrderValue') }}</th>
                <th class="num">{{ t('reports.quarterly.table.fulfillmentRate') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="q in quarterlyData" :key="q.quarter">
                <td><strong>{{ q.quarter }}</strong></td>
                <td class="num">{{ formatCount(q.total_orders) }}</td>
                <td class="num">{{ formatMoney(q.total_revenue, 2) }}</td>
                <td class="num">{{ formatMoney(q.avg_order_value, 2) }}</td>
                <td class="num">
                  <span :class="getFulfillmentClass(q.fulfillment_rate)">
                    {{ q.fulfillment_rate }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Monthly Trends Chart -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.trend.title') }}</h3>
        </div>
        <div class="chart-container chart-scroll">
          <div class="bar-chart" role="group" :aria-label="t('reports.trend.title')">
            <div v-for="row in monthRows" :key="row.month" class="bar-wrapper">
              <div class="bar-container">
                <div
                  class="bar"
                  role="img"
                  :style="{ height: getBarHeight(row.revenue) + 'px' }"
                  :title="row.label + ': ' + formatMoney(row.revenue, 2)"
                  :aria-label="row.label + ': ' + formatMoney(row.revenue, 2)"
                ></div>
              </div>
              <div class="bar-label">{{ row.label }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Month-over-Month Comparison -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.mom.title') }}</h3>
        </div>
        <div class="table-container">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t('reports.mom.table.month') }}</th>
                <th class="num">{{ t('reports.mom.table.orders') }}</th>
                <th class="num">{{ t('reports.mom.table.revenue') }}</th>
                <th class="num">{{ t('reports.mom.table.change') }}</th>
                <th class="num">{{ t('reports.mom.table.growthRate') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in monthRows" :key="row.month">
                <td><strong>{{ row.label }}</strong></td>
                <td class="num">{{ formatCount(row.order_count) }}</td>
                <td class="num">{{ formatMoney(row.revenue, 2) }}</td>
                <td class="num">
                  <span v-if="row.change !== null" :class="getChangeClass(row.change)">
                    {{ formatChange(row.change) }}
                  </span>
                  <span v-else>-</span>
                </td>
                <td class="num">
                  <span v-if="row.change !== null" :class="getChangeClass(row.change)">
                    {{ formatGrowth(row) }}
                  </span>
                  <span v-else>-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import SkeletonLoader from '../components/SkeletonLoader.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../utils/currency'

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MAX_BAR_HEIGHT = 200

export default {
  components: { SkeletonLoader },
  name: 'Reports',
  setup() {
    const { t, currentLocale, currentCurrency } = useI18n()
    const { selectedPeriod, selectedLocation, selectedCategory, selectedStatus, getCurrentFilters } = useFilters()

    const loading = ref(true)
    const error = ref(null)
    const quarterlyData = ref([])
    const monthlyData = ref([])

    // Guards against out-of-order responses when filters change quickly:
    // only the most recent request may write state.
    let requestId = 0

    const loadData = async () => {
      const currentRequest = ++requestId
      loading.value = true
      error.value = null
      try {
        const filters = getCurrentFilters()
        const [quarterly, monthly] = await Promise.all([
          api.getQuarterlyReport(filters),
          api.getMonthlyTrends(filters)
        ])
        if (currentRequest !== requestId) return
        quarterlyData.value = quarterly
        monthlyData.value = monthly
      } catch (err) {
        if (currentRequest !== requestId) return
        error.value = t('reports.error')
        console.error('Failed to load reports:', err)
      } finally {
        if (currentRequest === requestId) loading.value = false
      }
    }

    // Reload when any global filter changes
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], loadData)
    onMounted(loadData)

    const isEmpty = computed(() => quarterlyData.value.length === 0 && monthlyData.value.length === 0)

    // --- Formatting helpers (amounts arrive in USD; currency utils convert for ja) ---
    const formatMoney = (amount, decimals = 0) => {
      const value = Number(amount) || 0
      return decimals === 0
        ? formatCurrency(value, currentCurrency.value)
        : formatCurrencyWithDecimals(value, currentCurrency.value, decimals)
    }

    const formatCount = (n) => {
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      return (Number(n) || 0).toLocaleString(locale)
    }

    // "2025-01" -> "Jan 2025" (en) / "2025年1月" (ja); falls back to the raw string
    const formatMonth = (monthStr) => {
      const [year, month] = String(monthStr).split('-')
      const key = MONTH_KEYS[parseInt(month, 10) - 1]
      if (!year || !key) return String(monthStr)
      return t('reports.monthLabel', { month: t(`months.${key}`), year })
    }

    // --- Summary stats ---
    const totalRevenue = computed(() => monthlyData.value.reduce((sum, m) => sum + (m.revenue || 0), 0))
    const totalOrders = computed(() => monthlyData.value.reduce((sum, m) => sum + (m.order_count || 0), 0))
    // Guard against divide-by-zero when no months match the filters
    const avgMonthlyRevenue = computed(() =>
      monthlyData.value.length ? totalRevenue.value / monthlyData.value.length : 0
    )
    const bestQuarter = computed(() => {
      let best = null
      for (const q of quarterlyData.value) {
        if (q.total_revenue > 0 && (!best || q.total_revenue > best.total_revenue)) best = q
      }
      return best ? best.quarter : '-'
    })

    // Max revenue is computed once, not per bar
    const maxRevenue = computed(() => Math.max(0, ...monthlyData.value.map(m => m.revenue || 0)))

    const getBarHeight = (revenue) => {
      if (maxRevenue.value === 0) return 0
      return (revenue / maxRevenue.value) * MAX_BAR_HEIGHT
    }

    // Months in chronological order with label and change vs. the previous month.
    // change is null for the first row (nothing to compare against).
    const monthRows = computed(() => {
      const sorted = [...monthlyData.value].sort((a, b) => a.month.localeCompare(b.month))
      return sorted.map((m, i) => ({
        ...m,
        label: formatMonth(m.month),
        previous: i > 0 ? sorted[i - 1].revenue : null,
        change: i > 0 ? m.revenue - sorted[i - 1].revenue : null
      }))
    })

    const getFulfillmentClass = (rate) => {
      if (rate >= 90) return 'badge success'
      if (rate >= 75) return 'badge warning'
      return 'badge danger'
    }

    const getChangeClass = (change) => {
      if (change > 0) return 'positive-change'
      if (change < 0) return 'negative-change'
      return ''
    }

    // Keeps an explicit +/- sign in front of the localized amount
    const formatChange = (change) => {
      if (change > 0) return '+' + formatMoney(change, 2)
      if (change < 0) return '-' + formatMoney(Math.abs(change), 2)
      return formatMoney(0, 2)
    }

    const formatGrowth = (row) => {
      if (!row.previous) return t('reports.na')
      const rate = (row.change / row.previous) * 100
      return (rate > 0 ? '+' : '') + rate.toFixed(1) + '%'
    }

    return {
      t,
      loading,
      error,
      isEmpty,
      quarterlyData,
      monthRows,
      totalRevenue,
      avgMonthlyRevenue,
      totalOrders,
      bestQuarter,
      formatMoney,
      formatCount,
      getBarHeight,
      getFulfillmentClass,
      getChangeClass,
      formatChange,
      formatGrowth
    }
  }
}
</script>

<style scoped>
.chart-container {
  padding-top: var(--space-2);
}

/* 12-month chart keeps a readable minimum width and scrolls inside the card */
.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: var(--space-2);
  min-width: 640px;
  padding-bottom: var(--space-2);
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 64px;
}

.bar-container {
  height: 200px;
  display: flex;
  align-items: flex-end;
  width: 100%;
  border-bottom: 1px solid var(--color-border);
}

.bar {
  width: 100%;
  background: var(--chart-primary);
  border-radius: 3px 3px 0 0;
  transition: background var(--transition);
}

.bar:hover {
  background: var(--color-accent-hover);
}

.bar-label {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.positive-change {
  color: var(--color-success);
  font-weight: var(--weight-medium);
}

.negative-change {
  color: var(--color-danger);
  font-weight: var(--weight-medium);
}
</style>
