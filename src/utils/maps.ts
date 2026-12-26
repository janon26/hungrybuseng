import type { Restaurant } from '../types'

export function mapsUrl(spot: Restaurant): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.mapsSearchQuery)}`
}
