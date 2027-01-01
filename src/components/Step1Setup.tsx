import React, { useEffect, useRef, useState } from 'react'
import { MapPin, Navigation, Users, Plus, X, UtensilsCrossed, Sparkles, Loader2, Search } from 'lucide-react'
import type { CravingConfig } from '../types'
import { soundFX } from '../utils/audio'
import { AREA_LISTS } from '../data/areaLists'
import { CUISINE_CHOICES, RADIUS_OPTIONS_KM, distanceInKm } from '../services/restaurants'
import { describeCoordinates, searchLocations, type LocationResult } from '../services/location'

interface Step1SetupProps {
  config: CravingConfig
  onChangeConfig: (newConfig: CravingConfig) => void
  onSubmit: () => void
  isLoading: boolean
  error: string | null
}

const QUICK_HUBS = [
  { label: 'Katipunan, Quezon City', lat: 14.6394, lng: 121.0742 },
  { label: 'BGC, Taguig', lat: 14.5512, lng: 121.0493 },
  { label: 'Poblacion, Makati', lat: 14.5662, lng: 121.0314 },
  { label: 'Tomas Morato, QC', lat: 14.6352, lng: 121.0355 },
  { label: 'Maginhawa, QC', lat: 14.6396, lng: 121.0613 },
  { label: 'Greenhills, San Juan', lat: 14.6018, lng: 121.0468 },
  { label: 'Sampaloc, Manila', lat: 14.61, lng: 120.989 },
  { label: 'Taft Avenue, Manila', lat: 14.5649, lng: 120.9931 },
  { label: 'Binondo, Manila', lat: 14.5999, lng: 120.9745 },
  { label: 'Cubao, QC', lat: 14.6205, lng: 121.053 },
  { label: 'Kapitolyo, Pasig', lat: 14.572, lng: 121.06 },
  { label: 'Ortigas Center, Pasig', lat: 14.586, lng: 121.0605 },
  { label: 'Alabang, Muntinlupa', lat: 14.4236, lng: 121.03 },
]

const AVATAR_COLORS = [
  'bg-orange-500 text-white',
  'bg-emerald-500 text-white',
  'bg-indigo-500 text-white',
  'bg-pink-500 text-white',
  'bg-amber-500 text-slate-900',
  'bg-cyan-500 text-white',
]

export const Step1Setup: React.FC<Step1SetupProps> = ({
  config,
  onChangeConfig,
  onSubmit,
  isLoading,
  error,
}) => {
  const errorRef = useRef<HTMLDivElement>(null)
  const areaList = AREA_LISTS[config.location]

  // The form is long, so bring a failed search into view
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center' })
  }, [error])

  const [newFriendName, setNewFriendName] = useState('')
  const [isLocating, setIsLocating] = useState(false)
  const [locationNotice, setLocationNotice] = useState<string | null>(null)
  const [results, setResults] = useState<LocationResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  // Each new search or edit makes older responses stale
  const searchId = useRef(0)

  const closeResults = () => {
    searchId.current++
    setResults([])
    setIsSearching(false)
  }

  const chooseLocation = (place: LocationResult) => {
    closeResults()
    setLocationNotice(null)
    onChangeConfig({
      ...config,
      location: place.label,
      coordinates: { lat: place.lat, lng: place.lng, areaName: place.label },
    })
  }

  const handleSearch = async () => {
    const query = config.location.trim()
    if (query.length < 2) {
      setLocationNotice('Type a place to search for.')
      return
    }

    closeResults()
    const id = searchId.current
    setIsSearching(true)
    setLocationNotice(null)
    try {
      const found = await searchLocations(query)
      if (id !== searchId.current) return
      setResults(found)
      setLocationNotice(
        found.length ? 'Tap the right place below.' : 'No match found. Check the spelling or tap a popular area.'
      )
    } catch {
      if (id !== searchId.current) return
      setLocationNotice('Location search is unavailable right now. Try again, or tap a popular area.')
    } finally {
      if (id === searchId.current) setIsSearching(false)
    }
  }

  const handleLocationChange = (val: string) => {
    closeResults()
    setLocationNotice(null)
    onChangeConfig({
      ...config,
      location: val,
      coordinates: undefined,
    })
  }

  const handleFind = () => {
    soundFX.playPop()
    // Never guess: a typed place must be picked from the search results first
    if (!config.coordinates) {
      void handleSearch()
      document.getElementById('location-input')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    onSubmit()
  }

  const handleApproximateLocation = async () => {
    setIsLocating(true)
    setLocationNotice('Finding your approximate area from your network...')

    try {
      const res = await fetch('https://ipapi.co/json/')
      if (!res.ok) throw new Error('Approximate location lookup failed')
      const data = await res.json()
      if (!data.city) throw new Error('No approximate location available')

      const formatted = [data.city, data.region].filter(Boolean).join(', ')
      const latitude = Number(data.latitude)
      const longitude = Number(data.longitude)
      const coordinates = Number.isFinite(latitude) && Number.isFinite(longitude)
        ? { lat: latitude, lng: longitude, areaName: formatted }
        : undefined

      onChangeConfig({ ...config, location: formatted, coordinates })
      setLocationNotice(`📍 Approximate area detected: ${formatted}`)
    } catch {
      setLocationNotice('Could not determine your area. Please type your location manually.')
    } finally {
      setIsLocating(false)
    }
  }

  const applyCoordinates = async (latitude: number, longitude: number) => {
    // Inside a popular area, use its list, with distances from where you are
    const kmTo = (hub: (typeof QUICK_HUBS)[number]) => distanceInKm(latitude, longitude, hub.lat, hub.lng)
    const nearest = QUICK_HUBS.reduce((best, hub) => (kmTo(hub) < kmTo(best) ? hub : best))
    const label =
      (kmTo(nearest) <= 1 && nearest.label) ||
      (await describeCoordinates(latitude, longitude).catch(() => null)) ||
      `Near (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
    chooseLocation({ label, lat: latitude, lng: longitude })
    setLocationNotice(`📍 Detected: ${label}`)
  }

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      void handleApproximateLocation()
      return
    }

    if (!window.isSecureContext) {
      void handleApproximateLocation()
      return
    }

    soundFX.playPop()
    closeResults()
    setIsLocating(true)
    setLocationNotice(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await applyCoordinates(pos.coords.latitude, pos.coords.longitude)
        setIsLocating(false)
      },
      (err) => {
        setIsLocating(false)
        const message =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Allow it in your browser settings, then try again.'
            : err.code === err.TIMEOUT
            ? 'Location took too long to respond. Check GPS and try again.'
            : 'Could not retrieve location. Check GPS and try again, or type it manually.'
        setLocationNotice(message)
        console.warn('Geolocation error:', err)
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 15000 }
    )
  }

  const handleToggleCuisine = (id: string) => {
    soundFX.playPop()
    const next = config.cuisines.includes(id)
      ? config.cuisines.filter((cuisine) => cuisine !== id)
      : [...config.cuisines, id]
    onChangeConfig({ ...config, cuisines: next })
  }

  const pendingName = newFriendName.trim()
  const isTaken = config.friends.some((name) => name.toLowerCase() === pendingName.toLowerCase())

  const handleAddFriend = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!pendingName || isTaken) return
    soundFX.playPop()
    onChangeConfig({
      ...config,
      friends: [...config.friends, pendingName],
    })
    setNewFriendName('')
  }

  const handleRemoveFriend = (nameToRemove: string) => {
    soundFX.playPop()
    onChangeConfig({
      ...config,
      friends: config.friends.filter((f) => f !== nameToRemove),
    })
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Hero Title */}
      <div className="text-center pt-2 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" /> Barkada Food Vote
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          HungryBuseng
        </h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          Wala nang magsasabi ng <span className="text-orange-400 font-semibold italic">"Kahit saan"</span>. Set
          the area, get 10 random spots, then pass the phone and vote!
        </p>
      </div>

      {/* Card Form */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
        {/* Section 1: Location */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-orange-400" />
              <span>Target Location or Mall</span>
            </label>
            <span className="hidden sm:inline text-[11px] text-slate-400">Neighborhood, City, or Mall</span>
          </div>

          <div className="flex gap-2">
            <input
              id="location-input"
              type="text"
              enterKeyHint="search"
              value={config.location}
              onChange={(e) => handleLocationChange(e.target.value)}
              // Safari places the cursor after focusing, so select a moment later
              onFocus={({ currentTarget }) => setTimeout(() => currentTarget.select())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSearch()
                if (e.key === 'Escape') closeResults()
              }}
              placeholder="e.g. Maginhawa or SM Megamall"
              className="min-w-0 flex-1 bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-3 text-base text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors shadow-inner"
            />

            <button
              type="button"
              onClick={() => void handleSearch()}
              disabled={isSearching}
              aria-label="Search location"
              className="flex items-center px-3.5 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white shrink-0 active:scale-95"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleNearMe}
              disabled={isLocating}
              aria-label="Use my location"
              className="flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-slate-700/80 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 hover:text-white transition-all shrink-0 active:scale-95"
              title="Use current GPS location"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
              ) : (
                <Navigation className="w-4 h-4 text-orange-400" />
              )}
              <span className="hidden sm:inline">Near Me</span>
            </button>
          </div>

          {locationNotice && (
            <p role="status" className="text-[11px] text-emerald-400 font-medium pl-1 animate-fadeIn">
              {locationNotice}
            </p>
          )}

          {results.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
              {results.map((result) => (
                <button
                  key={result.label}
                  type="button"
                  onClick={() => chooseLocation(result)}
                  className="block w-full px-4 py-3 text-left text-xs text-slate-200 hover:bg-slate-800 transition-colors border-b border-slate-800"
                >
                  {result.label}
                </button>
              ))}
              <button
                type="button"
                onClick={closeResults}
                className="block w-full px-4 py-2 text-center text-[11px] text-slate-400 hover:text-slate-200"
              >
                Close
              </button>
            </div>
          )}

          {/* Quick Hub Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1 pt-1 text-[11px]">
            <span className="text-slate-400 shrink-0 font-medium mr-1">Popular:</span>
            {QUICK_HUBS.map((hub) => (
              <button
                key={hub.label}
                type="button"
                onClick={() => {
                  soundFX.playPop()
                  chooseLocation(hub)
                }}
                className={`px-2.5 py-1 rounded-lg shrink-0 transition-all border ${
                  config.location === hub.label
                    ? 'bg-orange-500/20 border-orange-500/50 text-orange-300 font-semibold'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {hub.label.split(',')[0]}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500">
            Location and restaurant data © OpenStreetMap contributors
          </p>
        </div>

        {/* Distance, which an area with its own list doesn't need */}
        {areaList ? (
          <p className="px-3 py-2.5 rounded-xl border border-slate-700/70 bg-slate-900/60 text-xs text-slate-300">
            {config.location.split(',')[0]} uses our own list of {areaList.length} places, with opening hours.
          </p>
        ) : (
          <div className="space-y-2.5">
            <span id="distance-label" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              How far?
            </span>
            <div role="group" aria-labelledby="distance-label" className="grid grid-cols-3 gap-2">
              {RADIUS_OPTIONS_KM.map((km) => (
                <button
                  key={km}
                  type="button"
                  aria-pressed={config.radiusKm === km}
                  onClick={() => {
                    soundFX.playPop()
                    onChangeConfig({ ...config, radiusKm: km })
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                    config.radiusKm === km
                      ? 'bg-orange-500/20 border-orange-500/60 text-orange-200'
                      : 'bg-slate-900/60 border-slate-700/70 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
          </div>

        )}

        {/* Filters */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-700/70 bg-slate-900/60 text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={config.noFastFood}
              onChange={(e) => onChangeConfig({ ...config, noFastFood: e.target.checked })}
              className="w-4 h-4 accent-orange-500"
            />
            No fast food
          </label>

          <div className="flex items-center justify-between">
            <span id="cuisine-label" className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Cuisine
            </span>
            <span className="text-[11px] text-slate-400">
              {config.cuisines.length ? `${config.cuisines.length} selected` : 'Any'}
            </span>
          </div>
          <div role="group" aria-labelledby="cuisine-label" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CUISINE_CHOICES.map((choice) => {
              const active = config.cuisines.includes(choice.id)
              return (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleToggleCuisine(choice.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border transition-all text-left ${
                    active
                      ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20 border-orange-500/60 text-orange-200 font-semibold shadow-sm'
                      : 'bg-slate-900/60 border-slate-700/70 text-slate-300 hover:border-slate-600 hover:bg-slate-900'
                  }`}
                >
                  <span className="text-base">{choice.icon}</span>
                  <span>{choice.label}</span>
                </button>
              )
            })}
          </div>
          {config.cuisines.length > 0 && (
            <p className="text-[11px] text-slate-500">Only places that list these on the map will show up.</p>
          )}
        </div>

        {/* Section 5: Barkada Members */}
        <div className="space-y-2.5 pt-2 border-t border-slate-700/60">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-orange-400" />
              <span>Barkada Squad (Voters)</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {config.friends.length} members ready to vote
            </span>
          </div>

          {/* Friend pills */}
          <div className="flex flex-wrap items-center gap-2">
            {config.friends.map((name, idx) => {
              const colorClass = AVATAR_COLORS[idx % AVATAR_COLORS.length]
              return (
                <div
                  key={`${name}-${idx}`}
                  className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs shadow-sm animate-fadeIn"
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${colorClass}`}
                  >
                    {name.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-semibold text-slate-200">{name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFriend(name)}
                    className="text-slate-400 hover:text-red-400 transition-colors ml-0.5"
                    title={`Remove ${name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })}
          </div>

          {/* Add friend input */}
          <form onSubmit={handleAddFriend} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="Enter a barkada member name..."
              className="min-w-0 flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-base text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-slate-700/80 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 hover:text-white transition-all shrink-0 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>
          {isTaken && <p className="text-[11px] text-amber-400">{pendingName} is already on the list.</p>}
          {pendingName && !isTaken && (
            <p className="text-[11px] text-slate-400">Tap Add to include {pendingName}.</p>
          )}
          {config.friends.length < 2 && (
            <p className="text-[11px] text-amber-400">
              Add at least 2 names to start voting.
            </p>
          )}
        </div>

        {error && (
          <div
            ref={errorRef}
            role="alert"
            className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={handleFind}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold"
            >
              Try again
            </button>
          </div>
        )}

        {/* Primary CTA */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleFind}
            disabled={isLoading || !config.location.trim() || config.friends.length < 2}
            className="w-full relative group overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-red-500 p-0.5 font-bold shadow-lg shadow-orange-500/25 transition-all duration-300 hover:shadow-orange-500/40 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="relative flex items-center justify-center gap-2.5 rounded-[14px] bg-slate-900/40 px-6 py-4 text-white font-extrabold text-base transition-all group-hover:bg-transparent">
              <UtensilsCrossed className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              <span>Find 10 Spots 🍽️</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
