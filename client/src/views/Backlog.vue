<template>
  <div class="backlog">
    <div class="page-header">
      <h2>{{ t('backlog.title') }}</h2>
      <p>{{ t('backlog.description') }}</p>
    </div>

    <SkeletonLoader v-if="loading" variant="table" :label="t('backlog.loading')" />
    <div v-else-if="error !== null" class="error">{{ t('backlog.error', { message: error }) }}</div>
    <div v-else class="page-stack">
      <section class="stat-band" :aria-label="t('backlog.title')">
        <div class="stat-band-item">
          <div class="stat-label"><span class="stat-dot danger"></span>{{ t('backlog.stats.high') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('high').length }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label"><span class="stat-dot warning"></span>{{ t('backlog.stats.medium') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('medium').length }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label"><span class="stat-dot info"></span>{{ t('backlog.stats.low') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('low').length }}</div>
        </div>
        <div class="stat-band-item">
          <div class="stat-label">{{ t('backlog.stats.total') }}</div>
          <div class="stat-value">{{ backlogItems.length }}</div>
        </div>
      </section>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('backlog.card.title') }}<span class="card-count">{{ backlogItems.length }}</span></h3>
        </div>
        <div v-if="backlogItems.length === 0" class="empty-state success-text">
          {{ t('backlog.empty') }}
        </div>
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('backlog.table.orderId') }}</th>
                <th>{{ t('backlog.table.sku') }}</th>
                <th>{{ t('backlog.table.itemName') }}</th>
                <th class="num">{{ t('backlog.table.quantityNeeded') }}</th>
                <th class="num">{{ t('backlog.table.quantityAvailable') }}</th>
                <th>{{ t('backlog.table.shortage') }}</th>
                <th class="num">{{ t('backlog.table.daysDelayed') }}</th>
                <th>{{ t('backlog.table.priority') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in backlogItems" :key="item.id">
                <td><strong>{{ item.order_id }}</strong></td>
                <td><strong>{{ item.item_sku }}</strong></td>
                <td>{{ translateProductName(item.item_name) }}</td>
                <td class="num">{{ item.quantity_needed }}</td>
                <td class="num">{{ item.quantity_available }}</td>
                <td>
                  <span class="badge danger">
                    {{ t('backlog.unitsShort', { count: item.quantity_needed - item.quantity_available }) }}
                  </span>
                </td>
                <td class="num">
                  <span :class="item.days_delayed > 7 ? 'delay-severe' : 'delay-moderate'">
                    {{ t(item.days_delayed === 1 ? 'backlog.daysCountOne' : 'backlog.daysCount', { count: item.days_delayed }) }}
                  </span>
                </td>
                <td>
                  <span :class="['badge', item.priority]">
                    {{ t(`priority.${item.priority}`) }}
                  </span>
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
import { ref, onMounted, watch, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'

export default {
  components: { SkeletonLoader },
  name: 'Backlog',
  setup() {
    const { t, translateProductName } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allBacklogItems = ref([])
    const inventoryItems = ref([])

    // Use shared filters
    const { selectedLocation, selectedCategory, getCurrentFilters } = useFilters()

    // Filter backlog based on inventory filters
    const backlogItems = computed(() => {
      if (selectedLocation.value === 'all' && selectedCategory.value === 'all') {
        return allBacklogItems.value
      }

      // Get SKUs of items that match the filters
      const validSkus = new Set(inventoryItems.value.map(item => item.sku))
      return allBacklogItems.value.filter(b => validSkus.has(b.item_sku))
    })

    const loadBacklog = async () => {
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()

        const [backlogData, inventoryData] = await Promise.all([
          api.getBacklog(),
          api.getInventory({
            warehouse: filters.warehouse,
            category: filters.category
          })
        ])

        allBacklogItems.value = backlogData
        inventoryItems.value = inventoryData
      } catch (err) {
        // Keep only the raw message; the template wraps it in the localized text
        error.value = err.message || ''
        console.error('Failed to load backlog:', err)
      } finally {
        loading.value = false
      }
    }

    const getBacklogByPriority = (priority) => {
      return backlogItems.value.filter(item => item.priority === priority)
    }

    // Watch for filter changes and reload data
    watch([selectedLocation, selectedCategory], () => {
      loadBacklog()
    })

    onMounted(loadBacklog)

    return {
      t,
      translateProductName,
      loading,
      error,
      backlogItems,
      getBacklogByPriority
    }
  }
}
</script>

<style scoped>
.success-text {
  color: var(--color-success);
  font-weight: var(--weight-medium);
}

.delay-severe {
  color: var(--color-danger);
  font-weight: var(--weight-medium);
}

.delay-moderate {
  color: var(--color-warning);
  font-weight: var(--weight-medium);
}
</style>
