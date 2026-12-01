<template>
  <div class="filters-bar">
    <div class="filters-container">
      <div class="nl-search">
        <svg class="nl-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
        </svg>
        <input
          v-model="nlText"
          type="text"
          class="nl-input"
          :placeholder="t('filters.nl.placeholder')"
          :aria-label="t('filters.nl.label')"
          @keydown.enter.prevent="submitNl"
          @keydown.esc.prevent="clearNl"
        />
      </div>

      <div class="filters-grid">
        <div class="filter-group">
          <label>{{ t('filters.timePeriod') }}</label>
          <select v-model="selectedPeriod" class="filter-select">
            <option value="all">{{ t('filters.allMonths') }}</option>
            <option value="2025-01">{{ t('months.january') }}</option>
            <option value="2025-02">{{ t('months.february') }}</option>
            <option value="2025-03">{{ t('months.march') }}</option>
            <option value="2025-04">{{ t('months.april') }}</option>
            <option value="2025-05">{{ t('months.may') }}</option>
            <option value="2025-06">{{ t('months.june') }}</option>
            <option value="2025-07">{{ t('months.july') }}</option>
            <option value="2025-08">{{ t('months.august') }}</option>
            <option value="2025-09">{{ t('months.september') }}</option>
            <option value="2025-10">{{ t('months.october') }}</option>
            <option value="2025-11">{{ t('months.november') }}</option>
            <option value="2025-12">{{ t('months.december') }}</option>
            <option value="Q1-2025">{{ t('filters.quarters.q1') }}</option>
            <option value="Q2-2025">{{ t('filters.quarters.q2') }}</option>
            <option value="Q3-2025">{{ t('filters.quarters.q3') }}</option>
            <option value="Q4-2025">{{ t('filters.quarters.q4') }}</option>
          </select>
        </div>

        <div class="filter-group">
          <label>{{ t('filters.location') }}</label>
          <select v-model="selectedLocation" class="filter-select">
            <option value="all">{{ t('filters.all') }}</option>
            <option value="San Francisco">{{ t('warehouses.sanFrancisco') }}</option>
            <option value="London">{{ t('warehouses.london') }}</option>
            <option value="Tokyo">{{ t('warehouses.tokyo') }}</option>
          </select>
        </div>

        <div class="filter-group">
          <label>{{ t('filters.category') }}</label>
          <select v-model="selectedCategory" class="filter-select">
            <option value="all">{{ t('filters.all') }}</option>
            <option value="circuit boards">{{ t('categories.circuitBoards') }}</option>
            <option value="sensors">{{ t('categories.sensors') }}</option>
            <option value="actuators">{{ t('categories.actuators') }}</option>
            <option value="controllers">{{ t('categories.controllers') }}</option>
            <option value="power supplies">{{ t('categories.powerSupplies') }}</option>
          </select>
        </div>

        <div class="filter-group">
          <label>{{ t('filters.orderStatus') }}</label>
          <select v-model="selectedStatus" class="filter-select">
            <option value="all">{{ t('filters.all') }}</option>
            <option value="delivered">{{ t('status.delivered') }}</option>
            <option value="shipped">{{ t('status.shipped') }}</option>
            <option value="processing">{{ t('status.processing') }}</option>
            <option value="backordered">{{ t('status.backordered') }}</option>
          </select>
        </div>
      </div>

      <button
        class="reset-filters-btn"
        type="button"
        @click="resetFilters"
        :disabled="!hasActiveFilters"
        title="Reset all filters"
        aria-label="Reset all filters"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
        </svg>
      </button>

      <div v-if="chips.length || unrecognizedWords.length || showNothing" class="nl-chips" aria-live="polite">
        <span
          v-for="chip in chips"
          :key="chip.field"
          :class="['nl-chip', { 'nl-chip-preview': isTyping }]"
        >
          <span class="nl-chip-field">{{ chip.fieldLabel }}</span>
          <span class="nl-chip-value">{{ chip.valueLabel }}</span>
          <button
            v-if="!isTyping"
            type="button"
            class="nl-chip-remove"
            :aria-label="t('filters.nl.removeChip', { label: chip.fieldLabel + ': ' + chip.valueLabel })"
            @click="removeChip(chip.field)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </span>

        <span v-if="unrecognizedWords.length" class="nl-unrecognized">
          <span class="nl-unrecognized-label">{{ t('filters.nl.notUnderstood') }}</span>
          <span v-for="(w, i) in unrecognizedWords" :key="w + i" class="nl-chip nl-chip-unknown">{{ w }}</span>
        </span>

        <span v-if="showNothing" class="nl-nothing">{{ t('filters.nl.nothing') }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { parseFilterQuery } from '../utils/parseFilterQuery'

const MONTH_KEYS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const LOCATION_KEYS = { 'San Francisco': 'sanFrancisco', London: 'london', Tokyo: 'tokyo' }
const CATEGORY_KEYS = {
  'circuit boards': 'circuitBoards',
  sensors: 'sensors',
  actuators: 'actuators',
  controllers: 'controllers',
  'power supplies': 'powerSupplies'
}
const FIELD_LABEL_KEYS = {
  period: 'filters.timePeriod',
  location: 'filters.location',
  category: 'filters.category',
  status: 'filters.orderStatus'
}

export default {
  name: 'FilterBar',
  setup() {
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      hasActiveFilters,
      resetFilters,
      applyFilterQuery
    } = useFilters()

    const { t } = useI18n()

    const nlText = ref('')
    // Words from the last applied query that were not understood (shown until the next edit)
    const appliedUnrecognized = ref([])

    const isTyping = computed(() => nlText.value.trim() !== '')
    const preview = computed(() => (isTyping.value ? parseFilterQuery(nlText.value) : null))

    // Translated display text for a filter value (values match the select option values)
    const valueLabel = (field, v) => {
      if (field === 'period') {
        const q = /^Q([1-4])-/.exec(v)
        if (q) return t('filters.quarters.q' + q[1])
        const m = /^\d{4}-(\d{2})$/.exec(v)
        return m ? t('months.' + MONTH_KEYS[Number(m[1]) - 1]) : v
      }
      if (field === 'location') return LOCATION_KEYS[v] ? t('warehouses.' + LOCATION_KEYS[v]) : v
      if (field === 'category') return CATEGORY_KEYS[v] ? t('categories.' + CATEGORY_KEYS[v]) : v
      return t('status.' + v)
    }

    // While typing: chips preview the parse. Otherwise: chips mirror the active filters
    // (so dropdown selections show up too).
    const chips = computed(() => {
      const source = isTyping.value
        ? preview.value.filters
        : {
            period: selectedPeriod.value,
            location: selectedLocation.value,
            category: selectedCategory.value,
            status: selectedStatus.value
          }
      return Object.keys(FIELD_LABEL_KEYS)
        .filter(field => source[field] && source[field] !== 'all')
        .map(field => ({
          field,
          fieldLabel: t(FIELD_LABEL_KEYS[field]),
          valueLabel: valueLabel(field, source[field])
        }))
    })

    const unrecognizedWords = computed(() =>
      isTyping.value ? preview.value.unrecognized : appliedUnrecognized.value
    )

    const showNothing = computed(() => isTyping.value && chips.value.length === 0)

    watch(nlText, () => { appliedUnrecognized.value = [] })

    const submitNl = () => {
      if (!isTyping.value) return
      const result = applyFilterQuery(nlText.value)
      if (Object.keys(result.filters).length) {
        // Applied: clear the input; chips now reflect the active filters
        appliedUnrecognized.value = result.unrecognized
        nlText.value = ''
        // watch(nlText) resets appliedUnrecognized on the next tick; re-set after it runs
        Promise.resolve().then(() => { appliedUnrecognized.value = result.unrecognized })
      }
    }

    const clearNl = () => { nlText.value = '' }

    const refByField = {
      period: selectedPeriod,
      location: selectedLocation,
      category: selectedCategory,
      status: selectedStatus
    }
    const removeChip = (field) => {
      refByField[field].value = 'all'
      appliedUnrecognized.value = []
    }

    return {
      t,
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      hasActiveFilters,
      resetFilters,
      nlText,
      isTyping,
      chips,
      unrecognizedWords,
      showNothing,
      submitNl,
      clearNl,
      removeChip
    }
  }
}
</script>

<style scoped>
/* Sticky sub-bar under the topbar; same horizontal padding as page content */
.filters-bar {
  position: sticky;
  top: var(--topbar-height);
  z-index: 20;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.filters-container {
  max-width: var(--content-max-width);
  margin: 0 auto;
  min-height: var(--filterbar-height);
  padding: var(--space-2) var(--space-8);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
}

.nl-search {
  position: relative;
  flex: 0 1 280px;
  min-width: 200px;
}

.nl-icon {
  position: absolute;
  left: var(--space-3);
  top: 50%;
  width: 14px;
  height: 14px;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  pointer-events: none;
}

.nl-input {
  width: 100%;
  height: var(--control-height);
  padding: 0 var(--space-3) 0 var(--space-8);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-sm);
  color: var(--color-text);
  transition: border-color var(--transition), box-shadow var(--transition);
}

.nl-input::placeholder {
  color: var(--color-text-muted);
}

.nl-input:hover {
  border-color: var(--color-border-strong);
}

.nl-input:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

.nl-chips {
  flex: 1 0 100%;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.nl-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 24px;
  padding: 0 var(--space-2) 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface-hover);
  color: var(--color-text);
  white-space: nowrap;
}

.nl-chip-preview {
  border-style: dashed;
  padding-right: var(--space-3);
}

.nl-chip-field {
  color: var(--color-text-muted);
}

.nl-chip-value {
  font-weight: var(--weight-medium);
}

.nl-chip-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.nl-chip-remove:hover {
  background: var(--color-border);
  color: var(--color-text);
}

.nl-chip-remove:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.nl-chip-remove svg {
  width: 10px;
  height: 10px;
}

.nl-unrecognized {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.nl-unrecognized-label {
  color: var(--color-text-muted);
}

.nl-chip-unknown {
  padding: 0 var(--space-3);
  border-style: dashed;
  background: transparent;
  color: var(--color-text-muted);
  text-decoration: line-through;
}

.nl-nothing {
  color: var(--color-text-muted);
}

.filters-grid {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  flex: 1;
  min-width: 0;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.filter-group label {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.filter-select {
  height: var(--control-height);
  min-width: 132px;
  padding: 0 var(--space-8) 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E")
    no-repeat right var(--space-3) center / 14px;
  appearance: none;
  -webkit-appearance: none;
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text);
  cursor: pointer;
  transition: border-color var(--transition), box-shadow var(--transition);
}

.filter-select:hover {
  border-color: var(--color-border-strong);
}

.filter-select:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

.reset-filters-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--control-height);
  height: var(--control-height);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  cursor: pointer;
  flex-shrink: 0;
  transition: background var(--transition), color var(--transition), border-color var(--transition);
}

.reset-filters-btn:hover:not(:disabled) {
  background: var(--color-surface-hover);
  border-color: var(--color-border-strong);
  color: var(--color-text);
}

.reset-filters-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.reset-filters-btn svg {
  width: 16px;
  height: 16px;
}

/* Small screens: one horizontally scrollable row instead of a tall wrapped block */
@media (max-width: 900px) {
  .filters-container {
    padding: var(--space-2) var(--space-4);
    gap: var(--space-3);
  }
  .filters-grid {
    flex-wrap: nowrap;
    overflow-x: auto;
    gap: var(--space-4);
    scrollbar-width: none;
  }
  .filters-grid::-webkit-scrollbar {
    display: none;
  }
  .filter-select {
    min-width: 120px;
  }
  /* Input takes its own full-width row above the dropdowns */
  .nl-search {
    flex: 1 0 100%;
  }
}
</style>
