import { SAMPALOC } from './sampaloc'

export interface ListedPlace {
  name: string
  hours: string
  cuisine: string
  address: string
  lat: number
  lon: number
  approx?: boolean
}

/** Popular areas with their own list, keyed by the area's label. Other places use the map. */
export const AREA_LISTS: Record<string, ListedPlace[] | undefined> = {
  'Sampaloc, Manila': SAMPALOC,
}
