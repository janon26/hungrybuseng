import type { Restaurant } from '../types'

export interface Tally {
  spot: Restaurant
  voters: string[]
}

/** votes[i] holds the place ids ticked by friends[i]. Most ticked comes first. */
export function tallyVotes(restaurants: Restaurant[], friends: string[], votes: string[][]): Tally[] {
  return restaurants
    .map((spot) => ({ spot, voters: friends.filter((_, i) => votes[i]?.includes(spot.id)) }))
    .sort((a, b) => b.voters.length - a.voters.length)
}

/** Every place sharing the highest count. More than one means a tie. */
export function leadingSpots(results: Tally[]): Restaurant[] {
  const top = results[0]?.voters.length ?? 0
  return results.filter((result) => result.voters.length === top).map((result) => result.spot)
}
