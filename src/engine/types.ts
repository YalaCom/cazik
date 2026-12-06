export type Random = () => number
export type Coordinate = [column: number, row: number]
export type Cell = { id: number; value?: number; linked?: number; anchor?: boolean }
export type Grid = (Cell | null)[][]
export type PayKind = 'anywhere' | 'cluster' | 'lines' | 'ways'
export type Feature = 'bolts' | 'cells' | 'wild-values' | 'collector' | 'book' | 'gold' | 'mutate' | 'runes' | 'vault' | 'mystery' | 'relic' | 'fire' | 'train' | 'gravity' | 'swords' | 'ice' | 'merge' | 'captain' | 'spell' | 'royal'

export const WILD = 8
export const SCATTER = 9
export const CASH = 10
export const SPECIAL = 11
export const BPS = 1000
export const MAX_WIN = 2000

export interface Game {
  id: string
  title: string
  theme: string
  description: string
  accent: string
  ink: string
  kind: PayKind
  columns: number
  rows: number
  minRows?: number
  minMatch: number
  cascades: number
  feature: Feature
  weights: number[]
  pay: number[]
  payScale: number
  growth: number
  symbols: string[]
  bonuses: Bonus[]
}

export interface Bonus {
  id: string
  title: string
  description: string
  turns: number
  cost: number
  hold?: boolean
}

export interface BonusState {
  mode: string
  left: number
  played: number
  total: number
  multiplier: number
  sticky: Record<string, Cell>
  marks: Record<string, number>
  target: number
  level: number
  retriggers: number
  bet: number
  source: 'natural' | 'purchase' | 'practice'
}

export type Win = { symbol: number; cells: Coordinate[]; size: number; paths: number; units: number }
export type Phase = 'land' | 'transform' | 'win' | 'drop' | 'collect' | 'hold'
export type Frame = { grid: Grid; phase: Phase; cells: Coordinate[]; amount: number; message: string; marks?: Record<string, number> }
export type Round = { frames: Frame[]; payout: number; trigger: boolean; bonus: BonusState | null; summary?: BonusState }
