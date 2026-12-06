import type { Bonus, Feature, Game } from '../engine/types'

export type BonusLook = 'storm' | 'prism' | 'forge' | 'relic' | 'tidal'

const looks: Partial<Record<Feature,BonusLook>> = {
  bolts:'storm', runes:'storm', mutate:'prism', cells:'prism', merge:'prism',
  royal:'prism', gravity:'prism', fire:'forge', gold:'forge', train:'forge',
  vault:'forge', collector:'tidal', captain:'tidal', ice:'tidal',
}

export function bonusLook(game: Game, mode: Bonus): BonusLook {
  if (mode.hold) return 'forge'
  if (mode.id === 'arc-storm') return 'storm'
  if (mode.id === 'arc-fire') return 'forge'
  if (mode.id === 'arc-ice') return 'tidal'
  return looks[game.feature] ?? 'relic'
}
