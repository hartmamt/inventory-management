<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <SkeletonLoader v-if="loading" variant="table" :label="t('common.loading')" />
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else class="page-stack">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.budgetTitle') }}</h3>
          <span class="budget-value">{{ formatMoney(budget) }}</span>
        </div>
        <input
          v-model.number="budget"
          type="range"
          class="budget-slider"
          min="0"
          :max="sliderMax"
          step="100"
          :aria-label="t('restocking.budgetSliderLabel')"
        />
        <div class="slider-scale">
          <span>{{ formatMoney(0) }}</span>
          <span>{{ formatMoney(sliderMax) }}</span>
        </div>
        <p class="budget-hint">{{ t('restocking.budgetHint') }}</p>
      </div>

      <section class="stat-band" :aria-label="t('restocking.title')">
        <div class="stat-band-item">
          <div class="stat-label">{{ t('restocking.stats.budget') }}</div>
          <div class="stat-value">{{ formatMoney(budget) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('restocking.stats.recommendedTotal') }}</div>
          <div class="stat-value">{{ formatMoney(totalCost) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('restocking.stats.remainingBudget') }}</div>
          <div class="stat-value">{{ formatMoney(remainingBudget) }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('restocking.stats.itemsToRestock') }}</div>
          <div class="stat-value">{{ lines.length }}</div>
        </div>
      </section>

      <div v-if="orderResult" class="success-banner">
        <div>
          <strong>{{ t('restocking.orderSuccess', { orderNumber: orderResult.order_number }) }}</strong>
          <div class="success-detail">
            {{ t('restocking.orderLeadTime', { days: orderResult.lead_time_days, date: formatDate(orderResult.expected_delivery) }) }}
          </div>
        </div>
        <router-link to="/orders" class="btn btn-secondary banner-link">{{ t('restocking.viewOrders') }}</router-link>
      </div>
      <div v-if="submitError" class="error">{{ submitError }}</div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">
            {{ t('restocking.recommendations') }}<span class="card-count">{{ lines.length }}</span>
            <span v-if="fetching" class="updating">{{ t('restocking.updating') }}</span>
          </h3>
          <button
            class="btn btn-primary place-order-btn"
            :disabled="!canSubmit"
            @click="placeOrder"
          >
            {{ submitting ? t('restocking.placingOrder') : t('restocking.placeOrder') }}
          </button>
        </div>
        <div v-if="recommendationError" class="error">{{ recommendationError }}</div>
        <div v-else-if="lines.length === 0" class="empty-state">{{ t('restocking.empty') }}</div>
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('restocking.table.sku') }}</th>
                <th>{{ t('restocking.table.itemName') }}</th>
                <th>{{ t('restocking.table.trend') }}</th>
                <th>{{ t('restocking.table.supplier') }}</th>
                <th class="num">{{ t('restocking.table.quantity') }}</th>
                <th class="num">{{ t('restocking.table.unitCost') }}</th>
                <th class="num">{{ t('restocking.table.lineTotal') }}</th>
                <th class="num">{{ t('restocking.table.leadTime') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in lines" :key="line.sku">
                <td><strong>{{ line.sku }}</strong></td>
                <td>{{ translateProductName(line.name) }}</td>
                <td>
                  <span :class="['badge', line.trend]">{{ t(`trends.${line.trend}`) }}</span>
                </td>
                <td>{{ line.supplier }}</td>
                <td class="num">{{ line.quantity.toLocaleString() }}</td>
                <td class="num">{{ formatMoney(line.unit_cost, 2) }}</td>
                <td class="num"><strong>{{ formatMoney(line.line_total, 2) }}</strong></td>
                <td class="num">{{ t('restocking.leadTimeDays', { days: line.lead_time_days }) }}</td>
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
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../utils/currency'

const SLIDER_STEP = 100
const FETCH_DEBOUNCE_MS = 250

export default {
  components: { SkeletonLoader },
  name: 'Restocking',
  setup() {
    const { t, currentCurrency, currentLocale, translateProductName } = useI18n()

    const loading = ref(true)
    const error = ref(null)
    const fetching = ref(false)
    const recommendationError = ref(null)

    const budget = ref(0)
    const maxUsefulBudget = ref(0)
    const lines = ref([])
    const totalCost = ref(0)
    const remainingBudget = ref(0)

    const submitting = ref(false)
    const submitError = ref(null)
    const orderResult = ref(null)

    // Slider tops out at the cost of covering every demand gap, rounded up to
    // the slider step so the maximum is reachable.
    const sliderMax = computed(() => Math.ceil(maxUsefulBudget.value / SLIDER_STEP) * SLIDER_STEP)

    // True while a debounced fetch is queued; the current lines are stale then.
    const pendingFetch = ref(false)

    // Prevent ordering lines that don't match the selected budget (stale while
    // a fetch is pending or in flight).
    const canSubmit = computed(() =>
      lines.value.length > 0 && !submitting.value && !fetching.value && !pendingFetch.value
    )

    const formatMoney = (amount, decimals = 0) => {
      const value = Number(amount) || 0
      return decimals > 0
        ? formatCurrencyWithDecimals(value, currentCurrency.value, decimals)
        : formatCurrency(value, currentCurrency.value)
    }

    const formatDate = (dateString) => {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '-'
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
    }

    const applyRecommendations = (data) => {
      lines.value = data.lines || []
      totalCost.value = data.total_cost || 0
      remainingBudget.value = data.remaining_budget || 0
      maxUsefulBudget.value = data.max_useful_budget || 0
    }

    // Monotonic request id: responses from older requests are ignored so a slow
    // earlier fetch can't overwrite results for the budget the user settled on.
    let requestSeq = 0
    const fetchRecommendations = async (amount) => {
      const seq = ++requestSeq
      fetching.value = true
      recommendationError.value = null
      try {
        const data = await api.getRestockRecommendations(amount)
        if (seq !== requestSeq) return
        applyRecommendations(data)
      } catch (err) {
        if (seq !== requestSeq) return
        recommendationError.value = t('restocking.loadFailed') + ': ' + err.message
      } finally {
        if (seq === requestSeq) fetching.value = false
      }
    }

    let debounceTimer = null
    const scheduleFetch = (amount) => {
      clearTimeout(debounceTimer)
      pendingFetch.value = true
      debounceTimer = setTimeout(() => {
        pendingFetch.value = false
        fetchRecommendations(amount)
      }, FETCH_DEBOUNCE_MS)
    }

    // Set to true once the initial budget is applied, so that the programmatic
    // assignment of the default budget doesn't trigger a second fetch.
    let initialized = false
    watch(budget, (amount) => {
      if (!initialized) return
      submitError.value = null
      scheduleFetch(amount)
    })

    const loadInitial = async () => {
      try {
        loading.value = true
        // budget=0 returns no lines but tells us max_useful_budget, which sets
        // the slider range and the default budget.
        const probe = await api.getRestockRecommendations(0)
        maxUsefulBudget.value = probe.max_useful_budget || 0
        budget.value = sliderMax.value
        const data = await api.getRestockRecommendations(budget.value)
        applyRecommendations(data)
        initialized = true
      } catch (err) {
        error.value = t('restocking.loadFailed') + ': ' + err.message
      } finally {
        loading.value = false
      }
    }

    const placeOrder = async () => {
      if (!canSubmit.value) return
      submitting.value = true
      submitError.value = null
      orderResult.value = null
      try {
        const payload = {
          budget: budget.value,
          items: lines.value.map(line => ({ sku: line.sku, quantity: line.quantity }))
        }
        orderResult.value = await api.createRestockOrder(payload)
      } catch (err) {
        const detail = err.response?.data?.detail
        // FastAPI validation errors return detail as an array of objects.
        const message = typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map(d => d.msg).join('; ')
            : err.message
        submitError.value = t('restocking.orderFailed') + ': ' + message
      } finally {
        submitting.value = false
      }
    }

    onMounted(loadInitial)
    onBeforeUnmount(() => clearTimeout(debounceTimer))

    return {
      t,
      translateProductName,
      loading,
      error,
      fetching,
      recommendationError,
      budget,
      sliderMax,
      lines,
      totalCost,
      remainingBudget,
      submitting,
      submitError,
      orderResult,
      canSubmit,
      formatMoney,
      formatDate,
      placeOrder
    }
  }
}
</script>

<style scoped>
.budget-value {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.budget-slider {
  width: 100%;
  accent-color: var(--color-accent);
  cursor: pointer;
}

.slider-scale {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.budget-hint {
  margin-top: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.updating {
  margin-left: var(--space-2);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
}

.success-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
  background: var(--color-success-soft);
  border: 1px solid #bbf7d0;
  border-radius: var(--radius-lg);
  color: var(--color-success);
}

.success-banner strong {
  font-weight: var(--weight-semibold);
}

.success-detail {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
}

.banner-link {
  color: var(--color-text);
}
</style>
