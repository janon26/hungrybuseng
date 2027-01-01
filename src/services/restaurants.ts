import { AREA_LISTS, type ListedPlace } from '../data/areaLists'
import type { CravingConfig, Restaurant } from '../types'
import { readJson, writeJson } from './storage'

interface OverpassElement {
  id: number
  type: 'node' | 'way' | 'relation'
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export const RADIUS_OPTIONS_KM = [1, 2, 3]
const PICK_COUNT = 10
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'
const CACHE_KEY = 'hungrybuseng:places'
const CACHE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000
const CACHED_SEARCHES = 6

// "tags" match the map's cuisine tag, and "words" match the cuisine written in an area list
export const CUISINE_CHOICES = [
  { id: 'filipino', words: /filipino|silog|lugaw|bulalo|karinderya|fil-mex/i, label: 'Filipino', icon: '🍛', tags: ['filipino', 'philippine', 'regional', 'carinderia', 'pancit_malabon'] },
  { id: 'chicken', words: /chicken|wings/i, label: 'Chicken', icon: '🍗', tags: ['chicken'] },
  { id: 'burger', words: /burger/i, label: 'Burgers', icon: '🍔', tags: ['burger'] },
  { id: 'japanese', words: /japanese|sushi|ramen|izakaya|omakase|yakitori|yakiniku|takoyaki/i, label: 'Japanese', icon: '🍣', tags: ['japanese', 'sushi', 'ramen'] },
  { id: 'korean', words: /korean|samgyup/i, label: 'Korean', icon: '🥘', tags: ['korean'] },
  { id: 'chinese', words: /chinese|cantonese|dim sum|dumpling/i, label: 'Chinese', icon: '🥟', tags: ['chinese'] },
  { id: 'italian', words: /pizza|italian|pasta/i, label: 'Pizza & Pasta', icon: '🍕', tags: ['pizza', 'italian', 'pasta'] },
  { id: 'grill', words: /grill|bbq|barbecue|yakiniku|steak|kushiyaki|ribs/i, label: 'Grill', icon: '🍖', tags: ['barbecue', 'steak_house'] },
  {
    id: 'coffee',
    words: /cafe|café|coffee|dessert|sweets|bakery|pastr|patisserie|cake|gelato|ice cream|donut|milk tea|\btea\b|chocolate/i,
    label: 'Coffee & Sweets',
    icon: '☕',
    tags: ['coffee_shop', 'donut', 'bubble_tea', 'ice_cream', 'dessert', 'cake', 'tea', 'juice', 'crepe'],
  },
]

function matchesFilters(tags: Record<string, string>, config: CravingConfig): boolean {
  if (config.noFastFood && tags.amenity === 'fast_food') return false

  const chosen = CUISINE_CHOICES.filter((choice) => config.cuisines.includes(choice.id))
  if (chosen.length === 0) return true

  const listed = (tags.cuisine || '').toLowerCase().split(';').map((value) => value.trim())
  // Cafes rarely list a cuisine, so the map's "cafe" type counts as coffee
  return chosen.some(
    (choice) =>
      choice.tags.some((tag) => listed.includes(tag)) || (choice.id === 'coffee' && tags.amenity === 'cafe')
  )
}

export function distanceInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const radians = (value: number) => (value * Math.PI) / 180
  const dLat = radians(lat2 - lat1)
  const dLon = radians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m away`
  return `${distanceKm.toFixed(1)} km away`
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

// "Jollibee - Katipunan" and "Jollibee" are the same chain
function chainKey(name: string): string {
  const base = name.toLowerCase().split(/ [-–|@]|\(/)[0]
  return base.replace(/[^\p{L}\p{N}]/gu, '') || name.toLowerCase()
}

async function requestOverpass(query: string): Promise<OverpassElement[]> {
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(40000),
  })
  if (!response.ok) throw new Error(`Map server returned ${response.status}`)

  // A busy server can cut the body off (parse error) or report a runtime error in "remark"
  const data = (await response.json()) as { elements?: OverpassElement[]; remark?: string }
  if (data.remark?.includes('runtime error')) throw new Error(data.remark)
  return data.elements || []
}

interface CachedSearch {
  key: string
  savedAt: number
  elements: OverpassElement[]
}

function readCache(): CachedSearch[] {
  const saved = readJson(CACHE_KEY)
  return Array.isArray(saved) ? saved.filter((entry) => Array.isArray(entry?.elements)) : []
}

/** Only what the app reads, so that several searches fit in the phone's storage. */
function compact({ id, type, lat, lon, center, tags = {} }: OverpassElement): OverpassElement {
  const { name, amenity, cuisine, brand } = tags
  return {
    id,
    type,
    lat: lat ?? center?.lat,
    lon: lon ?? center?.lon,
    tags: JSON.parse(JSON.stringify({ name, amenity, cuisine, brand })),
  }
}

async function fetchNearby(lat: number, lon: number, radiusKm: number): Promise<OverpassElement[]> {
  // Three decimals is about 100 m, so GPS jitter still finds the saved search
  const key = `${lat.toFixed(3)},${lon.toFixed(3)},${radiusKm}`
  const cache = readCache()
  const saved = cache.find((entry) => entry.key === key)
  if (saved && Date.now() - saved.savedAt < CACHE_LIFETIME_MS) return saved.elements

  const query = `[out:json][timeout:25];
nwr["amenity"~"^(restaurant|cafe|fast_food)$"]["name"](around:${radiusKm * 1000},${lat},${lon});
out center tags;`

  try {
    const found = await requestOverpass(query).catch(() => requestOverpass(query))
    const elements = found.map(compact)
    if (elements.length > 0) {
      const others = cache.filter((entry) => entry.key !== key)
      writeJson(CACHE_KEY, [{ key, savedAt: Date.now(), elements }, ...others].slice(0, CACHED_SEARCHES))
    }
    return elements
  } catch {
    // Old results are better than none
    if (saved) return saved.elements
    throw new Error('Couldn’t load places because the map server is busy. Please try again.')
  }
}

function toRestaurant(
  element: OverpassElement,
  config: CravingConfig,
  center: { lat: number; lng: number }
): Restaurant | null {
  const tags = element.tags || {}
  const name = tags.name?.trim()
  const lat = element.lat ?? element.center?.lat
  const lon = element.lon ?? element.center?.lon
  if (!name || typeof lat !== 'number' || typeof lon !== 'number') return null
  if (!matchesFilters(tags, config)) return null

  const distanceKm = distanceInKm(center.lat, center.lng, lat, lon)
  const amenity = tags.amenity || 'restaurant'
  const cuisine = tags.cuisine
    ? tags.cuisine.split(';').map(titleCase).join(' / ')
    : amenity === 'cafe'
    ? 'Cafe'
    : amenity === 'fast_food'
    ? 'Quick Bites'
    : 'Restaurant'

  return {
    id: `osm-${element.type}-${element.id}`,
    name,
    chain: chainKey(tags.brand || name),
    cuisine,
    distanceKm,
    distanceNote: formatDistance(distanceKm),
    lat,
    lon,
  }
}

function matchesListed(place: ListedPlace, config: CravingConfig): boolean {
  if (config.noFastFood && /fast food/i.test(place.cuisine)) return false

  const chosen = CUISINE_CHOICES.filter((choice) => config.cuisines.includes(choice.id))
  return chosen.length === 0 || chosen.some((choice) => choice.words.test(place.cuisine))
}

/** An area list is used whole: every place on it counts as part of the area, however far. */
function findListed(
  list: ListedPlace[],
  config: CravingConfig,
  center: { lat: number; lng: number }
): { pool: Restaurant[]; notice?: string } {
  const area = config.location.split(',')[0]
  const pool = list
    .filter((place) => matchesListed(place, config))
    .map(({ name, hours, cuisine, address, lat, lon, approx }) => {
      const known = lat !== undefined && lon !== undefined
      const distanceKm = known ? distanceInKm(center.lat, center.lng, lat, lon) : 0
      const distance = formatDistance(distanceKm)
      return {
        id: `list-${name}`,
        name,
        chain: chainKey(name),
        cuisine,
        distanceKm,
        distanceNote: !known ? '' : approx ? `About ${distance}` : distance,
        // Unused for a place with an address, whose map link searches for it
        lat: lat ?? center.lat,
        lon: lon ?? center.lng,
        hours,
        address,
      }
    })

  if (pool.length < 2) throw new Error(`Not enough places on the ${area} list match. Try fewer filters.`)
  if (pool.length < PICK_COUNT) return { pool, notice: `Only ${pool.length} places on the ${area} list match.` }
  return { pool }
}

/** One entry per chain, using the branch closest to you. */
function nearestPerChain(restaurants: Restaurant[]): Restaurant[] {
  const byChain = new Map<string, Restaurant>()
  for (const spot of [...restaurants].sort((a, b) => a.distanceKm - b.distanceKm)) {
    if (!byChain.has(spot.chain)) byChain.set(spot.chain, spot)
  }
  return Array.from(byChain.values())
}

export async function findRestaurants(
  config: CravingConfig
): Promise<{ pool: Restaurant[]; notice?: string }> {
  const center = config.coordinates
  if (!center) throw new Error('Pick a location first.')

  const list = AREA_LISTS[config.location]
  if (list) return findListed(list, config, center)

  // Widen the search until there are enough places for a full round
  const radii = RADIUS_OPTIONS_KM.filter((km) => km >= config.radiusKm)
  let pool: Restaurant[] = []
  let radiusKm = config.radiusKm

  for (const km of radii) {
    let elements: OverpassElement[]
    try {
      elements = await fetchNearby(center.lat, center.lng, km)
    } catch (error) {
      // A failed wider search shouldn't throw away places already found
      if (pool.length >= 2) break
      throw error
    }
    radiusKm = km
    pool = nearestPerChain(
      elements
        .map((element) => toRestaurant(element, config, center))
        .filter((spot): spot is Restaurant => spot !== null)
    )
    if (pool.length >= PICK_COUNT) break
  }

  if (pool.length < 2) {
    throw new Error(`Not enough matching places within ${radiusKm} km. Try another area or fewer filters.`)
  }

  if (pool.length < PICK_COUNT) {
    return { pool, notice: `Only ${pool.length} places match within ${radiusKm} km.` }
  }

  return radiusKm > config.radiusKm
    ? { pool, notice: `Too few places within ${config.radiusKm} km, so this includes places up to ${radiusKm} km.` }
    : { pool }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Fills a round, leaving kept places where they are. Open slots take unseen places
 * first, then ones shown earlier, and only then the ones just removed.
 */
export function swapPlaces(
  pool: Restaurant[],
  seen: string[],
  current: Restaurant[],
  keptIds: string[]
): { picks: Restaurant[]; seen: string[] } {
  const onScreen = new Set(current.map((spot) => spot.id))
  const offScreen = pool.filter((spot) => !onScreen.has(spot.id))
  const fresh = shuffle(offScreen.filter((spot) => !seen.includes(spot.id)))
  const earlier = shuffle(offScreen.filter((spot) => seen.includes(spot.id)))
  const removed = shuffle(current.filter((spot) => !keptIds.includes(spot.id)))

  const keptCount = current.length - removed.length
  const open = Math.min(PICK_COUNT, pool.length) - keptCount
  const incoming = [...fresh, ...earlier, ...removed].slice(0, open)

  const queue = [...incoming]
  const picks = current
    .map((spot) => (keptIds.includes(spot.id) ? spot : queue.shift()))
    .filter((spot): spot is Restaurant => spot !== undefined)
  picks.push(...queue)

  // Once the unseen places run out, start the cycle again from what is on screen
  const shown = fresh.length >= open ? [...seen, ...incoming.map((spot) => spot.id)] : picks.map((spot) => spot.id)
  return { picks, seen: shown }
}
