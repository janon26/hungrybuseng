export interface Restaurant {
  id: string
  name: string
  chain: string
  cuisine: string
  distanceKm: number
  distanceNote: string
  mapsSearchQuery: string
  isVetoed?: boolean
  vetoedBy?: string
  vetoedAt?: string
}

export interface CravingConfig {
  location: string
  coordinates?: { lat: number; lng: number; areaName?: string }
  radiusKm: number
  noFastFood: boolean
  cuisines: string[]
  friends: string[]
}