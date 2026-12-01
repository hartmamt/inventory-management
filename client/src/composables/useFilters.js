import { ref, computed } from 'vue'
import { parseFilterQuery } from '../utils/parseFilterQuery'

// Shared filter state (singleton pattern)
const selectedPeriod = ref('all')
const selectedLocation = ref('all')
const selectedCategory = ref('all')
const selectedStatus = ref('all')

export function useFilters() {
  // Check if any filters are active
  const hasActiveFilters = computed(() => {
    return selectedPeriod.value !== 'all' ||
           selectedLocation.value !== 'all' ||
           selectedCategory.value !== 'all' ||
           selectedStatus.value !== 'all'
  })

  // Reset all filters to default
  const resetFilters = () => {
    selectedPeriod.value = 'all'
    selectedLocation.value = 'all'
    selectedCategory.value = 'all'
    selectedStatus.value = 'all'
  }

  // Get current filters as an object for API calls
  const getCurrentFilters = () => {
    const filters = {
      warehouse: selectedLocation.value,
      category: selectedCategory.value,
      status: selectedStatus.value
    }

    // Map period to month format for API
    if (selectedPeriod.value !== 'all') {
      filters.month = selectedPeriod.value
    }

    return filters
  }

  /**
   * Apply a plain-language query ("Tokyo electronics last quarter", "東京 回路基板 前四半期")
   * to the global filters. The text fully describes the new filter state: any filter the
   * text does not mention goes back to 'all'. If nothing was recognised, filters are left
   * untouched so a typo doesn't wipe the user's current view.
   * Returns the parse result ({ filters, unrecognized }) for the caller to display.
   */
  const applyFilterQuery = (text) => {
    const result = parseFilterQuery(text)
    const f = result.filters
    if (Object.keys(f).length) {
      selectedPeriod.value = f.period || 'all'
      selectedLocation.value = f.location || 'all'
      selectedCategory.value = f.category || 'all'
      selectedStatus.value = f.status || 'all'
    }
    return result
  }

  return {
    // State
    selectedPeriod,
    selectedLocation,
    selectedCategory,
    selectedStatus,

    // Computed
    hasActiveFilters,

    // Methods
    resetFilters,
    getCurrentFilters,
    applyFilterQuery
  }
}
