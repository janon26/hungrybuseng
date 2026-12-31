import type { Restaurant } from '../types'

// Searching the name with the map centred on the place opens that branch,
// where a text search can land on another one
export function mapsUrl({ name, lat, lon, address }: Restaurant): string {
  // A listed place's position can be only its street, so search for the address instead
  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`
  }
  return `https://www.google.com/maps/search/${encodeURIComponent(name)}/@${lat},${lon},19z`
}
