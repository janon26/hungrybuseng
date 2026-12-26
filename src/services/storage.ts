import type { CravingConfig, Restaurant } from '../types'

const CONFIG_KEY = 'hungrybuseng:config'
const ROUND_KEY = 'hungrybuseng:round'
// An older round is from a different meal, so start fresh
const ROUND_LIFETIME_MS = 6 * 60 * 60 * 1000

// Storage can be missing or full (private browsing), so failures are ignored.
export function readJson(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore
  }
}

/** Restores saved setup, keeping the default for anything missing or of the wrong shape. */
export function loadConfig(defaults: CravingConfig): CravingConfig {
  const saved = readJson(CONFIG_KEY) as Record<string, unknown> | null
  if (!saved || typeof saved !== 'object') return defaults

  const restored: Record<string, unknown> = { ...defaults }
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = saved[key]
    if (typeof value === typeof fallback && Array.isArray(value) === Array.isArray(fallback)) {
      restored[key] = value
    }
  }

  const coordinates = saved.coordinates as CravingConfig['coordinates']
  if (Number.isFinite(coordinates?.lat) && Number.isFinite(coordinates?.lng)) {
    restored.coordinates = coordinates
  }

  return restored as unknown as CravingConfig
}

export function saveConfig(config: CravingConfig): void {
  writeJson(CONFIG_KEY, config)
}

export interface Round {
  step: 2 | 3
  restaurants: Restaurant[]
  pool: Restaurant[]
  seenIds: string[]
  votes: string[][]
  winner: Restaurant | null
}

export function loadRound(): Round | null {
  const saved = readJson(ROUND_KEY) as (Round & { savedAt: number }) | null
  if (!saved || Date.now() - saved.savedAt > ROUND_LIFETIME_MS) return null

  const isValid =
    Array.isArray(saved.restaurants) &&
    saved.restaurants.length >= 2 &&
    Array.isArray(saved.pool) &&
    Array.isArray(saved.seenIds) &&
    Array.isArray(saved.votes) &&
    (saved.step === 2 || (saved.step === 3 && Boolean(saved.winner)))
  return isValid ? saved : null
}

/** Pass null once there is no round in progress. */
export function saveRound(round: Round | null): void {
  writeJson(ROUND_KEY, round && { ...round, savedAt: Date.now() })
}
