// Place search on Photon (https://photon.komoot.io): OpenStreetMap data, typo tolerant, no API key.
const PHOTON_URL = 'https://photon.komoot.io'

export interface LocationResult {
  label: string
  lat: number
  lng: number
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: {
    name?: string
    street?: string
    district?: string
    city?: string
    state?: string
    country?: string
  }
}

function toLabel({ name, street, district, city, state, country }: PhotonFeature['properties']): string {
  const parts = [name || street, district, city || state, country === 'Philippines' ? undefined : country]
  return Array.from(new Set(parts.filter(Boolean))).join(', ')
}

async function requestPhoton(path: string, params: Record<string, string>): Promise<LocationResult[]> {
  const response = await fetch(`${PHOTON_URL}${path}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('Location search failed')

  const data = (await response.json()) as { features?: PhotonFeature[] }
  return (data.features || []).map((feature) => ({
    label: toLabel(feature.properties),
    lat: feature.geometry.coordinates[1],
    lng: feature.geometry.coordinates[0],
  }))
}

export async function searchLocations(query: string): Promise<LocationResult[]> {
  // lat/lon only favours results near Metro Manila; places elsewhere still show up
  const results = await requestPhoton('/api/', {
    q: query,
    limit: '15',
    lang: 'en',
    lat: '14.6',
    lon: '121.0',
  })

  // A long street comes back once per segment, so keep the first of each label
  const unique = new Map<string, LocationResult>()
  for (const result of results) {
    if (result.label && !unique.has(result.label)) unique.set(result.label, result)
  }
  return Array.from(unique.values()).slice(0, 6)
}

export async function describeCoordinates(lat: number, lng: number): Promise<string | null> {
  const [result] = await requestPhoton('/reverse', { lat: String(lat), lon: String(lng), lang: 'en' })
  return result?.label || null
}
