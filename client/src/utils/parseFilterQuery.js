// Rule-based plain-language filter parser (no AI, runs synchronously on every keystroke).
//
// Turns text like "Tokyo electronics last quarter" or "東京 回路基板 前四半期" into the
// global filter values used by useFilters():
//   { period, location, category, status }  (only the keys the text mentioned)
// plus a list of words it did not understand, so the UI can show them to the user.
//
// Relative periods ("last month", "先月", "last quarter") are anchored to the end of the
// demo dataset (December 2025), not to today's date, because every order in the mock data
// falls in 2025. Change DATA_YEAR / DATA_MONTH if the data moves.

export const DATA_YEAR = 2025
export const DATA_MONTH = 12

const pad = (n) => String(n).padStart(2, '0')
const monthValue = (m) => `${DATA_YEAR}-${pad(m)}`
const quarterValue = (q) => `Q${q}-${DATA_YEAR}`
const quarterOf = (m) => Math.floor((m - 1) / 3) + 1

// English rules use word boundaries; Japanese has no spaces, so its rules match as substrings.
// Within each field the first rule that matches wins, so longer/more specific phrases go first.
const en = (src) => new RegExp(`\\b(?:${src})\\b`, 'i')
const ja = (src) => new RegExp(src)

const LOCATION_RULES = [
  { re: en('san francisco|sf|bay area|california'), value: 'San Francisco' },
  { re: ja('サンフランシスコ|桑港'), value: 'San Francisco' },
  { re: en('london|uk|england|britain'), value: 'London' },
  { re: ja('ロンドン|英国|イギリス'), value: 'London' },
  { re: en('tokyo|japan'), value: 'Tokyo' },
  { re: ja('東京|日本'), value: 'Tokyo' }
]

const CATEGORY_RULES = [
  { re: en('power supplies|power supply|power|psus?'), value: 'power supplies' },
  { re: ja('電源'), value: 'power supplies' },
  // "electronics" has no category of its own; circuit boards is the closest match
  { re: en('circuit boards?|circuits?|pcbs?|boards?|electronics?'), value: 'circuit boards' },
  { re: ja('回路基板|基板|電子部品|電子機器|電子'), value: 'circuit boards' },
  { re: en('sensors?'), value: 'sensors' },
  { re: ja('センサー?'), value: 'sensors' },
  { re: en('actuators?|motors?'), value: 'actuators' },
  { re: ja('アクチュエー?タ|モーター'), value: 'actuators' },
  { re: en('controllers?|plcs?'), value: 'controllers' },
  { re: ja('コントローラー?|制御装置'), value: 'controllers' }
]

const STATUS_RULES = [
  { re: en('back ?order(?:ed|s)?|delayed|late|on hold'), value: 'backordered' },
  { re: ja('バックオーダー|入荷待ち|遅延'), value: 'backordered' },
  { re: en('delivered|received|completed?'), value: 'delivered' },
  { re: ja('配達済み?|納品済み?|配達|納品|完了'), value: 'delivered' },
  { re: en('shipped|shipping|in transit'), value: 'shipped' },
  { re: ja('出荷済み?|出荷|配送中|輸送中'), value: 'shipped' },
  { re: en('processing|pending|in progress|open'), value: 'processing' },
  { re: ja('処理中|保留|未処理'), value: 'processing' }
]

const EN_MONTHS = [
  'jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'june?',
  'july?', 'aug(?:ust)?', 'sep(?:t(?:ember)?)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'
]
const JA_QUARTER_DIGITS = { '1': 1, '2': 2, '3': 3, '4': 4, '一': 1, '二': 2, '三': 3, '四': 4 }
const EN_ORDINALS = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4 }

const prevMonth = DATA_MONTH === 1 ? 12 : DATA_MONTH - 1
const thisQuarter = quarterOf(DATA_MONTH)
const prevQuarter = thisQuarter === 1 ? 4 : thisQuarter - 1

// Period rules return the value from the regex match (some need the captured number).
const PERIOD_RULES = [
  { re: en('all time|this year|ytd|year to date|full year|all months'), value: () => 'all' },
  { re: ja('今年|年初来|通年|全期間'), value: () => 'all' },
  { re: en('(?:last|previous|prior) quarter'), value: () => quarterValue(prevQuarter) },
  { re: ja('前四半期|先四半期|前期'), value: () => quarterValue(prevQuarter) },
  { re: en('this quarter|current quarter|qtd'), value: () => quarterValue(thisQuarter) },
  { re: ja('今四半期|当四半期|今期'), value: () => quarterValue(thisQuarter) },
  { re: en('(?:last|previous|prior) month'), value: () => monthValue(prevMonth) },
  { re: ja('先月|前月'), value: () => monthValue(prevMonth) },
  { re: en('this month|current month|mtd'), value: () => monthValue(DATA_MONTH) },
  { re: ja('今月|当月'), value: () => monthValue(DATA_MONTH) },
  { re: en('q([1-4])'), value: (m) => quarterValue(Number(m[1])) },
  { re: en('(first|1st|second|2nd|third|3rd|fourth|4th) quarter'), value: (m) => quarterValue(EN_ORDINALS[m[1].toLowerCase()]) },
  { re: ja('第?([1-4一二三四])四半期'), value: (m) => quarterValue(JA_QUARTER_DIGITS[m[1]]) },
  { re: ja('(1[0-2]|[1-9])月'), value: (m) => monthValue(Number(m[1])) },
  { re: en(`(${EN_MONTHS.join('|')})`), value: (m) => {
    const i = EN_MONTHS.findIndex((src) => new RegExp(`^(?:${src})$`, 'i').test(m[1]))
    return monthValue(i + 1)
  } }
]

const FIELDS = [
  { key: 'location', rules: LOCATION_RULES },
  { key: 'category', rules: CATEGORY_RULES },
  { key: 'status', rules: STATUS_RULES },
  { key: 'period', rules: PERIOD_RULES }
]

// Filler words that should not be reported as "not understood".
const STOPWORDS = new Set([
  'show', 'me', 'all', 'the', 'in', 'at', 'for', 'from', 'of', 'and', 'with', 'only', 'just',
  'orders', 'order', 'items', 'inventory', 'stock', 'warehouse', 'warehouses', 'status',
  'during', 'a', 'an', 'to', 'by', 'that', 'are', 'is', 'what', 'which', 'were', 'was', 'list',
  'の', 'で', 'に', 'を', 'は', 'と', 'が', 'から', '注文', '在庫', '倉庫', '表示', 'すべて', '全て', 'だけ'
])

export function parseFilterQuery(input) {
  // NFKC folds full-width letters/digits (Ｑ３, １２月) into their ASCII forms
  let rest = (input || '').normalize('NFKC')
  const filters = {}

  for (const { key, rules } of FIELDS) {
    for (const rule of rules) {
      const m = rest.match(rule.re)
      if (!m) continue
      filters[key] = typeof rule.value === 'function' ? rule.value(m) : rule.value
      // Blank out the matched text so it can't match another field or show as leftover
      rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length)
      break
    }
  }

  const unrecognized = rest
    .split(/[\s、。,.!?・]+/)
    .map((w) => w.trim())
    .filter((w) => w && !STOPWORDS.has(w.toLowerCase()))

  return { filters, unrecognized }
}
