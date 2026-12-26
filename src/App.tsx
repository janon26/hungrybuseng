import React, { useState, useEffect } from 'react'
import { Step1Setup } from './components/Step1Setup'
import { Step2Vote } from './components/Step2Vote'
import { Step3Receipt } from './components/Step3Receipt'
import { LoadingSkeleton } from './components/LoadingSkeleton'
import { MultiplayerModal } from './components/MultiplayerModal'
import type { CravingConfig, Restaurant } from './types'
import { findRestaurants, pickFive } from './services/restaurants'
import { loadConfig, loadRound, saveConfig, saveRound } from './services/storage'
import { leadingSpots, tallyVotes } from './utils/votes'
import {
  subscribeToRoom,
  updateRoom,
  type RoomState,
} from './services/firebase'
import { Utensils, AlertTriangle, X, Users, Radio, ArrowLeft } from 'lucide-react'

// Multiplayer is paused while single-phone use is the priority.
const MULTIPLAYER_ENABLED: boolean = false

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

  // Multiplayer & Room State
  const [isMultiplayerOpen, setIsMultiplayerOpen] = useState(false)
  const [activeRoom, setActiveRoom] = useState<RoomState | null>(null)
  const [currentUser, setCurrentUser] = useState<string>('')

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

  // Auto-detect ?room=HB-XXXX on page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const roomParam = params.get('room')
    if (MULTIPLAYER_ENABLED && roomParam) {
      setIsMultiplayerOpen(true)
    }
  }, [])

  // Subscribe to real-time room updates via Firebase RTDB
  useEffect(() => {
    if (!activeRoom?.roomCode) return

    const unsubscribe = subscribeToRoom(activeRoom.roomCode, (syncedState) => {
      setActiveRoom(syncedState)
      setStep(syncedState.step)
      setRestaurants(syncedState.restaurants || [])
      setWinner(syncedState.winner || null)
      if (syncedState.config) {
        setConfig(syncedState.config)
      }
    })

    return () => {
      unsubscribe()
    }
  }, [activeRoom?.roomCode])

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
      const { picks, seen } = pickFive(result.pool, [])
      setPool(result.pool)
      setSeenIds(seen)
      setRestaurants(picks)
      setVotes([])
      setNotice(result.notice ?? null)
      setStep(2)

      // Sync to room if active
      if (activeRoom) {
        await updateRoom(activeRoom.roomCode, {
          restaurants: picks,
          step: 2,
          currentFriendIndex: 0,
        })
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Couldn’t load places. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleShowOthers = () => {
    const { picks, seen } = pickFive(pool, seenIds)
    setSeenIds(seen)
    setRestaurants(picks)
    setVotes([])
    window.scrollTo(0, 0)
  }

  const finishRound = async (finalWinner: Restaurant) => {
    setWinner(finalWinner)
    setStep(3)

    if (activeRoom) {
      await updateRoom(activeRoom.roomCode, { winner: finalWinner, restaurants, step: 3 })
    }
  }

  const handleVote = (ticks: string[]) => {
    const nextVotes = [...votes, ticks]
    setVotes(nextVotes)
    if (nextVotes.length < config.friends.length) return

    // A clear winner goes straight to the receipt; a tie stays for the tie-breaker
    const leaders = leadingSpots(tallyVotes(restaurants, config.friends, nextVotes))
    if (leaders.length === 1) void finishRound(leaders[0])
  }

  const handleStartOver = async () => {
    setStep(1)
    setWinner(null)
    setRestaurants([])
    setVotes([])

    if (activeRoom) {
      await updateRoom(activeRoom.roomCode, {
        step: 1,
        winner: null,
        restaurants: [],
        currentFriendIndex: 0,
      })
    }
  }

  const handleBack = () => {
    if (votes.length > 0 && !window.confirm('Go back to setup? The votes so far will be cleared.')) return
    setNotice(null)
    void handleStartOver()
  }

  const handleRoomJoined = (room: RoomState, myName: string) => {
    setActiveRoom(room)
    setCurrentUser(myName)
    setStep(room.step)
    if (room.restaurants?.length) {
      setRestaurants(room.restaurants)
    }
    if (room.winner) {
      setWinner(room.winner)
    }
    if (room.config) {
      setConfig(room.config)
    }
  }

  const handleLeaveRoom = () => {
    setActiveRoom(null)
    // Clean up query param from URL without reload
    const url = new URL(window.location.href)
    url.searchParams.delete('room')
    window.history.replaceState({}, '', url.toString())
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

        {/* Room Sync Pill Bar */}
        {MULTIPLAYER_ENABLED && (
          <div className="mb-4 flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {activeRoom ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="font-bold text-white truncate">
                    Room: <span className="font-mono text-orange-400">{activeRoom.roomCode}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    ({activeRoom.participants.length} connected)
                  </span>
                </>
              ) : (
                <>
                  <Radio className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-slate-400 truncate">
                    Solo / Pass-the-Phone Mode
                  </span>
                </>
              )}
            </div>

            <button
              onClick={() => setIsMultiplayerOpen(true)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all shrink-0 ${
                activeRoom
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40 hover:bg-orange-500/30'
                  : 'bg-slate-800 text-slate-300 border border-slate-700 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Users className="w-3 h-3 text-orange-400" />
              <span>{activeRoom ? 'Invite Friends' : 'Multiplayer Room'}</span>
            </button>
          </div>
        )}

        {/* Stepper Progress Indicator */}
        <div className="flex items-center justify-between mb-5 px-2">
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
                if (activeRoom) {
                  updateRoom(activeRoom.roomCode, { config: newCfg })
                }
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
                className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200"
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
                onShowOthers={pool.length > 5 ? handleShowOthers : undefined}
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
            <span>— Powered by smart recommendations</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            Built for indecisive barkadas everywhere. No more "Kahit saan".
          </p>
        </footer>
      </main>

      {/* Multiplayer Room Modal */}
      {MULTIPLAYER_ENABLED && (
        <MultiplayerModal
          isOpen={isMultiplayerOpen}
          onClose={() => setIsMultiplayerOpen(false)}
          currentConfig={config}
          activeRoom={activeRoom}
          onRoomJoined={handleRoomJoined}
          onLeaveRoom={handleLeaveRoom}
          currentUser={currentUser}
        />
      )}
    </div>
  )
}

export default App
