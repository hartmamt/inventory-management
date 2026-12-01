<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>{{ t('dashboard.title') }}</h2>
    </div>

    <SkeletonLoader v-if="loading" variant="dashboard" :label="t('common.loading')" />
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else class="page-stack">
      <!-- Key performance indicators: one segmented summary band -->
      <section class="stat-band cols-6 kpi-band" :aria-label="t('dashboard.kpi.title')">
        <div class="stat-band-item">
          <div class="stat-label">{{ t('dashboard.kpi.inventoryTurnover') }}</div>
          <div class="stat-value">4.2</div>
          <div class="stat-meta">{{ t('dashboard.kpi.goal') }} 4.5 (-6.67%)</div>
          <div class="kpi-progress-bar"><div class="kpi-progress" style="width: 93.33%"></div></div>
        </div>

        <div class="stat-band-item">
          <div class="stat-label">{{ t('dashboard.kpi.ordersFulfilled') }}</div>
          <div class="stat-value">{{ ordersData.fulfilled }}</div>
          <div class="stat-meta">{{ t('dashboard.kpi.goal') }} {{ ordersData.goal }} ({{ calculatePercentage(ordersData.fulfilled, ordersData.goal) }}%)</div>
          <div class="kpi-progress-bar"><div class="kpi-progress" :style="{ width: calculatePercentage(ordersData.fulfilled, ordersData.goal) + '%' }"></div></div>
        </div>

        <div class="stat-band-item">
          <div class="stat-label">{{ t('dashboard.kpi.orderFillRate') }}</div>
          <div class="stat-value">{{ fillRate }}%</div>
          <div class="stat-meta">{{ t('dashboard.kpi.goal') }} 95% ({{ fillRate - 95 > 0 ? '+' : '' }}{{ (fillRate - 95).toFixed(2) }}%)</div>
          <div class="kpi-progress-bar"><div class="kpi-progress success" :style="{ width: (fillRate / 95 * 100) + '%' }"></div></div>
        </div>

        <div class="stat-band-item">
          <div class="stat-label">{{ t(selectedPeriod === 'all' ? 'dashboard.kpi.revenueYTD' : 'dashboard.kpi.revenueMTD') }}</div>
          <div class="stat-value">{{ formatCurrency(Math.round(summary.total_orders_value), selectedCurrency) }}</div>
          <div class="stat-meta">{{ t('dashboard.kpi.goal') }} {{ formatCurrency(revenueGoal, selectedCurrency) }} ({{ summary.total_orders_value > revenueGoal ? '+' : '' }}{{ ((summary.total_orders_value / revenueGoal - 1) * 100).toFixed(1) }}%)</div>
          <div class="kpi-progress-bar"><div class="kpi-progress" :style="{ width: Math.min((summary.total_orders_value / revenueGoal * 100), 100) + '%' }"></div></div>
        </div>

        <div class="stat-band-item">
          <div class="stat-label">{{ t('dashboard.kpi.avgProcessingTime') }}</div>
          <div class="stat-value">2.8</div>
          <div class="stat-meta">{{ t('dashboard.kpi.goal') }} 3.0 (-6.67%)</div>
          <div class="kpi-progress-bar"><div class="kpi-progress success" style="width: 93.33%"></div></div>
        </div>

        <div class="stat-band-item">
          <div class="stat-label">{{ t('inventory.lowStockItems') }}</div>
          <div class="stat-value" :class="{ 'is-warning': summary.low_stock_items > 0 }">{{ summary.low_stock_items ?? 0 }}</div>
          <div class="stat-meta">{{ t('dashboard.kpi.belowReorderPoint') }}</div>
        </div>
      </section>

      <!-- Needs attention: low stock, overdue orders, demand spikes, sorted by severity -->
      <section class="card attention-card" :aria-label="t('dashboard.attention.title')">
        <div class="card-header">
          <h3 class="card-title">{{ t('dashboard.attention.title') }}<span class="card-count">{{ attentionItems.length }}</span></h3>
          <div class="attention-types">
            <router-link
              v-for="type in attentionTypes"
              :key="type.key"
              :to="type.route"
              class="attention-type"
              :title="t('dashboard.attention.viewAll')"
            >
              <span :class="['attention-dot', type.key]"></span>
              {{ t(`dashboard.attention.types.${type.key}`) }}
              <strong>{{ type.count }}</strong>
              <span class="attention-view-all">{{ t('dashboard.attention.viewAll') }}</span>
            </router-link>
          </div>
        </div>

        <div v-if="attentionItems.length === 0" class="empty-state attention-empty">
          {{ t('dashboard.attention.empty') }}
        </div>
        <ul v-else class="attention-list">
          <li v-for="item in visibleAttentionItems" :key="item.id" class="attention-row">
            <span :class="['badge', item.severity === 'critical' ? 'danger' : item.severity === 'high' ? 'warning' : 'info']">
              {{ t(`dashboard.attention.severity.${item.severity}`) }}
            </span>
            <div class="attention-main">
              <div class="attention-title">
                <span class="attention-kind">{{ t(`dashboard.attention.types.${item.type}`) }}</span>
                <strong>{{ item.title }}</strong>
                <span class="attention-sub">{{ item.subtitle }}</span>
              </div>
              <div class="attention-reason">{{ item.reason }}</div>
            </div>
            <router-link :to="item.route" class="btn btn-sm btn-secondary attention-action">
              {{ item.action }}
            </router-link>
          </li>
        </ul>
        <div v-if="attentionItems.length > visibleAttentionItems.length" class="attention-more">
          {{ t('dashboard.attention.showingTop', { shown: visibleAttentionItems.length, total: attentionItems.length }) }}
        </div>
      </section>

      <!-- Charts Grid -->
      <div class="charts-grid">
        <!-- Order Health Dashboard -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.orderHealth.title') }}</h3>
          </div>
          <div class="chart-content">
            <div class="order-health-container">
              <!-- Left: Donut Chart -->
              <div class="order-health-chart">
                <svg viewBox="0 0 200 200" class="donut-svg-compact" role="img" :aria-label="t('dashboard.orderHealth.title')">
                  <circle cx="100" cy="100" r="65" fill="none" class="seg-track" stroke-width="25"/>
                  <circle cx="100" cy="100" r="65" fill="none" class="seg-delivered" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.delivered)} 408`"
                    stroke-dashoffset="0" transform="rotate(-90 100 100)"/>
                  <circle cx="100" cy="100" r="65" fill="none" class="seg-shipped" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.shipped)} 408`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered)}`"
                    transform="rotate(-90 100 100)"/>
                  <circle cx="100" cy="100" r="65" fill="none" class="seg-processing" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.processing)} 408`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered) + getCircleSegment(statusData.shipped)}`"
                    transform="rotate(-90 100 100)"/>
                  <circle cx="100" cy="100" r="65" fill="none" class="seg-backordered" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.backordered)} 408`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered) + getCircleSegment(statusData.shipped) + getCircleSegment(statusData.processing)}`"
                    transform="rotate(-90 100 100)"/>
                  <text x="100" y="90" text-anchor="middle" class="donut-center-label">{{ t('dashboard.orderHealth.total') }}</text>
                  <text x="100" y="120" text-anchor="middle" class="donut-center-value">{{ orderHealthMetrics.totalOrders }}</text>
                </svg>
                <div class="donut-legend-compact">
                  <div class="legend-item-compact"><span class="legend-dot seg-delivered"></span>{{ t('status.delivered') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot seg-shipped"></span>{{ t('status.shipped') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot seg-processing"></span>{{ t('status.processing') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot seg-backordered"></span>{{ t('status.backordered') }}</div>
                </div>
              </div>

              <!-- Right: Health Metrics -->
              <div class="order-health-metrics">
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.revenue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.totalValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.avgOrderValue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.avgOrderValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.onTimeRate') }}</div>
                  <div class="health-metric-value" :class="{ 'metric-good': orderHealthMetrics.onTimeRate >= 90, 'metric-warning': orderHealthMetrics.onTimeRate < 90 && orderHealthMetrics.onTimeRate >= 75, 'metric-bad': orderHealthMetrics.onTimeRate < 75 }">
                    {{ orderHealthMetrics.onTimeRate.toFixed(1) }}%
                  </div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.avgFulfillmentDays') }}</div>
                  <div class="health-metric-value">{{ orderHealthMetrics.avgFulfillmentDays.toFixed(1) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Inventory by Category -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.inventoryValue.title') }}</h3>
          </div>
          <div class="chart-content">
            <div class="horizontal-bar-chart" v-if="categoryData.length > 0">
              <div v-for="cat in categoryData" :key="cat.name" class="h-bar-item">
                <div class="h-bar-label">{{ translateCategory(cat.name) }}</div>
                <div class="h-bar-container">
                  <div class="h-bar" :style="{ width: (cat.value / maxCategoryValue * 100) + '%', background: cat.color }">
                    <span class="h-bar-value">{{ selectedCurrency === 'JPY' ? formatCurrency(cat.value, selectedCurrency) : `$${(cat.value / 1000).toFixed(1)}K` }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="no-data">{{ t('dashboard.inventoryShortages.noData') }}</div>
          </div>
        </div>

        <!-- Inventory Shortages -->
        <div class="card chart-card full-width">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.inventoryShortages.title') }}<span class="card-count">{{ backlogItems.length }}</span></h3>
          </div>
          <div v-if="backlogItems.length === 0" class="no-backlog">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="success-icon">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <p class="no-backlog-text">{{ t('dashboard.inventoryShortages.noShortages') }}</p>
          </div>
          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.inventoryShortages.orderId') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.sku') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.itemName') }}</th>
                  <th class="num">{{ t('dashboard.inventoryShortages.quantityNeeded') }}</th>
                  <th class="num">{{ t('dashboard.inventoryShortages.quantityAvailable') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.shortage') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.daysDelayed') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.priority') }}</th>
                  <th class="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in backlogItems"
                  :key="item.id"
                >
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;"><strong>{{ item.order_id }}</strong></td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;"><strong>{{ item.item_sku }}</strong></td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">{{ translateProductName(item.item_name) }}</td>
                  <td class="num" @click="showBacklogDetail(item)" style="cursor: pointer;">{{ item.quantity_needed }}</td>
                  <td class="num" @click="showBacklogDetail(item)" style="cursor: pointer;">{{ item.quantity_available }}</td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span class="badge danger">
                      {{ Math.abs(item.quantity_needed - item.quantity_available) }} {{ t('dashboard.inventoryShortages.unitsShort') }}
                    </span>
                  </td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span :style="{ color: item.days_delayed > 7 ? 'var(--color-danger)' : 'var(--color-warning)', fontWeight: 500 }">
                      {{ item.days_delayed }} {{ t('dashboard.inventoryShortages.days') }}
                    </span>
                  </td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span :class="['badge', item.priority]">
                      {{ translatePriority(item.priority) }}
                    </span>
                  </td>
                  <td class="num">
                    <button
                      v-if="!item.purchase_order_id"
                      @click.stop="openPOModal(item)"
                      class="btn btn-sm btn-primary po-button"
                    >
                      Create PO
                    </button>
                    <button
                      v-else
                      @click.stop="viewPO(item)"
                      class="btn btn-sm btn-secondary po-button"
                    >
                      View PO
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Top Products Table -->
        <div class="card chart-card full-width">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.topProducts.title') }}</h3>
          </div>
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.topProducts.product') }}</th>
                  <th>{{ t('dashboard.topProducts.sku') }}</th>
                  <th>{{ t('dashboard.topProducts.category') }}</th>
                  <th class="num">{{ t('dashboard.topProducts.unitsOrdered') }}</th>
                  <th class="num">{{ t('dashboard.topProducts.revenue') }}</th>
                  <th>{{ t('dashboard.topProducts.firstOrder') }}</th>
                  <th>{{ t('dashboard.topProducts.stockStatus') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in topProducts"
                  :key="item.sku"
                  class="clickable-row"
                  @click="showProductDetail(item)"
                >
                  <td><strong>{{ translateProductName(item.name) }}</strong></td>
                  <td>{{ item.sku }}</td>
                  <td>{{ translateCategory(item.category) }}</td>
                  <td class="num">{{ item.unitsOrdered }}</td>
                  <td class="num"><strong>{{ formatCurrency(item.revenue, selectedCurrency) }}</strong></td>
                  <td>{{ formatDate(item.firstOrderDate) }}</td>
                  <td>
                    <span :class="['badge', getStockBadge(item.stockLevel)]">
                      {{ translateStockLevel(item.stockLevel) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <ProductDetailModal
      :is-open="showProductModal"
      :product="selectedProduct"
      @close="showProductModal = false"
    />

    <BacklogDetailModal
      :is-open="showBacklogModal"
      :backlog-item="selectedBacklogItem"
      @close="showBacklogModal = false"
    />

    <PurchaseOrderModal
      :is-open="showPOModal"
      :backlog-item="selectedBacklogForPO"
      :mode="poModalMode"
      @close="showPOModal = false"
      @po-created="handlePOCreated"
    />
  </div>
</template>

<script>
import SkeletonLoader from '../components/SkeletonLoader.vue'
import { ref, onMounted, computed, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../utils/currency'
import ProductDetailModal from '../components/ProductDetailModal.vue'
import BacklogDetailModal from '../components/BacklogDetailModal.vue'

export default {
  name: 'Dashboard',
  components: {
    SkeletonLoader,
    ProductDetailModal,
    BacklogDetailModal,
  },
  setup() {
    const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const summary = ref({})
    const allOrders = ref([])
    const inventoryItems = ref([])

    // Modal state
    const showProductModal = ref(false)
    const selectedProduct = ref(null)
    const showBacklogModal = ref(false)
    const selectedBacklogItem = ref(null)
    const showPOModal = ref(false)
    const selectedBacklogForPO = ref(null)
    const poModalMode = ref('create')

    // Use shared filters
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      getCurrentFilters
    } = useFilters()

    const ordersData = ref({ fulfilled: 187, goal: 200 })
    const fillRate = ref(96.8)

    const revenueGoal = computed(() => {
      // $800K per month, so if looking at all months (12 months), goal is 12 * 800K = 9.6M
      const monthlyGoal = 800000
      if (selectedPeriod.value === 'all') {
        return monthlyGoal * 12 // $9,600,000 for the full year
      }
      // Quarter selections ('Q3-2025') span three months, so the goal is 3 * monthly
      if (String(selectedPeriod.value).startsWith('Q')) {
        return monthlyGoal * 3 // $2,400,000
      }
      return monthlyGoal // $800,000 for a single month
    })

    const revenueGoalDisplay = computed(() => {
      if (revenueGoal.value >= 1000000) {
        return `$${(revenueGoal.value / 1000000).toFixed(1)}M`
      }
      return `$${(revenueGoal.value / 1000).toFixed(0)}K`
    })

    const statusData = computed(() => {
      const counts = { delivered: 0, shipped: 0, processing: 0, backordered: 0 }
      allOrders.value.forEach(order => {
        const status = order.status.toLowerCase()
        if (counts[status] !== undefined) counts[status]++
      })
      return counts
    })

    const orderHealthMetrics = computed(() => {
      const totalOrders = allOrders.value.length
      const totalValue = allOrders.value.reduce((sum, order) => sum + (order.total_value || 0), 0)
      const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0

      // Calculate on-time delivery rate (delivered orders that arrived on or before expected date)
      const deliveredOrders = allOrders.value.filter(o => o.status.toLowerCase() === 'delivered')
      const onTimeDeliveries = deliveredOrders.filter(o => {
        if (o.actual_delivery && o.expected_delivery) {
          return new Date(o.actual_delivery) <= new Date(o.expected_delivery)
        }
        return false
      }).length
      const onTimeRate = deliveredOrders.length > 0 ? (onTimeDeliveries / deliveredOrders.length) * 100 : 0

      // Calculate average fulfillment speed (days from order to delivery for delivered orders)
      let totalDays = 0
      let countWithDates = 0
      deliveredOrders.forEach(o => {
        if (o.order_date && o.actual_delivery) {
          const orderDate = new Date(o.order_date)
          const deliveryDate = new Date(o.actual_delivery)
          const days = Math.round((deliveryDate - orderDate) / (1000 * 60 * 60 * 24))
          totalDays += days
          countWithDates++
        }
      })
      const avgFulfillmentDays = countWithDates > 0 ? totalDays / countWithDates : 0

      return {
        totalOrders,
        totalValue,
        avgOrderValue,
        onTimeRate,
        avgFulfillmentDays
      }
    })

    const categoryData = computed(() => {
      // Group inventory by category and calculate values
      // Filter inventory items to only include those with orders in the selected period
      const categoryMap = {}

      // Use a single neutral slate/gray color for all categories
      const singleColor = 'var(--chart-primary)' // Accent token for the primary chart series

      // Get SKUs from orders in the filtered time period
      const orderedSkus = new Set()
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            orderedSkus.add(item.sku)
          })
        }
      })

      // Only include inventory items that have orders in the selected period
      // If no period is selected (all), include all inventory items
      const itemsToInclude = selectedPeriod.value === 'all'
        ? inventoryItems.value
        : inventoryItems.value.filter(item => orderedSkus.has(item.sku))

      itemsToInclude.forEach(item => {
        const cat = item.category.toLowerCase()
        if (!categoryMap[cat]) {
          categoryMap[cat] = {
            name: item.category,
            value: 0,
            color: singleColor,
            category: cat,
            count: 0
          }
        }
        categoryMap[cat].value += item.quantity_on_hand * item.unit_cost
        categoryMap[cat].count += 1
      })

      return Object.values(categoryMap)
    })

    const maxCategoryValue = computed(() => {
      if (categoryData.value.length === 0) return 1
      return Math.max(...categoryData.value.map(c => c.value))
    })

    const orderTrendData = computed(() => {
      // Group orders by month from the actual data
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

      // Initialize all months with 0 orders
      const monthMap = {}
      monthNames.forEach(month => {
        monthMap[month] = { month, orders: 0 }
      })

      // Count orders for each month
      if (Array.isArray(allOrders.value)) {
        allOrders.value.forEach(order => {
          if (order && order.order_date) {
            const date = new Date(order.order_date)
            const monthIndex = date.getMonth()
            // Check if monthIndex is valid (0-11)
            if (!isNaN(monthIndex) && monthIndex >= 0 && monthIndex <= 11) {
              const monthName = monthNames[monthIndex]
              monthMap[monthName].orders++
            }
          }
        })
      }

      // Return all months in order
      return monthNames.map(month => monthMap[month])
    })

    const maxOrderCount = computed(() => {
      if (orderTrendData.value.length === 0) return 10
      const max = Math.max(...orderTrendData.value.map(d => d.orders))
      // Round up to nearest 10 for cleaner axis, minimum 10
      return Math.max(10, Math.ceil(max / 10) * 10)
    })

    const topProducts = computed(() => {
      // Calculate top products from filtered order data
      const productMap = {}

      // allOrders is already filtered by API based on: month, warehouse, category, status
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            const sku = item.sku

            // Find matching inventory item to get full product details
            // Note: inventoryItems is also filtered by API based on: warehouse, category
            const invItem = inventoryItems.value.find(i => i.sku === sku)

            // Skip products that don't match current inventory filters
            // (e.g., if filtering by warehouse A, don't show products from warehouse B)
            if (!invItem && (selectedLocation.value !== 'all' || selectedCategory.value !== 'all')) {
              return // Skip this product as it doesn't match inventory filters
            }

            if (!productMap[sku]) {
              productMap[sku] = {
                name: item.name,
                sku: sku,
                category: invItem?.category || 'Unknown',
                warehouse: invItem?.warehouse || 'Unknown',
                unitsOrdered: 0,
                revenue: 0,
                stockLevel: invItem ? (invItem.quantity_on_hand > invItem.reorder_point ? 'In Stock' : 'Low Stock') : 'Unknown',
                firstOrderDate: order.order_date
              }
            } else {
              // Update to EARLIEST order date (to show January at top when selecting All Months)
              if (order.order_date && (!productMap[sku].firstOrderDate || order.order_date < productMap[sku].firstOrderDate)) {
                productMap[sku].firstOrderDate = order.order_date
              }
            }
            productMap[sku].unitsOrdered += item.quantity
            productMap[sku].revenue += item.quantity * item.unit_price
          })
        }
      })

      // Convert to array, sort by first order date (earliest first = January at top), then by revenue, and take top 12
      return Object.values(productMap)
        .sort((a, b) => {
          // Sort by first order date (earliest first)
          // This ensures products first ordered in January appear before those first ordered in December
          const dateA = new Date(a.firstOrderDate || '9999-12-31')
          const dateB = new Date(b.firstOrderDate || '9999-12-31')
          if (dateA.getTime() !== dateB.getTime()) {
            return dateA.getTime() - dateB.getTime() // Earlier dates come first
          }
          // If dates are equal, sort by revenue (highest first)
          return b.revenue - a.revenue
        })
        .slice(0, 12)
    })

    const allBacklogItems = ref([])

    // Filter backlog based on inventory filters
    const backlogItems = computed(() => {
      if (selectedLocation.value === 'all' && selectedCategory.value === 'all') {
        return allBacklogItems.value
      }

      // Get SKUs of items that match the filters
      const validSkus = new Set(inventoryItems.value.map(item => item.sku))
      return allBacklogItems.value.filter(b => validSkus.has(b.item_sku))
    })

    // ---------- Needs attention queue ----------
    const demandForecasts = ref([])
    const ATTENTION_LIMIT = 8
    const SPIKE_THRESHOLD = 0.2 // forecast must be at least 20% above current demand
    const SEVERITY_RANK = { critical: 3, high: 2, medium: 1 }
    const DAY_MS = 1000 * 60 * 60 * 24

    // The mock data covers 2025 only, while the real clock is later, so "now" would
    // flag every open order as overdue. Use the latest order_date in the loaded data
    // as the reference "today" instead; it tracks the data set rather than the clock.
    const referenceDate = computed(() => {
      let latest = null
      allOrders.value.forEach(o => {
        const d = new Date(o.order_date)
        if (!isNaN(d.getTime()) && (!latest || d > latest)) latest = d
      })
      return latest || new Date()
    })

    const lowStockAttention = computed(() => {
      return inventoryItems.value
        .filter(i => i.quantity_on_hand <= i.reorder_point)
        .map(i => {
          // ratio 0 = out of stock, 1 = exactly at reorder point
          const ratio = i.reorder_point > 0 ? i.quantity_on_hand / i.reorder_point : 0
          const severity = i.quantity_on_hand === 0 || ratio <= 0.25 ? 'critical' : ratio <= 0.6 ? 'high' : 'medium'
          return {
            id: `low-${i.id}`,
            type: 'lowStock',
            severity,
            score: 1 - ratio,
            title: translateProductName(i.name),
            subtitle: `${i.sku} · ${translateWarehouse(i.warehouse)}`,
            reason: t('dashboard.attention.reasons.lowStock', { onHand: i.quantity_on_hand, reorder: i.reorder_point }),
            action: t('dashboard.attention.actions.restock'),
            route: '/restocking'
          }
        })
    })

    const overdueAttention = computed(() => {
      const refDate = referenceDate.value
      return allOrders.value
        .filter(o => o.status !== 'Delivered')
        .map(o => {
          const expected = new Date(o.expected_delivery)
          if (isNaN(expected.getTime())) return null
          const daysLate = Math.floor((refDate - expected) / DAY_MS)
          if (daysLate <= 0) return null
          const severity = daysLate > 30 ? 'critical' : daysLate > 7 ? 'high' : 'medium'
          return {
            id: `overdue-${o.id}`,
            type: 'overdue',
            severity,
            score: daysLate,
            title: o.order_number,
            subtitle: o.customer,
            reason: t('dashboard.attention.reasons.overdue', { days: daysLate, status: t(`status.${o.status.toLowerCase()}`) }),
            action: t('dashboard.attention.actions.viewOrder'),
            route: '/orders'
          }
        })
        .filter(Boolean)
    })

    const spikeAttention = computed(() => {
      // Demand has no server-side filters; mirror the backlog approach and limit to
      // SKUs in the (warehouse/category filtered) inventory when a filter is active.
      const filtered = selectedLocation.value !== 'all' || selectedCategory.value !== 'all'
      const validSkus = new Set(inventoryItems.value.map(i => i.sku))
      return demandForecasts.value
        .filter(d => !filtered || validSkus.has(d.item_sku))
        .filter(d => d.trend === 'increasing' && d.current_demand > 0)
        .map(d => ({ d, growth: (d.forecasted_demand - d.current_demand) / d.current_demand }))
        .filter(({ growth }) => growth >= SPIKE_THRESHOLD)
        .map(({ d, growth }) => ({
          id: `spike-${d.id}`,
          type: 'spike',
          severity: growth >= 0.75 ? 'critical' : growth >= 0.4 ? 'high' : 'medium',
          score: growth,
          title: translateProductName(d.item_name),
          subtitle: d.item_sku,
          reason: t('dashboard.attention.reasons.spike', { pct: Math.round(growth * 100), current: d.current_demand, forecast: d.forecasted_demand }),
          action: t('dashboard.attention.actions.planDemand'),
          route: '/demand'
        }))
    })

    // Sort by severity tier, then by the type-specific score (bigger = worse) within a tier.
    // Scores are on different scales per type, so they only break ties inside a type;
    // type order (low stock, overdue, spike) breaks remaining ties for stable output.
    const attentionItems = computed(() => {
      const typeOrder = { lowStock: 0, overdue: 1, spike: 2 }
      return [...lowStockAttention.value, ...overdueAttention.value, ...spikeAttention.value]
        .sort((a, b) =>
          SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
          typeOrder[a.type] - typeOrder[b.type] ||
          b.score - a.score
        )
    })

    // Round-robin the top of the list across types so one noisy type (e.g. many
    // overdue orders) cannot crowd the others out of the capped view.
    const visibleAttentionItems = computed(() => {
      const byType = { lowStock: [], overdue: [], spike: [] }
      attentionItems.value.forEach(i => byType[i.type].push(i))
      const picked = []
      while (picked.length < ATTENTION_LIMIT && Object.values(byType).some(l => l.length)) {
        for (const list of Object.values(byType)) {
          if (list.length && picked.length < ATTENTION_LIMIT) picked.push(list.shift())
        }
      }
      return picked.sort((a, b) =>
        SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || b.score - a.score
      )
    })

    const attentionTypes = computed(() => [
      { key: 'lowStock', count: lowStockAttention.value.length, route: '/restocking' },
      { key: 'overdue', count: overdueAttention.value.length, route: '/orders' },
      { key: 'spike', count: spikeAttention.value.length, route: '/demand' }
    ])

    const loadData = async () => {
      try {
        loading.value = true
        const filters = getCurrentFilters()

        const [summaryData, ordersData, inventoryData, backlogData, demandData] = await Promise.all([
          api.getDashboardSummary(filters),
          api.getOrders(filters),
          api.getInventory(filters),
          api.getBacklog(),
          api.getDemandForecasts()
        ])

        summary.value = summaryData
        allOrders.value = ordersData
        inventoryItems.value = inventoryData
        allBacklogItems.value = backlogData
        demandForecasts.value = demandData
      } catch (err) {
        error.value = 'Failed to load dashboard data: ' + err.message
      } finally {
        loading.value = false
      }
    }

    const calculatePercentage = (value, goal) => {
      return ((value / goal) * 100).toFixed(2)
    }

    // Compute total orders once for efficiency
    const totalOrders = computed(() => {
      return statusData.value.delivered + statusData.value.shipped +
             statusData.value.processing + statusData.value.backordered
    })

    const getCircleSegment = (value) => {
      return totalOrders.value > 0 ? (value / totalOrders.value) * 440 : 0
    }

    const getStockBadge = (level) => {
      if (level === 'In Stock') return 'success'
      if (level === 'Low Stock') return 'warning'
      return 'danger'
    }

    const translateCategory = (category) => {
      const categoryMap = {
        'Circuit Boards': t('categories.circuitBoards'),
        'Sensors': t('categories.sensors'),
        'Actuators': t('categories.actuators'),
        'Controllers': t('categories.controllers'),
        'Power Supplies': t('categories.powerSupplies')
      }
      return categoryMap[category] || category
    }

    const translateStockLevel = (stockLevel) => {
      const stockMap = {
        'In Stock': t('status.inStock'),
        'Low Stock': t('status.lowStock')
      }
      return stockMap[stockLevel] || stockLevel
    }

    const translatePriority = (priority) => {
      const priorityMap = {
        'high': t('priority.high'),
        'medium': t('priority.medium'),
        'low': t('priority.low'),
        'High': t('priority.high'),
        'Medium': t('priority.medium'),
        'Low': t('priority.low')
      }
      return priorityMap[priority] || priority
    }

    const formatDate = (dateString) => {
      if (!dateString) return '-'
      const { currentLocale } = useI18n()
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      const date = new Date(dateString)
      return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
    }

    const showProductDetail = (product) => {
      selectedProduct.value = product
      showProductModal.value = true
    }

    const showBacklogDetail = (item) => {
      selectedBacklogItem.value = item
      showBacklogModal.value = true
    }

    const openPOModal = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'create'
      showPOModal.value = true
    }

    const viewPO = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'view'
      showPOModal.value = true
    }

    const handlePOCreated = (poData) => {
      // Update the backlog item with the new PO ID
      const item = allBacklogItems.value.find(b => b.id === poData.backlog_item_id)
      if (item) {
        item.purchase_order_id = poData.id
        item.purchase_order = poData
      }
      showPOModal.value = false
    }

    // Watch for filter changes and reload data
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadData()
    })

    onMounted(loadData)

    return {
      t,
      loading,
      error,
      summary,
      ordersData,
      fillRate,
      statusData,
      orderHealthMetrics,
      categoryData,
      maxCategoryValue,
      orderTrendData,
      maxOrderCount,
      topProducts,
      backlogItems,
      attentionItems,
      visibleAttentionItems,
      attentionTypes,
      calculatePercentage,
      getCircleSegment,
      getStockBadge,
      translateCategory,
      translateStockLevel,
      translatePriority,
      formatDate,
      revenueGoal,
      revenueGoalDisplay,
      showProductModal,
      selectedProduct,
      showProductDetail,
      showBacklogModal,
      selectedBacklogItem,
      showBacklogDetail,
      selectedPeriod,
      selectedCurrency: currentCurrency,
      formatCurrency,
      Math,
      translateProductName,
      translateWarehouse,
      showPOModal,
      selectedBacklogForPO,
      poModalMode,
      openPOModal,
      viewPO,
      handlePOCreated
    }
  }
}
</script>

<style scoped>
/* ---------- Needs attention queue ---------- */
.attention-types {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.attention-type {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: background var(--transition), border-color var(--transition);
}
.attention-type:hover {
  background: var(--color-surface-hover);
  border-color: var(--color-border-strong);
}
.attention-type strong {
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.attention-view-all {
  color: var(--color-accent);
  font-size: var(--text-xs);
}
.attention-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}
.attention-dot.lowStock { background: var(--color-warning); }
.attention-dot.overdue { background: var(--color-danger); }
.attention-dot.spike { background: var(--color-info); }

.attention-list {
  list-style: none;
  margin: 0 calc(-1 * var(--space-5));
  padding: 0;
  border-top: 1px solid var(--color-border);
}
.attention-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}
.attention-row:last-child { border-bottom: none; }
.attention-row .badge { justify-self: start; }
.attention-main { min-width: 0; }
.attention-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--text-base);
  color: var(--color-text);
}
.attention-kind {
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}
.attention-sub {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.attention-reason {
  margin-top: 2px;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}
.attention-more {
  padding-top: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  border-top: 1px solid var(--color-border);
  margin: 0 calc(-1 * var(--space-5));
  padding-left: var(--space-5);
}
.attention-empty { padding: var(--space-6) var(--space-4); }

@media (max-width: 640px) {
  .attention-row {
    grid-template-columns: 1fr;
    gap: var(--space-2);
  }
  .attention-action { justify-self: start; }
}

/*
 * KPI band: each segment is a 4-row subgrid (label, value, goal, bar), so values
 * and goal bars line up across segments even when one label wraps to two lines.
 */
.kpi-band {
  grid-auto-rows: auto;
}

.kpi-band .stat-band-item {
  display: grid;
  grid-row: span 4;
  grid-template-rows: subgrid;
  row-gap: var(--space-1);
  align-content: start;
}

.kpi-band .stat-label {
  align-self: end;
}

.kpi-progress-bar {
  position: relative;
  align-self: end;
  padding-top: var(--space-3);
}

.kpi-progress-bar::before {
  content: "";
  display: block;
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--chart-track);
}

.kpi-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 4px;
  max-width: 100%;
  border-radius: var(--radius-full);
  background: var(--chart-primary);
  transition: width 0.6s ease;
}

.kpi-progress.success {
  background: var(--chart-success);
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
}

.chart-card.full-width {
  grid-column: 1 / -1;
}

/* Order health */
.order-health-container {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-6);
  align-items: center;
  min-height: 240px;
}

.order-health-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
}

.donut-svg-compact {
  width: 180px;
  height: 180px;
}

.seg-track { stroke: var(--chart-track); }
.seg-delivered { stroke: var(--chart-success); background: var(--chart-success); }
.seg-shipped { stroke: var(--chart-primary); background: var(--chart-primary); }
.seg-processing { stroke: var(--chart-warning); background: var(--chart-warning); }
.seg-backordered { stroke: var(--chart-danger); background: var(--chart-danger); }

.donut-center-label {
  font-size: 12px;
  fill: var(--color-text-muted);
  font-weight: 500;
}

.donut-center-value {
  font-size: 32px;
  fill: var(--color-text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.donut-legend-compact {
  display: grid;
  grid-template-columns: repeat(2, auto);
  gap: var(--space-2) var(--space-5);
}

.legend-item-compact {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.order-health-metrics {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  border-left: 1px solid var(--color-border);
}

.health-metric {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-6);
}

.health-metric + .health-metric {
  border-top: 1px solid var(--color-border);
}

.health-metric-label {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
}

.health-metric-value {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.metric-good { color: var(--color-success); }
.metric-warning { color: var(--color-warning); }
.metric-bad { color: var(--color-danger); }

/* Inventory value by category */
.horizontal-bar-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding-top: var(--space-2);
}

.h-bar-item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.h-bar-label {
  width: 120px;
  flex-shrink: 0;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-secondary);
}

.h-bar-container {
  flex: 1;
  min-width: 0;
  height: 28px;
  background: var(--chart-track);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.h-bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: var(--space-2);
  border-radius: var(--radius-sm);
  /* Keeps the value label readable on very small categories */
  min-width: 56px;
  transition: width 0.6s ease;
}

.h-bar-value {
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: #fff;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.no-data {
  padding: var(--space-8);
  text-align: center;
  color: var(--color-text-muted);
}

.no-backlog {
  padding: var(--space-10) var(--space-4);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.success-icon {
  width: 32px;
  height: 32px;
  color: var(--color-success);
}

.no-backlog-text {
  font-size: var(--text-base);
  color: var(--color-text-muted);
}

@media (max-width: 1100px) {
  .charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .order-health-container {
    grid-template-columns: minmax(0, 1fr);
  }
  .order-health-metrics {
    border-left: 0;
    border-top: 1px solid var(--color-border);
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .health-metric {
    padding: var(--space-3) 0;
  }
  .health-metric + .health-metric {
    border-top: 0;
  }
  .h-bar-label {
    width: 96px;
  }
}
</style>
