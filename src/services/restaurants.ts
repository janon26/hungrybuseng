import type { CravingConfig, Restaurant } from '../types'

interface GeocodingResult {
  lat: string
  lon: string
  display_name: string
}

interface OverpassElement {
  id: number
  type: 'node' | 'way' | 'relation'
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'

const PRICE_BY_BUDGET: Record<CravingConfig['budget'], string> = {
  sakto: '₱150–₱250',
  keri: '₱300–₱500',
  sahod: '₱600+',
}

function distanceInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

function getElementCoordinates(element: OverpassElement): { lat: number; lon: number } | null {
  const lat = element.lat ?? element.center?.lat
  const lon = element.lon ?? element.center?.lon
  return typeof lat === 'number' && typeof lon === 'number' ? { lat, lon } : null
}

async function geocodeLocation(location: string): Promise<{ lat: number; lon: number; label: string }> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: '1',
    q: location,
  })
  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { 'Accept-Language': 'en' },
  })
  if (!response.ok) throw new Error('Location lookup is temporarily unavailable.')

  const results = (await response.json()) as GeocodingResult[]
  const first = results[0]
  if (!first) throw new Error(`Could not find a map location for “${location}”.`)

  return {
    lat: Number(first.lat),
    lon: Number(first.lon),
    label: first.display_name,
  }
}

async function fetchNearbyRestaurants(lat: number, lon: number): Promise<OverpassElement[]> {
  const query = `
[out:json][timeout:25];
(
  nwr["amenity"="restaurant"](around:5000,${lat},${lon});
  nwr["amenity"="cafe"](around:5000,${lat},${lon});
  nwr["amenity"="fast_food"](around:5000,${lat},${lon});
);
out center tags;
`

  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  })
  if (!response.ok) throw new Error('Nearby restaurant data is temporarily unavailable.')

  const data = (await response.json()) as { elements?: OverpassElement[] }
  return data.elements || []
}

function toRestaurant(
  element: OverpassElement,
  config: CravingConfig,
  center: { lat: number; lon: number }
): (Restaurant & { score: number }) | null {
  const tags = element.tags || {}
  const name = tags.name?.trim()
  const coordinates = getElementCoordinates(element)
  if (!name || !coordinates) return null

  const distanceKm = distanceInKm(center.lat, center.lon, coordinates.lat, coordinates.lon)
  const amenity = tags.amenity || 'restaurant'
  const cuisine = tags.cuisine
    ? tags.cuisine.split(';').map(titleCase).join(' / ')
    : amenity === 'cafe'
    ? 'Cafe'
    : amenity === 'fast_food'
    ? 'Quick Bites'
    : 'Restaurant'
  const dish = tags['food:speciality'] || tags.dish || tags['contact:menu'] || 'House specialty'
  const locationLabel = config.location
  const preferenceText = `${config.filters.join(' ')} ${config.customCraving}`.toLowerCase()
  const tagText = `${name} ${cuisine} ${tags.description || ''}`.toLowerCase()
  const preferenceBoost = preferenceText
    .split(/\s+/)
    .filter((word) => word.length > 3 && tagText.includes(word)).length

  return {
    id: `osm-${element.type}-${element.id}`,
    name,
    cuisine,
    pricePerPerson: PRICE_BY_BUDGET[config.budget],
    distanceNote: formatDistance(distanceKm),
    mustOrderDish: dish,
    wittyPitch: `${name} is a real nearby ${cuisine.toLowerCase()} option for the barkada.` ,
    mapsSearchQuery: `${name} ${locationLabel}`,
    score: preferenceBoost * 3 - distanceKm,
  }
}

export async function fetchRestaurants(
  config: CravingConfig
): Promise<{ spots: Restaurant[]; errorNotice?: string }> {
  const center = config.coordinates
    ? { lat: config.coordinates.lat, lon: config.coordinates.lng }
    : await geocodeLocation(config.location)
  const elements = await fetchNearbyRestaurants(center.lat, center.lon)
  const spots = elements
    .map((element) => toRestaurant(element, config, center))
    .filter((spot): spot is Restaurant & { score: number } => Boolean(spot))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ score: _score, ...spot }) => spot)

  if (spots.length < 5) {
    throw new Error(`Only found ${spots.length} mapped food spots near this area. Try a nearby city or mall.`)
  }

  return { spots }
}
