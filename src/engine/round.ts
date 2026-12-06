import { draw, onWins, prepare, winFactor } from './features'
import { evaluate, key, positions, toPoints, unkey } from './pays'
import { range, weighted } from './random'
import { CASH, MAX_WIN, SCATTER, type Bonus, type BonusState, type Coordinate, type Frame, type Game, type Grid, type Random, type Round } from './types'

export const MAX_CASCADES = 12
export const TRIGGER_COUNT = 3
export const MAX_RETRIGGERS = 2
export const BETS = [5, 10, 20, 50, 100, 200]

export function startBonus(bonus: Bonus, bet: number, source: BonusState['source'], target = 7): BonusState {
  return { mode: bonus.id, bet, source, target, left: bonus.turns, played: 0, total: 0, multiplier: 1, sticky: {}, marks: {}, level: 0, retriggers: 0 }
}

function nextCell(game: Game, rng: Random) {
  return draw(game, rng, weighted(rng, game.weights))
}

export function previewGrid(game: Game): Grid {
  return Array.from({length: game.columns}, (_, x) => Array.from(
    {length: game.minRows ? Math.max(game.minRows, game.rows - x % 3) : game.rows},
    (_, y) => ({ id: (x * 3 + y * 5 + x * y) % 8 }),
  ))
}

function sample(game: Game, rng: Random, state: BonusState | null) {
  const level = state?.level ?? 0
  const cols = game.columns + (state?.mode === 'dragon' ? level : state?.mode === 'prism' && level === 2 ? 1 : 0)
  return Array.from({length: cols}, () => {
    const low = (game.minRows ?? game.rows) + (state?.mode === 'gods' && level === 2 ? 2 : state?.mode === 'temple' ? level : 0)
    const high = game.rows + (state?.mode === 'temple' ? level : 0)
    const rows = low + (high > low ? range(rng, high - low + 1) : 0)
    return Array.from({length: rows}, () => nextCell(game,rng))
  })
}

function fall(game: Game, rng: Random, grid: Grid, remove: Set<string>, upward: boolean): Grid {
  return grid.map((column, x) => {
    const survivors = column.filter((cell, y) => cell && !remove.has(key([x,y]))).map(cell => ({...cell!, linked: undefined, anchor: undefined}))
    const fresh = Array.from({length: column.length - survivors.length}, () => nextCell(game,rng))
    return upward ? [...survivors,...fresh] : [...fresh,...survivors]
  })
}

function holdRound(game: Game, bonus: Bonus, state: BonusState, rng: Random, record: boolean): Round {
  const frames: Frame[] = []
  const locked = Object.keys(state.sticky).length
  const rows = game.rows + (state.mode === 'reserve' ? 1 : state.mode === 'chests' ? Math.min(2, Math.floor(locked / 6)) : 0)
  const grid: Grid = Array.from({length: game.columns}, () => Array(rows).fill(null))
  for (const [id, cell] of Object.entries(state.sticky)) {
    const [x,y] = unkey(id)
    grid[x][y] = cell
  }
  const changes: Coordinate[] = []
  const rate = state.mode === 'dive' ? .105 : state.mode === 'reserve' ? .088 : state.mode === 'treasury' ? .093 : .097
  for (const [x,y] of positions(grid)) {
    if (grid[x][y] || rng() >= rate) continue
    const cell = draw(game,rng,CASH)
    if (state.mode === 'treasury') cell.value! *= 2 ** Math.min(3, Math.floor(Object.keys(state.sticky).length / 5))
    state.sticky[key([x,y])] = grid[x][y] = cell
    changes.push([x,y])
  }
  state.played++
  state.left = changes.length ? bonus.turns : state.left - 1
  const full = grid.every(column => column.every(Boolean))
  const canExpand = state.mode === 'chests' && rows < game.rows + 2
  if (full && !canExpand) state.left = 0
  let value = 0
  if (!state.left) {
    for (let y = 0; y < rows; y++) {
      const row = grid.map(column => column[y])
      const multiplier = state.mode === 'reserve' && row.every(Boolean) ? 2 : 1
      value += row.reduce((sum, cell) => sum + (cell?.value ?? 0), 0) * multiplier
    }
    if (full && state.mode === 'vault') value += Math.round(20000 * game.payScale)
  }
  const payout = Math.min(state.bet * MAX_WIN, toPoints(state.bet,value))
  state.total = payout
  if (record) frames.push({grid, phase: 'hold', cells: changes, amount: payout, message: changes.length ? 'Символы зафиксированы · респины восстановлены' : 'Респин'})
  return {frames, payout, trigger: false, bonus: state.left ? state : null, summary: state.left ? undefined : state}
}

export function spin(game: Game, bet: number, rng: Random, previous: BonusState | null = null, options: { grid?: Grid; record?: boolean } = {}): Round {
  const state = previous ? structuredClone(previous) : null
  const mode = game.bonuses.find(item => item.id === state?.mode)
  const record = options.record !== false
  if (mode?.hold && state) return holdRound(game,mode,state,rng,record)

  const frames: Frame[] = []
  if (state && ['dragon','gods','temple','express','prism'].includes(state.mode)) state.level = Math.min(2, Math.floor(state.played / 3))
  let grid: Grid = options.grid ? structuredClone(options.grid) : sample(game,rng,state)
  const frame = (phase: Frame['phase'], cells: Coordinate[] = [], amount = 0, message = '', marks?: Record<string,number>) => {
    if (record) frames.push({grid: structuredClone(grid), phase, cells, amount, message, marks: marks && {...marks}})
  }
  frame('land')
  const countScatter = () => grid.flat().filter(cell => cell?.id === SCATTER).length
  let trigger = countScatter() >= TRIGGER_COUNT
  const setup = prepare(game,grid,rng,state)
  const marks = {...state?.marks,...setup.marked}
  let payout = 0
  const stake = state?.bet ?? bet
  const pay = (amount: number) => {
    const room = Math.max(0, stake * MAX_WIN - payout - (state?.total ?? 0))
    const result = Math.min(room, Math.max(0, toPoints(stake,amount)))
    payout += result
    return result
  }
  if (setup.changed.length || Object.keys(marks).length) frame('transform', setup.changed, 0, setup.message || 'Специальные символы', marks)
  if (setup.collected) frame('collect', setup.changed, pay(setup.collected), 'Сбор', marks)

  if (grid.some(column => column.includes(null))) {
    grid = fall(game,rng,grid,new Set(),false)
    frame('drop', [], 0, '', marks)
  }
  for (let i = 0; i <= Math.min(MAX_CASCADES,game.cascades); i++) {
    trigger ||= countScatter() >= TRIGGER_COUNT
    const wins = evaluate(game,grid,state?.mode)
    if (!wins.length) break
    const cells = wins.flatMap(win => win.cells)
    const amount = wins.reduce((sum,win) => sum + win.units * winFactor(game,grid,win,marks,state), 0)
    const paid = pay(amount)
    frame('win', cells, paid, i ? `Каскад ${i + 1}` : 'Выигрышная комбинация', marks)
    onWins(game,grid,wins,marks,state)
    if (i === game.cascades || payout + (state?.total ?? 0) >= stake * MAX_WIN) break
    grid = fall(game,rng,grid,new Set(cells.map(key)),state?.mode === 'singularity')
    frame('drop', [], 0, '', marks)
  }

  if (!state) return {frames,payout,trigger,bonus: null}
  state.played++
  state.left--
  state.total += payout
  if (trigger && state.retriggers < MAX_RETRIGGERS) {
    state.left += 2
    state.retriggers++
  }
  if (state.total >= stake * MAX_WIN) state.left = 0
  return {frames,payout,trigger,bonus: state.left ? state : null,summary: state.left ? undefined : state}
}
