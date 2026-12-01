export default {
  // Navigation
  nav: {
    overview: '概要',
    inventory: '在庫',
    orders: '注文',
    finance: '財務',
    demandForecast: '需要予測',
    restocking: '補充発注',
    companyName: '触媒コンポーネンツ',
    subtitle: '在庫管理システム',
    reports: 'レポート',
    sections: {
      operations: '業務',
      planning: '計画'
    },
    aria: {
      main: 'メイン',
      sidebar: 'サイドバー',
      openMenu: 'ナビゲーションを開く',
      closeMenu: 'ナビゲーションを閉じる',
      collapseSidebar: 'サイドバーを折りたたむ',
      expandSidebar: 'サイドバーを展開'
    }
  },

  // Dashboard
  dashboard: {
    title: '概要',
    kpi: {
      title: '主要業績評価指標',
      inventoryTurnover: '在庫回転率',
      ordersFulfilled: '注文履行数',
      orderFillRate: '注文充足率',
      revenue: '収益（注文）',
      revenueYTD: '収益（注文）年初来',
      revenueMTD: '収益（注文）月初来',
      avgProcessingTime: '平均処理時間（日）',
      goal: '目標',
      belowReorderPoint: '発注点以下'
    },
    summary: {
      title: '概要'
    },
    orderHealth: {
      title: '注文状況',
      totalOrders: '総注文数',
      revenue: '収益',
      avgOrderValue: '平均注文額',
      onTimeRate: '定時配達率',
      avgFulfillmentDays: '平均履行日数',
      total: '合計'
    },
    ordersByMonth: {
      title: '月別注文数'
    },
    inventoryValue: {
      title: 'カテゴリ別在庫価値'
    },
    inventoryShortages: {
      title: '在庫不足',
      noShortages: '在庫不足なし - すべての注文を履行できます！',
      noData: '選択したフィルターのデータがありません',
      orderId: '注文ID',
      sku: 'SKU',
      itemName: '品目名',
      quantityNeeded: '必要数量',
      quantityAvailable: '在庫数量',
      shortage: '不足',
      daysDelayed: '遅延日数',
      priority: '優先度',
      unitsShort: '単位不足',
      days: '日'
    },
    attention: {
      title: '要対応',
      viewAll: 'すべて表示',
      empty: '現在、対応が必要な項目はありません。',
      showingTop: '{total}件中、重要度の高い上位{shown}件を表示',
      types: {
        lowStock: '在庫不足',
        overdue: '納期遅延',
        spike: '需要急増'
      },
      severity: {
        critical: '緊急',
        high: '高',
        medium: '中'
      },
      reasons: {
        lowStock: '在庫{onHand}個（発注点{reorder}個）',
        overdue: '納品予定日から{days}日超過（{status}）',
        spike: '需要予測が{pct}%増加（{current}→{forecast}個）'
      },
      actions: {
        restock: '補充する',
        viewOrder: '注文を確認',
        planDemand: '需要を確認'
      }
    },
    topProducts: {
      title: '収益別トップ製品',
      sku: 'SKU',
      product: '製品',
      category: 'カテゴリ',
      warehouse: '倉庫',
      stockStatus: '在庫状況',
      revenue: '収益',
      unitsOrdered: '注文数量',
      firstOrder: '初回注文',
      inStock: '在庫あり',
      lowStock: '在庫僅少'
    }
  },

  // Inventory
  inventory: {
    title: '在庫',
    description: 'すべての在庫品目の追跡と管理',
    stockLevels: '在庫レベル',
    skus: 'SKU',
    searchPlaceholder: '品目名で検索...',
    clearSearch: '検索をクリア',
    totalItems: '総品目数',
    totalValue: '総価値',
    lowStockItems: '在庫僅少品目',
    warehouses: '倉庫',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      name: '名前',
      category: 'カテゴリ',
      warehouse: '倉庫',
      quantity: '数量',
      quantityOnHand: '手持在庫数',
      reorderPoint: '再注文点',
      unitCost: '単価',
      unitPrice: '単価',
      totalValue: '総価値',
      location: '場所',
      status: 'ステータス'
    }
  },

  // Orders
  orders: {
    title: '注文',
    description: '顧客注文の表示と管理',
    allOrders: 'すべての注文',
    totalOrders: '総注文数',
    totalRevenue: '総収益',
    avgOrderValue: '平均注文額',
    onTimeDelivery: '定時配達',
    itemsCount: '{count}件',
    quantity: '数量',
    table: {
      orderNumber: '注文番号',
      orderId: '注文ID',
      orderDate: '注文日',
      date: '日付',
      customer: '顧客',
      category: 'カテゴリ',
      warehouse: '倉庫',
      items: '品目',
      value: '価格',
      totalValue: '合計金額',
      status: 'ステータス',
      expectedDelivery: '予定配達日',
      actualDelivery: '実際の配達日'
    },
    submitted: {
      title: '発注済みの補充注文',
      empty: '発注済みの補充注文はまだありません。',
      leadTimeDays: '{days}日',
      table: {
        orderNumber: '注文番号',
        submittedDate: '発注日',
        items: '品目',
        totalValue: '合計金額',
        leadTime: 'リードタイム',
        expectedDelivery: '入荷予定日',
        status: 'ステータス'
      }
    }
  },

  // Restocking
  restocking: {
    title: '補充発注',
    description: '予算を設定し、需要との差が大きい品目から優先して発注します',
    budgetTitle: '予算',
    budgetHint: 'スライダーで調整できます。最大値で現在の需要不足をすべて補えます。',
    budgetSliderLabel: '補充発注の予算',
    stats: {
      budget: '予算',
      recommendedTotal: '推奨合計額',
      remainingBudget: '予算残高',
      itemsToRestock: '補充品目数'
    },
    recommendations: '推奨品目',
    updating: '更新中...',
    empty: '予算が少ないため、推奨できる品目がありません。予算を増やしてください。',
    leadTimeDays: '{days}日',
    placeOrder: '発注する',
    placingOrder: '発注中...',
    orderSuccess: '注文 {orderNumber} を発注しました。',
    orderLeadTime: 'リードタイム: {days}日。入荷予定日: {date}。',
    viewOrders: '注文一覧で確認',
    orderFailed: '発注に失敗しました',
    loadFailed: '補充発注の推奨データを読み込めませんでした',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      trend: '傾向',
      supplier: '仕入先',
      quantity: '数量',
      unitCost: '単価',
      lineTotal: '小計',
      leadTime: 'リードタイム'
    }
  },

  // Finance/Spending
  finance: {
    title: '財務ダッシュボード',
    description: '収益、コスト、財務パフォーマンスの追跡',
    totalRevenue: '総収益',
    totalCosts: '総コスト',
    netProfit: '純利益',
    avgOrderValue: '平均注文額',
    fromOrders: '{count}件の注文から',
    costBreakdown: '調達 + 運営 + 人件費 + 間接費',
    margin: 'マージン',
    perOrderRevenue: '注文あたりの収益',
    revenueVsCosts: {
      title: '月別収益対コスト',
      revenue: '収益',
      costs: '総コスト'
    },
    monthlyCostFlow: {
      title: '月別コストフロー',
      procurement: '調達',
      operational: '運営',
      labor: '人件費',
      overhead: '間接費'
    },
    categorySpending: {
      title: 'カテゴリ別支出',
      ofTotal: '全体の'
    },
    transactions: {
      title: '最近の取引',
      id: 'ID',
      description: '説明',
      vendor: 'ベンダー',
      date: '日付',
      amount: '金額'
    }
  },

  // Demand Forecast
  demand: {
    title: '需要予測',
    description: '需要動向の分析と将来のニーズの予測',
    increasingDemand: '需要増加',
    stableDemand: '需要安定',
    decreasingDemand: '需要減少',
    itemsCount: '{count}件',
    more: 'さらに...',
    demandForecasts: '需要予測',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      currentDemand: '現在の需要',
      forecastedDemand: '予測需要',
      change: '変化',
      trend: 'トレンド',
      period: '期間'
    }
  },

  // Filters
  filters: {
    timePeriod: '期間',
    location: '場所',
    category: 'カテゴリ',
    orderStatus: '注文ステータス',
    all: 'すべて',
    allMonths: 'すべての月',
    quarters: { q1: '2025年 第1四半期', q2: '2025年 第2四半期', q3: '2025年 第3四半期', q4: '2025年 第4四半期' },
    nl: {
      placeholder: '例:「東京 回路基板 前四半期」',
      label: '自然な言葉で絞り込み',
      understood: '解釈',
      notUnderstood: '不明',
      nothing: 'フィルターを認識できませんでした。倉庫、カテゴリ、ステータス、期間を入力してください。',
      removeChip: '{label} のフィルターを解除',
      clear: 'クリア'
    }
  },

  // Statuses
  status: {
    delivered: '配達済み',
    shipped: '出荷済み',
    processing: '処理中',
    backordered: 'バックオーダー',
    submitted: '発注済み',
    inStock: '在庫あり',
    lowStock: '在庫僅少',
    adequate: '適量'
  },

  // Trends
  trends: {
    increasing: '増加',
    stable: '安定',
    decreasing: '減少'
  },

  // Priority
  priority: {
    high: '高',
    medium: '中',
    low: '低'
  },

  // Categories
  categories: {
    circuitBoards: '回路基板',
    sensors: 'センサー',
    actuators: 'アクチュエータ',
    controllers: 'コントローラー',
    powerSupplies: '電源'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: '原材料',
    components: '部品',
    equipment: '設備',
    consumables: '消耗品'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'サンフランシスコ',
    london: 'ロンドン',
    tokyo: '東京'
  },

  // Months
  months: {
    jan: '1月',
    feb: '2月',
    mar: '3月',
    apr: '4月',
    may: '5月',
    jun: '6月',
    jul: '7月',
    aug: '8月',
    sep: '9月',
    oct: '10月',
    nov: '11月',
    dec: '12月',
    january: '1月',
    february: '2月',
    march: '3月',
    april: '4月',
    june: '6月',
    july: '7月',
    august: '8月',
    september: '9月',
    october: '10月',
    november: '11月',
    december: '12月'
  },

  // Profile Menu
  profile: {
    profileDetails: 'プロフィール詳細',
    myTasks: 'マイタスク',
    logout: 'ログアウト'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'プロフィール詳細',
    email: 'メールアドレス',
    department: '部署',
    location: '勤務地',
    phone: '電話番号',
    joinDate: '入社日',
    employeeId: '社員ID',
    close: '閉じる'
  },

  // Tasks Modal
  tasks: {
    title: 'マイタスク',
    taskTitle: 'タスク名',
    taskTitlePlaceholder: 'タスク名を入力...',
    priority: '優先度',
    dueDate: '期限',
    addTask: 'タスクを追加',
    noTasks: 'タスクがありません。上記からタスクを追加してください！'
  },

  // Language
  language: {
    english: 'English',
    japanese: '日本語',
    selectLanguage: '言語を選択'
  },

  // Reports
  reports: {
    title: 'パフォーマンスレポート',
    description: '四半期ごとの業績指標と月次トレンドを確認できます',
    loading: 'レポートを読み込み中...',
    error: 'レポートの読み込みに失敗しました。もう一度お試しください。',
    empty: '現在のフィルター条件に一致するレポートデータはありません。',
    na: '該当なし',
    summaryLabel: 'サマリー',
    monthLabel: '{year}年{month}',
    kpi: {
      totalRevenue: '総売上（年初来）',
      avgMonthlyRevenue: '月平均売上',
      totalOrders: '総注文数（年初来）',
      bestQuarter: '最高業績の四半期'
    },
    quarterly: {
      title: '四半期別パフォーマンス',
      table: {
        quarter: '四半期',
        totalOrders: '総注文数',
        totalRevenue: '総売上',
        avgOrderValue: '平均注文額',
        fulfillmentRate: '出荷達成率'
      }
    },
    trend: {
      title: '月次売上トレンド'
    },
    mom: {
      title: '前月比分析',
      table: {
        month: '月',
        orders: '注文数',
        revenue: '売上',
        change: '増減額',
        growthRate: '成長率'
      }
    }
  },

  // Backlog
  backlog: {
    title: 'バックログ管理',
    description: '在庫不足の状況を追跡し、解消します',
    loading: 'バックログを読み込み中...',
    error: 'バックログの読み込みに失敗しました: {message}',
    empty: 'バックログはありません。すべての注文を出荷できます。',
    unitsShort: '{count}個不足',
    daysCount: '{count}日',
    daysCountOne: '{count}日',
    stats: {
      high: '優先度: 高',
      medium: '優先度: 中',
      low: '優先度: 低',
      total: 'バックログ総件数'
    },
    card: {
      title: 'バックログ一覧'
    },
    table: {
      orderId: '注文ID',
      sku: 'SKU',
      itemName: '品名',
      quantityNeeded: '必要数量',
      quantityAvailable: '在庫数量',
      shortage: '不足数',
      daysDelayed: '遅延日数',
      priority: '優先度'
    }
  },

  // Common
  common: {
    loading: '読み込み中...',
    error: 'エラー',
    noData: 'データがありません',
    viewDetails: '詳細を見る',
    close: '閉じる',
    save: '保存',
    cancel: 'キャンセル',
    search: '検索',
    filter: 'フィルター',
    export: 'エクスポート',
    items: '件'
  },

  // Product Names
  productNames: {
    'Oil Filter Cartridge': 'オイルフィルターカートリッジ',
    'Electric Motor 5HP': '電動モーター5HP',
    'Pressure Relief Valve': '圧力リリーフバルブ',
    'Industrial Widget Type A': '産業用ウィジェットA型',
    'Single Layer PCB Assembly': '単層PCB組立',
    'Dual Layer PCB Assembly': '二層PCB組立',
    'Multi Layer PCB Assembly': '多層PCB組立',
    'Temperature Sensor Module': '温度センサーモジュール',
    'Humidity Sensor Module': '湿度センサーモジュール',
    'Pressure Sensor Module': '圧力センサーモジュール',
    'Proximity Sensor': '近接センサー',
    'Ultrasonic Distance Sensor': '超音波距離センサー',
    'Micro Servo Motor': 'マイクロサーボモータ',
    'Standard Servo Motor': '標準サーボモータ',
    'Stepper Motor NEMA 17': 'ステッピングモータNEMA 17',
    '8-bit Microcontroller': '8ビットマイコン',
    '32-bit ARM Microcontroller': '32ビットARMマイコン',
    'Digital Signal Processor': 'デジタル信号処理装置',
    '3-Axis Accelerometer': '3軸加速度センサー',
    'Gyroscope Module': 'ジャイロスコープモジュール',
    'Light Dependent Resistor': '光依存抵抗器',
    'Coil Spring Heavy Duty': 'コイルばね(重量用)',
    'Compression Spring': '圧縮ばね',
    'PWM Motor Controller': 'PWMモータコントローラ',
    'H-Bridge Motor Driver': 'Hブリッジモータドライバ',
    'Stepper Motor NEMA 23': 'ステッピングモータNEMA 23',
    'Drive Pulley': 'ドライブプーリー',
    'LED Driver IC': 'LEDドライバIC',
    '5V 10A Switching Power Supply': '5V 10Aスイッチング電源',
    '12V 5A Power Supply Module': '12V 5A電源モジュール',
    '24V 3A Industrial Power Supply': '24V 3A産業用電源',
    'Dual Output ±15V Power Supply': 'デュアル出力±15V電源',
    '48V DC Power Supply Unit': '48V DC電源ユニット',
    'USB-C PD 100W Power Supply': 'USB-C PD 100W電源',
    'Battery Backup Power Supply': 'バッテリバックアップ電源',
    'Adjustable Bench Power Supply': '可変ベンチ電源'
  },

  // Customer Names
  customerNames: {
    'MegaCorp Industries': 'メガコープ工業',
    'Elite Systems Corp': 'エリートシステムズ',
    'Horizon Technologies': 'ホライズン技術',
    'FastAssembly Ltd': 'ファストアセンブリー',
    'TechSolutions Group': 'テックソリューションズグループ',
    'Apex Engineering': 'アペックスエンジニアリング',
    'Superior Manufacturing': 'スーペリアマニュファクチャリング',
    'Cascade Manufacturing': 'カスケードマニュファクチャリング',
    'Acme Manufacturing Corp': 'アクメ製造',
    'TechBuild Industries': 'テックビルド工業',
    'Advanced Components Inc': 'アドバンストコンポーネンツ',
    'Premier Industries': 'プレミア工業',
    'Stellar Components Ltd': 'ステラコンポーネンツ',
    'Dynamic Systems Ltd': 'ダイナミックシステムズ'
  }
  ,
  palette: {
    nl: {
      applied: '自然言語からフィルターを設定しました:',
      ignored: '無視: {words}',
      hint: '自然な言葉でも使えます。例: 東京 回路基板 前四半期'
    },
    title: 'カタリスト端末 v1.0',
    boot: 'help でコマンド一覧。Esc で閉じる。',
    prompt: '>',
    inputLabel: 'コマンド',
    dialogLabel: 'コマンドパレット',
    unknown: '不明なコマンド: {cmd}。help を入力してください。',
    error: 'コマンドに失敗しました。APIは起動していますか？',
    running: '処理中...',
    more: '  ...他 {n} 件',
    all: 'すべて',
    lowFlag: '[在庫少]',
    help: {
      title: 'コマンド',
      keys: 'Tab で補完、上下キーで履歴、Esc で閉じる。',
      usage: { goto: 'goto <ページ>', sku: 'sku <SKU|文字列>', lowstock: 'lowstock', orders: 'orders <状態>', restock: 'restock <予算>', filter: 'filter [項目 値]', lang: 'lang en|ja', clear: 'clear', exit: 'exit' },
      desc: { goto: 'ページを開く', sku: 'SKUを検索', lowstock: '発注点以下の品目', orders: '状態別の注文', restock: '予算内の補充計画', filter: 'フィルターの表示・設定', lang: '言語を切り替え', clear: '画面をクリア', exit: '端末を閉じる' }
    },
    goto: { usage: '使い方: goto <ページ>', unknown: '{page} というページはありません。', done: '{page} を開きました。' },
    sku: { usage: '使い方: sku <SKUまたは検索語>', none: '{q} に一致するSKUはありません。', matches: '{n} 件一致:', onHand: '在庫', reorderAt: '発注点', unitCost: '単価' },
    lowstock: { none: 'すべての在庫が発注点を上回っています。', title: '発注点以下の品目 {n} 件:' },
    orders: { unknown: '不明な状態: {status}', title: '{status} の注文 {n} 件、合計 {total}' },
    restock: { usage: '使い方: restock <予算> 例: restock 10000', none: 'その予算で補充できる品目はありません。', title: '{budget} の補充計画:', total: '合計 {total}、残り {left}。', hint: '発注は補充ページで行えます (goto restocking)。' },
    filter: { title: '現在のフィルター:', usage: 'filter <period|warehouse|category|status> <値>、または filter reset', reset: 'フィルターをリセットしました。', set: '{key} を {value} に設定しました。' },
    lang: { usage: '使い方: lang en|ja', done: '言語を日本語に設定しました。' }
  }
}
