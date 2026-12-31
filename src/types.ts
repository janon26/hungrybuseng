export interface Restaurant {
  id: string
  name: string
  chain: string
  cuisine: string
  distanceKm: number
  distanceNote: string
  lat: number
  lon: number
  /** Only places from an area list have these. */
  hours?: string
  address?: string
}

export interface CravingConfig {
  location: string
  coordinates?: { lat: number; lng: number; areaName?: string }
  radiusKm: number
  noFastFood: boolean
  cuisines: string[]
  friends: string[]
}