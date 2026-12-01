export default {
  // Navigation
  nav: {
    overview: 'Overview',
    inventory: 'Inventory',
    orders: 'Orders',
    finance: 'Finance',
    demandForecast: 'Demand forecast',
    restocking: 'Restocking',
    companyName: 'Catalyst Components',
    subtitle: 'Inventory management system',
    reports: 'Reports',
    sections: {
      operations: 'Operations',
      planning: 'Planning'
    },
    aria: {
      main: 'Main',
      sidebar: 'Sidebar',
      openMenu: 'Open navigation',
      closeMenu: 'Close navigation',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar'
    }
  },

  // Dashboard
  dashboard: {
    title: 'Overview',
    kpi: {
      title: 'Key performance indicators',
      inventoryTurnover: 'Inventory turnover rate',
      ordersFulfilled: 'Orders fulfilled',
      orderFillRate: 'Order fill rate',
      revenue: 'Revenue (Orders)',
      revenueYTD: 'Revenue (Orders) YTD',
      revenueMTD: 'Revenue (Orders) MTD',
      avgProcessingTime: 'Avg processing time (days)',
      goal: 'Goal',
      belowReorderPoint: 'At or below reorder point'
    },
    summary: {
      title: 'Summary'
    },
    orderHealth: {
      title: 'Order health',
      totalOrders: 'Total orders',
      revenue: 'Revenue',
      avgOrderValue: 'Avg order value',
      onTimeRate: 'On-time rate',
      avgFulfillmentDays: 'Avg fulfillment (days)',
      total: 'Total'
    },
    ordersByMonth: {
      title: 'Orders by month'
    },
    inventoryValue: {
      title: 'Inventory value by category'
    },
    inventoryShortages: {
      title: 'Inventory shortages',
      noShortages: 'No inventory shortages - all orders can be fulfilled!',
      noData: 'No inventory data for selected filters',
      orderId: 'Order ID',
      sku: 'SKU',
      itemName: 'Item name',
      quantityNeeded: 'Quantity needed',
      quantityAvailable: 'Quantity available',
      shortage: 'Shortage',
      daysDelayed: 'Days delayed',
      priority: 'Priority',
      unitsShort: 'units short',
      days: 'days'
    },
    attention: {
      title: 'Needs attention',
      viewAll: 'View all',
      empty: 'Nothing needs attention right now.',
      showingTop: 'Showing top {shown} of {total} items, sorted by severity',
      types: {
        lowStock: 'Low stock',
        overdue: 'Overdue',
        spike: 'Demand spike'
      },
      severity: {
        critical: 'Critical',
        high: 'High',
        medium: 'Medium'
      },
      reasons: {
        lowStock: '{onHand} on hand, reorder point {reorder}',
        overdue: '{days} days past expected delivery ({status})',
        spike: 'Forecast up {pct}% ({current} to {forecast} units)'
      },
      actions: {
        restock: 'Restock',
        viewOrder: 'View orders',
        planDemand: 'Review demand'
      }
    },
    topProducts: {
      title: 'Top products by revenue',
      sku: 'SKU',
      product: 'Product',
      category: 'Category',
      warehouse: 'Warehouse',
      stockStatus: 'Stock status',
      revenue: 'Revenue',
      unitsOrdered: 'Units ordered',
      firstOrder: 'First order',
      inStock: 'In stock',
      lowStock: 'Low stock'
    }
  },

  // Inventory
  inventory: {
    title: 'Inventory',
    description: 'Track and manage all inventory items',
    stockLevels: 'Stock levels',
    skus: 'SKUs',
    searchPlaceholder: 'Search by item name...',
    clearSearch: 'Clear search',
    totalItems: 'Total items',
    totalValue: 'Total value',
    lowStockItems: 'Low stock items',
    warehouses: 'Warehouses',
    table: {
      sku: 'SKU',
      itemName: 'Item name',
      name: 'Name',
      category: 'Category',
      warehouse: 'Warehouse',
      quantity: 'Quantity',
      quantityOnHand: 'Quantity on hand',
      reorderPoint: 'Reorder point',
      unitCost: 'Unit cost',
      unitPrice: 'Unit price',
      totalValue: 'Total value',
      location: 'Location',
      status: 'Status'
    }
  },

  // Orders
  orders: {
    title: 'Orders',
    description: 'View and manage customer orders',
    allOrders: 'All orders',
    totalOrders: 'Total orders',
    totalRevenue: 'Total revenue',
    avgOrderValue: 'Avg order value',
    onTimeDelivery: 'On-time delivery',
    itemsCount: '{count} items',
    quantity: 'Qty',
    table: {
      orderNumber: 'Order number',
      orderId: 'Order ID',
      orderDate: 'Order date',
      date: 'Date',
      customer: 'Customer',
      category: 'Category',
      warehouse: 'Warehouse',
      items: 'Items',
      value: 'Value',
      totalValue: 'Total value',
      status: 'Status',
      expectedDelivery: 'Expected delivery',
      actualDelivery: 'Actual delivery'
    },
    submitted: {
      title: 'Submitted orders',
      empty: 'No restock orders have been submitted yet.',
      leadTimeDays: '{days} days',
      table: {
        orderNumber: 'Order number',
        submittedDate: 'Submitted',
        items: 'Items',
        totalValue: 'Total value',
        leadTime: 'Lead time',
        expectedDelivery: 'Expected delivery',
        status: 'Status'
      }
    }
  },

  // Restocking
  restocking: {
    title: 'Restocking',
    description: 'Set a budget and order the items with the largest demand gaps first',
    budgetTitle: 'Budget',
    budgetHint: 'Drag to adjust. The maximum covers every current demand gap.',
    budgetSliderLabel: 'Restocking budget',
    stats: {
      budget: 'Budget',
      recommendedTotal: 'Recommended total',
      remainingBudget: 'Remaining budget',
      itemsToRestock: 'Items to restock'
    },
    recommendations: 'Recommended items',
    updating: 'Updating...',
    empty: 'The budget is too small to cover any recommended items. Increase it to see recommendations.',
    leadTimeDays: '{days} days',
    placeOrder: 'Place order',
    placingOrder: 'Placing order...',
    orderSuccess: 'Order {orderNumber} submitted.',
    orderLeadTime: 'Lead time: {days} days. Expected delivery: {date}.',
    viewOrders: 'View in Orders',
    orderFailed: 'Failed to place order',
    loadFailed: 'Failed to load restocking recommendations',
    table: {
      sku: 'SKU',
      itemName: 'Item name',
      trend: 'Trend',
      supplier: 'Supplier',
      quantity: 'Quantity',
      unitCost: 'Unit cost',
      lineTotal: 'Line total',
      leadTime: 'Lead time'
    }
  },

  // Finance/Spending
  finance: {
    title: 'Finance dashboard',
    description: 'Track revenue, costs, and financial performance',
    totalRevenue: 'Total revenue',
    totalCosts: 'Total costs',
    netProfit: 'Net profit',
    avgOrderValue: 'Avg order value',
    fromOrders: 'From {count} orders',
    costBreakdown: 'Procurement + operational + labor + overhead',
    margin: 'margin',
    perOrderRevenue: 'Per order revenue',
    revenueVsCosts: {
      title: 'Monthly revenue vs costs',
      revenue: 'Revenue',
      costs: 'Total costs'
    },
    monthlyCostFlow: {
      title: 'Monthly cost flow',
      procurement: 'Procurement',
      operational: 'Operational',
      labor: 'Labor',
      overhead: 'Overhead'
    },
    categorySpending: {
      title: 'Spending by category',
      ofTotal: 'of total'
    },
    transactions: {
      title: 'Recent transactions',
      id: 'ID',
      description: 'Description',
      vendor: 'Vendor',
      date: 'Date',
      amount: 'Amount'
    }
  },

  // Demand Forecast
  demand: {
    title: 'Demand forecast',
    description: 'Analyze demand trends and forecasts',
    increasingDemand: 'Increasing demand',
    stableDemand: 'Stable demand',
    decreasingDemand: 'Decreasing demand',
    itemsCount: '{count} items',
    more: 'more...',
    demandForecasts: 'Demand forecasts',
    table: {
      sku: 'SKU',
      itemName: 'Item name',
      currentDemand: 'Current demand',
      forecastedDemand: 'Forecasted demand',
      change: 'Change',
      trend: 'Trend',
      period: 'Period'
    }
  },

  // Filters
  filters: {
    timePeriod: 'Time period',
    location: 'Location',
    category: 'Category',
    orderStatus: 'Order status',
    all: 'All',
    allMonths: 'All months',
    quarters: { q1: 'Q1 2025', q2: 'Q2 2025', q3: 'Q3 2025', q4: 'Q4 2025' },
    nl: {
      placeholder: 'Try "Tokyo electronics last quarter"',
      label: 'Filter in plain language',
      understood: 'Understood',
      notUnderstood: 'Not understood',
      nothing: 'No filters recognised. Try a warehouse, category, status or period.',
      removeChip: 'Remove {label} filter',
      clear: 'Clear'
    }
  },

  // Statuses
  status: {
    delivered: 'Delivered',
    shipped: 'Shipped',
    processing: 'Processing',
    backordered: 'Backordered',
    submitted: 'Submitted',
    inStock: 'In stock',
    lowStock: 'Low stock',
    adequate: 'Adequate'
  },

  // Trends
  trends: {
    increasing: 'Increasing',
    stable: 'Stable',
    decreasing: 'Decreasing'
  },

  // Priority
  priority: {
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  },

  // Categories
  categories: {
    circuitBoards: 'Circuit boards',
    sensors: 'Sensors',
    actuators: 'Actuators',
    controllers: 'Controllers',
    powerSupplies: 'Power supplies'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: 'Raw materials',
    components: 'Components',
    equipment: 'Equipment',
    consumables: 'Consumables'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'San Francisco',
    london: 'London',
    tokyo: 'Tokyo'
  },

  // Months
  months: {
    jan: 'Jan',
    feb: 'Feb',
    mar: 'Mar',
    apr: 'Apr',
    may: 'May',
    jun: 'Jun',
    jul: 'Jul',
    aug: 'Aug',
    sep: 'Sep',
    oct: 'Oct',
    nov: 'Nov',
    dec: 'Dec',
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December'
  },

  // Profile Menu
  profile: {
    profileDetails: 'Profile details',
    myTasks: 'My tasks',
    logout: 'Logout'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'Profile details',
    email: 'Email',
    department: 'Department',
    location: 'Location',
    phone: 'Phone',
    joinDate: 'Join date',
    employeeId: 'Employee ID',
    close: 'Close'
  },

  // Tasks Modal
  tasks: {
    title: 'My tasks',
    taskTitle: 'Task title',
    taskTitlePlaceholder: 'Enter task title...',
    priority: 'Priority',
    dueDate: 'Due date',
    addTask: 'Add task',
    noTasks: 'No tasks yet. Add your first task above!'
  },

  // Language
  language: {
    english: 'English',
    japanese: 'Japanese',
    selectLanguage: 'Select Language'
  },

  // Reports
  reports: {
    title: 'Performance reports',
    description: 'View quarterly performance metrics and monthly trends',
    loading: 'Loading reports...',
    error: 'Failed to load reports. Please try again.',
    empty: 'No report data matches the current filters.',
    na: 'N/A',
    summaryLabel: 'Summary',
    monthLabel: '{month} {year}',
    kpi: {
      totalRevenue: 'Total revenue (YTD)',
      avgMonthlyRevenue: 'Avg monthly revenue',
      totalOrders: 'Total orders (YTD)',
      bestQuarter: 'Best performing quarter'
    },
    quarterly: {
      title: 'Quarterly performance',
      table: {
        quarter: 'Quarter',
        totalOrders: 'Total orders',
        totalRevenue: 'Total revenue',
        avgOrderValue: 'Avg order value',
        fulfillmentRate: 'Fulfillment rate'
      }
    },
    trend: {
      title: 'Monthly revenue trend'
    },
    mom: {
      title: 'Month-over-month analysis',
      table: {
        month: 'Month',
        orders: 'Orders',
        revenue: 'Revenue',
        change: 'Change',
        growthRate: 'Growth rate'
      }
    }
  },

  // Backlog
  backlog: {
    title: 'Backlog management',
    description: 'Track and resolve inventory shortages',
    loading: 'Loading backlog...',
    error: 'Failed to load backlog: {message}',
    empty: 'No backlog items - all orders can be fulfilled!',
    unitsShort: '{count} units short',
    daysCount: '{count} days',
    daysCountOne: '{count} day',
    stats: {
      high: 'High priority',
      medium: 'Medium priority',
      low: 'Low priority',
      total: 'Total backlog items'
    },
    card: {
      title: 'Backlog items'
    },
    table: {
      orderId: 'Order ID',
      sku: 'SKU',
      itemName: 'Item name',
      quantityNeeded: 'Quantity needed',
      quantityAvailable: 'Quantity available',
      shortage: 'Shortage',
      daysDelayed: 'Days delayed',
      priority: 'Priority'
    }
  },

  // Common
  common: {
    loading: 'Loading...',
    error: 'Error',
    noData: 'No data available',
    viewDetails: 'View details',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    items: 'items'
  }
  ,
  palette: {
    nl: {
      applied: 'Filters set from plain language:',
      ignored: 'Ignored: {words}',
      hint: 'Plain language also works, e.g. tokyo electronics last quarter'
    },
    title: 'CATALYST TERMINAL v1.0',
    boot: 'Type help for commands. Esc to close.',
    prompt: '>',
    inputLabel: 'Command',
    dialogLabel: 'Command palette',
    unknown: 'Unknown command: {cmd}. Type help.',
    error: 'Command failed. Is the API running?',
    running: 'Working...',
    more: '  ...and {n} more',
    all: 'all',
    lowFlag: '[LOW]',
    help: {
      title: 'COMMANDS',
      keys: 'Tab completes, Up/Down recalls history, Esc closes.',
      usage: { goto: 'goto <page>', sku: 'sku <SKU|text>', lowstock: 'lowstock', orders: 'orders <status>', restock: 'restock <budget>', filter: 'filter [key value]', lang: 'lang en|ja', clear: 'clear', exit: 'exit' },
      desc: { goto: 'Open a page', sku: 'Look up or search SKUs', lowstock: 'Items at or below reorder point', orders: 'Orders by status', restock: 'Restock plan for a budget', filter: 'Show or set filters', lang: 'Switch language', clear: 'Clear the screen', exit: 'Close the terminal' }
    },
    goto: { usage: 'Usage: goto <page>', unknown: 'No page called {page}.', done: 'Opened {page}.' },
    sku: { usage: 'Usage: sku <SKU or search text>', none: 'No SKU matches {q}.', matches: '{n} match(es):', onHand: 'On hand', reorderAt: 'Reorder at', unitCost: 'Unit cost' },
    lowstock: { none: 'All stock is above reorder points.', title: '{n} item(s) at or below reorder point:' },
    orders: { unknown: 'Unknown status: {status}', title: '{n} {status} order(s), {total} total' },
    restock: { usage: 'Usage: restock <budget>, e.g. restock 10000', none: 'Nothing to restock within that budget.', title: 'Restock plan for {budget}:', total: 'Total {total}, {left} left over.', hint: 'Open the Restocking page (goto restocking) to place the order.' },
    filter: { title: 'Current filters:', usage: 'filter <period|warehouse|category|status> <value>, or filter reset', reset: 'Filters reset.', set: '{key} set to {value}.' },
    lang: { usage: 'Usage: lang en|ja', done: 'Language set to English.' }
  }
}
