import { BETS, spin, startBonus } from './round'
import { random } from './random'
import type { BonusState, Game, Grid, Round } from './types'

const storageKey = 'fitnaeb.save.v1'
export const OPENING_BALANCE = 1_000_000
export interface Settings { speed: number; music: number; effects: number; muted: boolean; reduced: boolean }
export interface GameSave { bet: number; pending?: number; bonus?: BonusState; grid?: Grid; last: number; summary?: BonusState }
export interface Entry { time: number; game: string; event: 'spin' | 'purchase' | 'bonus'; cost: number; payout: number }
export interface Save {
  balance: number
  currency: 'USD'
  favorites: string[]
  games: Record<string, GameSave>
  history: Entry[]
  settings: Settings
}
const Initial = (): Save => ({
  balance: OPENING_BALANCE, currency: 'USD', favorites: [], games: {}, history: [],
  settings: {speed: 1, music: .24, effects: .55, muted: false, reduced: false},
})
let fallback = Initial()
export const initialGame = (): GameSave => ({bet: 10, last: 0})

export function load(): Save {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const data = JSON.parse(stored) as Save
      if (Number.isSafeInteger(data.balance) && data.balance >= 0 && data.games && data.history && data.settings && data.favorites) {
        return data.currency === 'USD' ? data : {...data, currency: 'USD', balance: OPENING_BALANCE}
      }
    }
  } catch {
    // A browser can disable local storage for this origin.
  }
  return structuredClone(fallback)
}

export async function change<T>(mutate: (save: Save) => T): Promise<{save: Save; value: T}> {
  const transaction = () => {
    const save = load()
    const value = mutate(save)
    try { localStorage.setItem(storageKey,JSON.stringify(save)) } catch { /* session memory remains available */ }
    fallback = save
    window.dispatchEvent(new Event('fitnaeb-save'))
    return {save,value}
  }
  return navigator.locks?.request('fitnaeb-ledger',transaction) ?? transaction()
}

function forGame(save: Save, game: Game) {
  return save.games[game.id] ??= initialGame()
}

function log(save: Save, game: Game, event: Entry['event'], cost: number, payout: number) {
  save.history.unshift({time: Date.now(), game: game.id, event, cost, payout})
  save.history.length = Math.min(250,save.history.length)
}

export const setBet = (game: Game, bet: number) => change(save => {
  const slot = forGame(save,game)
  if (!slot.bonus && !slot.pending && BETS.includes(bet)) slot.bet = bet
})

export const play = (game: Game, expected?: BonusState | null) => change<Round>(save => {
  const slot = forGame(save,game)
  if (slot.pending) throw Error('Выберите бонусный режим')
  const bonus = slot.bonus ?? null
  if (expected !== undefined && (expected?.mode !== bonus?.mode || expected?.played !== bonus?.played ||
      expected?.source !== bonus?.source || expected?.bet !== bonus?.bet)) {
    throw Error('Раунд изменился в другой вкладке. Серия приостановлена.')
  }
  const cost = bonus ? 0 : slot.bet
  if (save.balance < cost) throw Error('Недостаточно демо-долларов для этой ставки')
  const round = spin(game,slot.bet,random,bonus)
  const payout = bonus?.source === 'practice' ? 0 : round.payout
  save.balance += payout - cost
  slot.last = round.payout
  slot.grid = round.frames.at(-1)?.grid
  slot.bonus = round.bonus ?? undefined
  slot.summary = round.summary
  if (!bonus && round.trigger) slot.pending = slot.bet
  if (bonus?.source !== 'practice') log(save,game,bonus ? 'bonus' : 'spin',cost,payout)
  return round
})

export const openBonus = (game: Game, mode: string, source: BonusState['source'], target: number) => change(save => {
  const slot = forGame(save,game)
  const config = game.bonuses.find(bonus => bonus.id === mode)
  if (!config || slot.bonus || !Number.isInteger(target) || target < 0 || target > 7) throw Error('Этот бонус недоступен')
  const natural = slot.pending !== undefined
  if (natural !== (source === 'natural')) throw Error('Сначала завершите текущую игровую серию')
  const stake = slot.pending ?? slot.bet
  const cost = source === 'purchase' ? stake * config.cost : 0
  if (save.balance < cost) throw Error('Недостаточно демо-долларов для открытия бонуса')
  slot.bonus = startBonus(config,stake,source,target)
  if (config.hold) slot.grid = Array.from({length:game.columns},()=>Array(game.rows + (mode === 'reserve' ? 1 : 0)).fill(null))
  slot.summary = undefined
  slot.pending = undefined
  slot.last = 0
  save.balance -= cost
  if (cost) log(save,game,'purchase',cost,0)
})
