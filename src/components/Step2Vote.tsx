import React, { useEffect, useRef, useState } from 'react'
import { Check, Dices, ExternalLink, MapPin, Smartphone } from 'lucide-react'
import type { Restaurant } from '../types'
import { soundFX } from '../utils/audio'
import { leadingSpots, tallyVotes } from '../utils/votes'
import { mapsUrl } from '../utils/maps'
import { OpenBadge } from './OpenBadge'

interface Step2VoteProps {
  restaurants: Restaurant[]
  friends: string[]
  votes: string[][]
  onVote: (ticks: string[]) => void
  onTieBroken: (winner: Restaurant) => void
  /** Missing when there are no other places to swap in. */
  onSwap?: (keptIds: string[]) => void
  onResetVotes: () => void
}

const primaryButton =
  'w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-extrabold text-base shadow-lg active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed'

const SpotDetails: React.FC<{ spot: Restaurant }> = ({ spot }) => (
  <span className="block min-w-0 flex-1 space-y-1">
    <span className="block text-base font-extrabold text-white">{spot.name}</span>
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
      <span className="px-2 py-0.5 rounded-md bg-slate-700/80 text-slate-300">{spot.cuisine}</span>
      {spot.distanceNote && (
        <span className="flex items-center gap-1">
          <MapPin className="w-3 h-3 text-orange-400" />
          {spot.distanceNote}
        </span>
      )}
      <OpenBadge hours={spot.hours} />
    </span>
  </span>
)

const MapsLink: React.FC<{ spot: Restaurant }> = ({ spot }) => (
  <a
    href={mapsUrl(spot)}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 py-2 -my-2 text-xs text-slate-400 hover:text-orange-400"
  >
    <span>Google Maps</span>
    <ExternalLink className="w-3 h-3" />
  </a>
)

export const Step2Vote: React.FC<Step2VoteProps> = ({
  restaurants,
  friends,
  votes,
  onVote,
  onTieBroken,
  onSwap,
  onResetVotes,
}) => {
  const [isVoting, setIsVoting] = useState(false)
  const [ticks, setTicks] = useState<string[]>([])
  const [keptIds, setKeptIds] = useState<string[]>([])
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [isSpinning, setIsSpinning] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const turn = votes.length
  const voter = friends[turn]

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Each new screen starts at the top
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [turn, isVoting])

  const toggle = (id: string) => {
    soundFX.playPop()
    setTicks((current) => (current.includes(id) ? current.filter((t) => t !== id) : [...current, id]))
  }

  const submit = () => {
    soundFX.playPop()
    setIsVoting(false)
    setTicks([])
    onVote(ticks)
  }

  const toggleKeep = (id: string) => {
    soundFX.playPop()
    setKeptIds((current) => (current.includes(id) ? current.filter((k) => k !== id) : [...current, id]))
  }

  const keptCount = restaurants.filter((spot) => keptIds.includes(spot.id)).length

  const swap = () => {
    soundFX.playPop()
    onSwap?.(keptIds)
  }

  const changePlaces = () => {
    if (!window.confirm('Change the places? The votes so far will be cleared.')) return
    soundFX.playPop()
    onResetVotes()
  }

  const breakTie = (tied: Restaurant[]) => {
    const winnerIndex = Math.floor(Math.random() * tied.length)
    // Enough full laps to feel random, then stop exactly on the winner
    const totalTicks = tied.length * Math.ceil(18 / tied.length) + winnerIndex
    setIsSpinning(true)

    const step = (count: number, delay: number) => {
      soundFX.playTick()
      setHighlightedId(tied[count % tied.length].id)
      if (count >= totalTicks) {
        timer.current = window.setTimeout(() => onTieBroken(tied[winnerIndex]), 900)
        return
      }
      const nextDelay = count > totalTicks - 6 ? delay + 35 : delay
      timer.current = window.setTimeout(() => step(count + 1, nextDelay), delay)
    }
    step(0, 70)
  }

  // Everyone has voted: the parent moves on unless there is a tie to break
  if (!voter) {
    const tied = leadingSpots(tallyVotes(restaurants, friends, votes))
    return (
      <div className="space-y-4 animate-fadeIn pb-12 text-center">
        <h2 className="text-2xl font-extrabold text-white">It&apos;s a tie!</h2>
        <p className="text-sm text-slate-400">{tied.length} places got the same number of votes.</p>
        <div className="space-y-3 text-left">
          {tied.map((spot) => (
            <div
              key={spot.id}
              className={`p-4 rounded-2xl border ${
                highlightedId === spot.id
                  ? 'border-amber-400 ring-2 ring-amber-400 bg-slate-800'
                  : 'border-slate-700/80 bg-slate-800/80'
              }`}
            >
              <SpotDetails spot={spot} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => breakTie(tied)} disabled={isSpinning} className={primaryButton}>
          <span className="flex items-center justify-center gap-2">
            <Dices className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
            {isSpinning ? 'Spinning Roulette...' : '🎲 AI Tie-Breaker'}
          </span>
        </button>
      </div>
    )
  }

  if (isVoting) {
    return (
      <div className="space-y-3 animate-fadeIn pb-12">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-extrabold text-white">
            <span className="text-orange-400">{voter}</span>, tick every place you&apos;d eat at
          </h2>
          <p className="text-xs text-slate-400">Your ticks stay hidden until everyone has voted.</p>
        </div>

        {restaurants.map((spot) => {
          const ticked = ticks.includes(spot.id)
          return (
            <div
              key={spot.id}
              className={`rounded-2xl border ${
                ticked ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700/80 bg-slate-800/80'
              }`}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={ticked}
                onClick={() => toggle(spot.id)}
                className="w-full flex items-center gap-3 p-4 pb-2 text-left"
              >
                <span
                  className={`w-7 h-7 shrink-0 rounded-lg border-2 flex items-center justify-center ${
                    ticked ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-500'
                  }`}
                >
                  {ticked && <Check className="w-5 h-5" />}
                </span>
                <SpotDetails spot={spot} />
              </button>
              <div className="pl-14 pr-4 pb-3">
                <MapsLink spot={spot} />
              </div>
            </div>
          )
        })}

        <button type="button" onClick={submit} disabled={ticks.length === 0} className={primaryButton}>
          {ticks.length === 0 ? 'Tick at least one place' : 'Done, hide my votes'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4 animate-fadeIn pb-12 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        Voter {turn + 1} of {friends.length}
      </p>
      <Smartphone className="w-10 h-10 mx-auto text-orange-400" />
      <h2 className="text-2xl font-extrabold text-white">
        Pass the phone to <span className="text-orange-400">{voter}</span>
      </h2>

      {/* The group looks over the places together before the first vote */}
      {turn === 0 && onSwap && (
        <p className="text-xs text-slate-400">Keep the good ones, then swap the rest.</p>
      )}
      {turn === 0 && (
        <ul className="space-y-2 text-left">
          {restaurants.map((spot) => {
            const kept = Boolean(onSwap) && keptIds.includes(spot.id)
            return (
              <li
                key={spot.id}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${
                  kept ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700/80 bg-slate-800/80'
                }`}
              >
                <SpotDetails spot={spot} />
                <span className="flex flex-col items-end gap-2 shrink-0">
                  {onSwap && (
                    <button
                      type="button"
                      aria-pressed={kept}
                      aria-label={`Keep ${spot.name}`}
                      onClick={() => toggleKeep(spot.id)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold ${
                        kept
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'border-slate-600 text-slate-300 hover:text-white'
                      }`}
                    >
                      {kept && <Check className="w-3.5 h-3.5" />}
                      {kept ? 'Kept' : 'Keep'}
                    </button>
                  )}
                  <MapsLink spot={spot} />
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={() => {
          soundFX.playPop()
          setIsVoting(true)
        }}
        className={primaryButton}
      >
        I&apos;m {voter}, start voting
      </button>

      {onSwap && (turn > 0 || keptCount < restaurants.length) && (
        <button
          type="button"
          onClick={turn === 0 ? swap : changePlaces}
          className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-bold text-slate-200"
        >
          {turn > 0
            ? 'Change places (clears votes)'
            : keptCount === 0
              ? `Swap all ${restaurants.length}`
              : `Swap the other ${restaurants.length - keptCount}`}
        </button>
      )}
    </div>
  )
}
