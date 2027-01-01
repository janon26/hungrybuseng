import React, { useState, useEffect } from 'react'
import { Step1Setup } from './components/Step1Setup'
import { Step2Vote } from './components/Step2Vote'
import { Step3Receipt } from './components/Step3Receipt'
import { LoadingSkeleton } from './components/LoadingSkeleton'
import type { CravingConfig, Restaurant } from './types'
import { findRestaurants, swapPlaces } from './services/restaurants'
import { loadConfig, loadRound, saveConfig, saveRound } from './services/storage'
import { leadingSpots, tallyVotes } from './utils/votes'
import { soundFX } from './utils/audio'
import { Utensils, AlertTriangle, X, ArrowLeft, Volume2, VolumeX } from 'lucide-react'

const INITIAL_CONFIG: CravingConfig = {
  location: 'Katipunan, Quezon City',
  coordinates: { lat: 14.6394, lng: 121.0742 },
  radiusKm: 1,
  noFastFood: false,
  cuisines: [],
  friends: [],
}

export const App: React.FC = () => {
  // A reload mid-round picks up where it left off
  const [savedRound] = useState(loadRound)
  const [step, setStep] = useState<1 | 2 | 3>(savedRound?.step ?? 1)
  const [config, setConfig] = useState<CravingConfig>(() => loadConfig(INITIAL_CONFIG))
  const [isLoading, setIsLoading] = useState(false)
  const [restaurants, setRestaurants] = useState<Restaurant[]>(savedRound?.restaurants ?? [])
  const [pool, setPool] = useState<Restaurant[]>(savedRound?.pool ?? [])
  const [seenIds, setSeenIds] = useState<string[]>(savedRound?.seenIds ?? [])
  const [winner, setWinner] = useState<Restaurant | null>(savedRound?.winner ?? null)
  const [votes, setVotes] = useState<string[][]>(savedRound?.votes ?? [])
  const [notice, setNotice] = useState<string | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(soundFX.muted)

  // Each step starts at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  // Remember names and location on this phone
  useEffect(() => {
    saveConfig(config)
  }, [config])

  useEffect(() => {
    saveRound(step === 1 ? null : { step, restaurants, pool, seenIds, votes, winner })
  }, [step, restaurants, pool, seenIds, votes, winner])

  const toggleMute = () => {
    soundFX.setMuted(!isMuted)
    setIsMuted(!isMuted)
  }

  const handleFetchSpots = async () => {
    if (config.friends.length < 2) {
      setNotice('Add at least 2 barkada member names to start voting.')
      return
    }

    setIsLoading(true)
    setNotice(null)
    setSearchError(null)

    try {
      const result = await findRestaurants(config)
      const { picks, seen } = swapPlaces(result.pool, [], [], [])
      setPool(result.pool)
      setSeenIds(seen)
      setRestaurants(picks)
      setVotes([])
      setNotice(result.notice ?? null)
      setStep(2)
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Couldn’t load places. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSwap = (keptIds: string[]) => {
    const { picks, seen } = swapPlaces(pool, seenIds, restaurants, keptIds)
    setSeenIds(seen)
    setRestaurants(picks)
    setVotes([])
    window.scrollTo(0, 0)
  }

  const finishRound = (finalWinner: Restaurant) => {
    setWinner(finalWinner)
    setStep(3)
  }

  const handleVote = (ticks: string[]) => {
    const nextVotes = [...votes, ticks]
    setVotes(nextVotes)
    if (nextVotes.length < config.friends.length) return

    // A clear winner goes straight to the receipt; a tie stays for the tie-breaker
    const leaders = leadingSpots(tallyVotes(restaurants, config.friends, nextVotes))
    if (leaders.length === 1) finishRound(leaders[0])
  }

  const handleStartOver = () => {
    setStep(1)
    setWinner(null)
    setRestaurants([])
    setVotes([])
  }

  const handleBack = () => {
    if (votes.length > 0 && !window.confirm('Go back to setup? The votes so far will be cleared.')) return
    setNotice(null)
    handleStartOver()
  }

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col selection:bg-orange-500 selection:text-white">
      {/* Main Container */}
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-4 sm:py-6 flex flex-col">
        {/* Notice Banner (if any) */}
        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{notice}</span>
            </div>
            <button
              onClick={() => setNotice(null)}
              className="text-amber-400 hover:text-amber-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Stepper Progress Indicator */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 flex items-center justify-between px-2">
            {[
              { num: 1, label: 'Cravings' },
              { num: 2, label: 'Vote' },
              { num: 3, label: 'Verdict' },
            ].map((item, idx) => {
              const isActive = step === item.num
              const isDone = step > item.num
              return (
                <React.Fragment key={item.num}>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white ring-4 ring-orange-500/20'
                          : isDone
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-500 border border-slate-700'
                      }`}
                    >
                      {isDone ? '✓' : item.num}
                    </div>
                    <span
                      className={`text-xs font-semibold hidden sm:inline ${
                        isActive ? 'text-white' : isDone ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`flex-1 h-[2px] mx-2 transition-all ${
                        step > idx + 1 ? 'bg-emerald-500/70' : 'bg-slate-800'
                      }`}
                    />
                  )}
                </React.Fragment>
              )
            })}
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label="Mute sounds"
            aria-pressed={isMuted}
            title={isMuted ? 'Sounds off' : 'Sounds on'}
            className="p-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white shrink-0"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Dynamic View by Step */}
        <div className="flex-1">
          {isLoading ? (
            <LoadingSkeleton />
          ) : step === 1 ? (
            <Step1Setup
              config={config}
              onChangeConfig={(newCfg) => {
                setConfig(newCfg)
                setSearchError(null)
              }}
              onSubmit={handleFetchSpots}
              error={searchError}
              isLoading={isLoading}
            />
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={handleBack}
                className="py-2 -mt-2 mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to setup
              </button>
              <Step2Vote
                restaurants={restaurants}
                friends={config.friends}
                votes={votes}
                onVote={handleVote}
                onTieBroken={finishRound}
                onSwap={pool.length > restaurants.length ? handleSwap : undefined}
                onResetVotes={() => setVotes([])}
              />
            </>
          ) : step === 3 && winner ? (
            <Step3Receipt
              winner={winner}
              allRestaurants={restaurants}
              location={config.location}
              friends={config.friends}
              votes={votes}
              onStartOver={handleStartOver}
            />
          ) : null}
        </div>

        {/* Footer */}
        <footer className="mt-auto pt-8 pb-4 text-center text-xs text-slate-500 border-t border-slate-800/60">
          <div className="flex items-center justify-center gap-1.5 font-medium">
            <Utensils className="w-3.5 h-3.5 text-orange-400" />
            <span className="text-slate-400 font-semibold">HungryBuseng</span>
            <span>— Places from OpenStreetMap</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            Built for indecisive barkadas everywhere. No more "Kahit saan".
          </p>
        </footer>
      </main>
    </div>
  )
}

export default App
