import type { CravingConfig } from '../types'

const CONFIG_KEY = 'hungrybuseng:config'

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
