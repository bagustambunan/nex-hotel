import Papa from 'papaparse'

export type Creator = { name: string; email: string; tiktokHandle: string; city: string }
export type RowError = { line: number; reason: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// a cell starting with one of these runs as a formula in Excel
const FORMULA_START = /^[=+\-@]/
const COLUMNS = ['name', 'email', 'tiktok_handle', 'city']

// Returns good rows and a reason code per bad row. One bad row never stops the rest.
export function parseCreators(text: string) {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })

  const missing = COLUMNS.filter((c) => !parsed.meta.fields?.includes(c))
  if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`)

  const unreadable = new Set(parsed.errors.map((e) => e.row))
  const valid: (Creator & { line: number })[] = []
  const errors: RowError[] = []
  const firstLine = new Map<string, number>()

  parsed.data.forEach((row, i) => {
    // header is line 1. shortcut: off by one per newline inside a quoted field
    const line = i + 2
    const fail = (reason: string) => errors.push({ line, reason })
    const get = (key: string) => (row[key] ?? '').trim()

    const name = get('name')
    const email = get('email').toLowerCase()
    const tiktokHandle = get('tiktok_handle')
    const city = get('city')

    // reason codes are translated in the web app
    if (unreadable.has(i)) return fail('unreadable')
    if (!name) return fail('name')
    if (!EMAIL.test(email)) return fail('email')
    if (FORMULA_START.test(name) || FORMULA_START.test(city)) return fail('formula')
    if (!tiktokHandle.startsWith('@')) return fail('handle')
    if (firstLine.has(email)) return fail(`duplicate:${firstLine.get(email)}`)

    firstLine.set(email, line)
    valid.push({ line, name, email, tiktokHandle, city })
  })

  return { valid, errors }
}
