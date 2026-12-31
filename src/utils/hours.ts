// Reads opening hours such as "Mon–Sat 11AM–10PM, Sun Closed" or "Mon-Thu 10:00-22:00; Fri-Sun 18:00-02:00"

/** Minutes from the start of the day. An end past 1440 runs into the next day. */
type Slot = [number, number]

const DAY = 1440
const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const SHOWN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

function parseDays(text: string): number[] | null {
  if (text === 'daily') return EVERY_DAY
  const days: number[] = []
  for (const range of text.split('&')) {
    const [from, to = from] = range.split('-').map((word) => DAY_NAMES.indexOf(word.trim().slice(0, 3)))
    if (from < 0 || to < 0) return null
    for (let day = from; ; day = (day + 1) % 7) {
      days.push(day)
      if (day === to) break
    }
  }
  return days
}

function parseTime(text: string, fallbackSuffix?: string): number | null {
  const match = text.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/)
  if (!match) return null
  let hour = Number(match[1])
  const suffix = match[3] ?? fallbackSuffix
  if (suffix) hour = (hour % 12) + (suffix === 'pm' ? 12 : 0)
  const total = hour * 60 + Number(match[2] ?? 0)
  return total <= DAY ? total : null
}

/** One list of opening slots for each day, Sunday first. Null if the text can't be read. */
export function parseHours(text: string): Slot[][] | null {
  const clean = text
    .toLowerCase()
    .replace(/[–—]/g, '-')
    // "(Mon Closed)" says the same as ", Mon Closed"
    .replace(/\s*\(([a-z&\s-]+closed)\)/g, ', $1')
    .trim()
  if (/^(open )?24 ?(hours|\/ ?7)$/.test(clean)) return EVERY_DAY.map(() => [[0, DAY]])

  const week: Slot[][] = EVERY_DAY.map(() => [])
  let days = EVERY_DAY
  for (const part of clean.split(/[;,]/)) {
    const match = part.trim().match(/^([a-z&\s-]*?)\s*(closed|(?:open )?24 hours|\d.*)$/)
    if (!match) return null
    const [, dayText, timeText] = match

    // A part without days adds more hours to the days before it, as in a lunch break
    if (dayText) {
      const named = parseDays(dayText)
      if (!named) return null
      days = named
      for (const day of days) week[day] = []
    }
    if (timeText === 'closed') continue

    let slot: Slot = [0, DAY]
    if (!timeText.endsWith('24 hours')) {
      const [from, to, extra] = timeText.split('-')
      if (!to || extra !== undefined) return null
      const end = parseTime(to)
      // "12-10:30PM" means both are PM
      const start = parseTime(from, to.match(/(am|pm)$/)?.[1])
      if (start === null || end === null) return null
      slot = [start, end <= start ? end + DAY : end]
    }
    for (const day of days) week[day].push(slot)
  }
  return week.some((slots) => slots.length > 0) ? week : null
}

function clock(minutes: number): string {
  const inDay = ((minutes % DAY) + DAY) % DAY
  const hour = Math.floor(inDay / 60)
  const minute = inDay % 60
  const shown = hour % 12 || 12
  return `${shown}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${hour < 12 ? 'AM' : 'PM'}`
}

export interface OpenStatus {
  open: boolean
  label: string
}

/** Whether a place is open at `now`, a timestamp. Null when its hours are unknown. */
export function openStatus(hours: string, now: number): OpenStatus | null {
  const week = parseHours(hours)
  if (!week) return null

  // The hours are Manila time (UTC+8, no daylight saving), whatever the phone is set to
  const manila = new Date(now + 8 * 60 * 60 * 1000)
  const today = manila.getUTCDay()
  const minute = manila.getUTCHours() * 60 + manila.getUTCMinutes()

  // Every slot from yesterday to a week ahead, counted from today's midnight
  const spans: Slot[] = []
  for (let offset = -1; offset <= 7; offset++) {
    const slots = [...week[(today + offset + 7) % 7]].sort((a, b) => a[0] - b[0])
    for (const [start, end] of slots) {
      const from = offset * DAY + start
      const to = offset * DAY + end
      const last = spans[spans.length - 1]
      if (last && from <= last[1]) last[1] = Math.max(last[1], to)
      else spans.push([from, to])
    }
  }

  const current = spans.find(([from, to]) => from <= minute && minute < to)
  if (current) {
    const left = current[1] - minute
    if (left > DAY) return { open: true, label: 'Open 24 hours' }
    return { open: true, label: left <= 60 ? `Closes in ${left} min` : `Open until ${clock(current[1])}` }
  }

  const next = spans.find(([from]) => from > minute)
  if (!next) return { open: false, label: 'Closed' }
  const daysAway = Math.floor(next[0] / DAY)
  const when = daysAway === 0 ? '' : daysAway === 1 ? 'tomorrow ' : `${SHOWN_DAYS[(today + daysAway) % 7]} `
  return { open: false, label: `Closed · opens ${when}${clock(next[0])}` }
}
