import type { Restaurant } from '../types'

// Searching the name with the map centred on the place opens that branch,
// where a text search can land on another one
export function mapsUrl({ name, lat, lon }: Restaurant): string {
  return `https://www.google.com/maps/search/${encodeURIComponent(name)}/@${lat},${lon},19z`
}
