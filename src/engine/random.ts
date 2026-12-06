import type { Random } from './types'

export const random: Random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296

export function seeded(seed: number): Random {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export const range = (rng: Random, max: number) => Math.floor(rng() * max)

export function weighted(rng: Random, weights: readonly number[]) {
  let point = rng() * weights.reduce((sum, weight) => sum + weight, 0)
  for (let i = 0; i < weights.length; i++) {
    point -= weights[i]
    if (point < 0) return i
  }
  return weights.findLastIndex(weight => weight > 0)
}
