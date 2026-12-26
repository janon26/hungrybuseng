export interface Restaurant {
  id: string
  name: string
  chain: string
  cuisine: string
  distanceKm: number
  distanceNote: string
  lat: number
  lon: number
}

export interface CravingConfig {
  location: string
  coordinates?: { lat: number; lng: number; areaName?: string }
  radiusKm: number
  noFastFood: boolean
  cuisines: string[]
  friends: string[]
}