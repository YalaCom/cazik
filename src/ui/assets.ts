import type { Game } from '../engine/types'

const root = new URL(import.meta.env.BASE_URL, document.baseURI)
// Absolute URLs remain relative to the app when consumed by external CSS.
export const asset = (file: string) => new URL(file,root).href
export const cover = (game: Game) => asset(`art/${game.id}.webp`)
export const scene = (game: Game, mobile = false) => asset(`art/${game.id}-${mobile ? 'portrait' : 'scene'}.webp`)
export const bonusArt = (id: string) => asset(`art/bonus-${id}.webp`)
export const atlas = (game: Game) => asset(`art/${game.id}-symbols.webp`)
export const hero = asset('art/titan-hero.webp')
