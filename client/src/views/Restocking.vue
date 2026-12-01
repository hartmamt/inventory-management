<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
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

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">{{ t('restocking.stats.budget') }}</div>
          <div class="stat-value">{{ formatMoney(budget) }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('restocking.stats.recommendedTotal') }}</div>
          <div class="stat-value">{{ formatMoney(totalCost) }}</div>
        </div>
        <div class="stat-card success">
          <div class="stat-label">{{ t('restocking.stats.remainingBudget') }}</div>
          <div class="stat-value">{{ formatMoney(remainingBudget) }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('restocking.stats.itemsToRestock') }}</div>
          <div class="stat-value">{{ lines.length }}</div>
        </div>
      </div>

      <div v-if="orderResult" class="success-banner">
        <div>
          <strong>{{ t('restocking.orderSuccess', { orderNumber: orderResult.order_number }) }}</strong>
          <div class="success-detail">
            {{ t('restocking.orderLeadTime', { days: orderResult.lead_time_days, date: formatDate(orderResult.expected_delivery) }) }}
          </div>
        </div>
        <router-link to="/orders" class="banner-link">{{ t('restocking.viewOrders') }}</router-link>
      </div>
      <div v-if="submitError" class="error">{{ submitError }}</div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">
            {{ t('restocking.recommendations') }} ({{ lines.length }})
            <span v-if="fetching" class="updating">{{ t('restocking.updating') }}</span>
          </h3>
          <button
            class="place-order-btn"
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
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../utils/currency'

const SLIDER_STEP = 100
const FETCH_DEBOUNCE_MS = 250

export default {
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
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.025em;
}

.budget-slider {
  width: 100%;
  accent-color: #0f172a;
  cursor: pointer;
}

.slider-scale {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #64748b;
  margin-top: 0.25rem;
}

.budget-hint {
  font-size: 0.813rem;
  color: #64748b;
  margin-top: 0.75rem;
}

.updating {
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
  margin-left: 0.5rem;
}

.place-order-btn {
  background: #0f172a;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.place-order-btn:hover:not(:disabled) {
  background: #334155;
}

.place-order-btn:disabled {
  background: #cbd5e1;
  cursor: not-allowed;
}

.success-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1.25rem;
  font-size: 0.938rem;
}

.success-detail {
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.banner-link {
  color: #065f46;
  font-weight: 600;
  white-space: nowrap;
}

.empty-state {
  text-align: center;
  padding: 2rem;
  color: #64748b;
  font-size: 0.938rem;
}

.num {
  text-align: right;
}
</style>
