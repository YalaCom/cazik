import { component, key, neighbors, positions, unkey } from './pays'
import { range } from './random'
import { CASH, SCATTER, SPECIAL, WILD, type BonusState, type Coordinate, type Game, type Grid, type Random, type Win } from './types'

export const cashValues = [250, 500, 500, 1000, 1000, 1500, 2000, 3500]
export const boltValues = [2, 2, 2, 3, 3, 4, 5, 8]

export function draw(game: Game, rng: Random, id: number) {
  if (id === CASH) return { id, value: Math.round(game.payScale * cashValues[range(rng, cashValues.length)]) }
  if (id === WILD && game.feature === 'wild-values') return { id, value: 2 + range(rng, 2) }
  if (id === SPECIAL && game.feature === 'bolts') return { id, value: boltValues[range(rng, boltValues.length)] }
  return { id }
}

export function prepare(game: Game, grid: Grid, rng: Random, state: BonusState | null) {
  const active = state?.mode
  const all = positions(grid)
  const special = all.filter(([x,y]) => grid[x][y]?.id === SPECIAL)
  const changed: Coordinate[] = []
  const marked: Record<string, number> = {}
  let collected = 0
  let message = ''
  const set = ([x,y]: Coordinate, id: number, linked?: number, anchor?: boolean) => {
    if (grid[x][y]?.id === SCATTER) return
    grid[x][y] = {...draw(game, rng, id), linked, anchor}
    changed.push([x,y])
  }
  const keep = ([x,y]: Coordinate) => {
    const cell = grid[x][y]
    if (state && cell && cell.id !== SCATTER) state.sticky[key([x,y])] = {...cell}
  }
  const expand = (match: number, target: number) => {
    grid.forEach((column, x) => {
      if (column.some(cell => cell?.id === match)) column.forEach((_, y) => set([x,y], target))
    })
  }
  const cash = () => all.filter(([x,y]) => grid[x][y]?.id === CASH)
  const collect = (factor: number) => {
    const capture = cash()
    collected += capture.reduce((sum, [x,y]) => sum + (grid[x][y]?.value ?? 0) * factor, 0)
    changed.push(...capture)
    if (capture.length) message = 'Сбор денежных символов'
  }
  const region = (center: number, radius: number, factor: number) =>
    all.filter(([x]) => Math.abs(x - center) <= radius).forEach(cell => { marked[key(cell)] = factor })
  const adjacent = (diagonal = false) => special.flatMap(cell => neighbors(grid, cell, diagonal))
  const group = (cells: Coordinate[], id: number, serial: number) => {
    const eligible = cells.filter(([x,y]) => grid[x][y]?.id !== SCATTER)
    eligible.forEach((cell, i) => set(cell, id, serial, i === 0))
  }

  if (active === 'walking' && state) {
    const moved: BonusState['sticky'] = {}
    for (const [id, cell] of Object.entries(state.sticky)) {
      const [x,y] = unkey(id)
      if (x > 0 && y < grid[x - 1].length) moved[key([x - 1,y])] = cell
    }
    state.sticky = moved
  }
  if (state) for (const [id, cell] of Object.entries(state.sticky)) {
    const [x,y] = unkey(id)
    if (grid[x]?.[y] && grid[x][y]?.id !== SCATTER) {
      grid[x][y] = {...cell}
      changed.push([x,y])
    }
  }

  switch (game.feature) {
    case 'bolts':
      if (active === 'fury') region((state!.played * 2 + 1) % grid.length, 1, 2)
      if (active === 'storm' && special.length) {
        const charge = special.reduce((sum,[x,y]) => sum + (grid[x][y]?.value ?? 0), 0)
        state!.multiplier = Math.min(24, state!.multiplier + charge)
      }
      break
    case 'cells':
      if (active === 'reactor') {
        special.forEach((cell) => {
          const origin = neighbors(grid,cell).find(([x,y]) => (grid[x][y]?.id ?? 99) < WILD)
          if (!origin) return
          const id = grid[origin[0]][origin[1]]!.id
          const tint = (id + 1 + state!.played) % 8
          set(cell, tint)
          const connected = component(grid, origin, id)
          connected.forEach(position => set(position, tint))
        })
        message = 'Цепная реакция'
      }
      break
    case 'wild-values':
      if (active === 'sticky' || active === 'walking') all.filter(([x,y]) => grid[x][y]?.id === WILD).forEach(keep)
      break
    case 'collector':
      if (active === 'fishing') {
        if (special.length) state!.level = Math.min(6, state!.level + special.length)
        if (special.length) collect(1 + Math.floor(state!.level / 2))
      } else if (special.length) collect(1)
      break
    case 'book':
      if (state) {
        if (active === 'shifting' && state.played && all.some(([x,y]) => grid[x][y]?.id === SCATTER)) state.target = (state.target + 1) % 8
        expand(state.target, state.target)
        message = 'Артефакт заполняет барабаны'
      }
      break
    case 'gold':
      special.forEach(cell => set(cell, state?.level === 2 ? WILD : state?.level === 1 ? 7 : 6))
      if (special.length) message = 'Пробуждение чешуи'
      break
    case 'mutate': {
      const result = active === 'rewrite' ? (state!.played + 4) % 8 : range(rng, 8)
      for (const cell of special) {
        set(cell, result)
        neighbors(grid, cell, active === 'rewrite').forEach(position => {
          const id = grid[position[0]][position[1]]?.id
          if (id != null && id < WILD && (active === 'rewrite' || id % 2 === result % 2)) {
            set(position, result)
            if (active === 'cache') keep(position)
          }
        })
      }
      if (special.length) message = 'Цифровая мутация'
      break
    }
    case 'runes':
      special.forEach(cell => set(cell, !state || state.level === 0 ? WILD : state.level === 1 ? 7 : 5))
      if (state?.level === 1) all.forEach(([x,y]) => { if ((grid[x][y]?.id ?? 10) < 4) marked[key([x,y])] = 2 })
      if (state?.level === 2) region(grid.length - 2, 1, 2)
      break
    case 'vault':
      if (cash().length >= 6) collect(1)
      break
    case 'mystery': {
      const target = range(rng, 8)
      special.forEach(cell => set(cell, target))
      if (active === 'reveal') all.filter(([x,y]) => (x + y + state!.played) % 5 === 0).forEach(cell => set(cell, target))
      if (active === 'portals' && special[0]) {
        const [x,y] = special[0]
        const other = [grid.length - 1 - x, grid[0].length - 1 - y] as Coordinate
        const destination = grid[other[0]][other[1]]
        if (destination?.id !== SCATTER) {
          grid[x][y] = destination
          grid[other[0]][other[1]] = { id: target }
          changed.push([x,y],other)
        }
      }
      if (special.length) message = active === 'portals' ? 'Зеркальный портал' : 'Раскрытие хрустальных шаров'
      break
    }
    case 'relic':
      special.forEach(([x,y], i) => {
        if (grid[x][y]?.id !== SPECIAL) return
        const block: Coordinate[] = [[x,y]]
        if (y + 1 < grid[x].length) block.push([x,y+1])
        if (state?.level && x + 1 < grid.length) {
          block.push([x+1,y])
          if (y + 1 < grid[x + 1].length) block.push([x+1,y+1])
        }
        group(block, 6 + range(rng, 2), i + 1)
      })
      if (special.length) message = 'Раскрытие монолита'
      break
    case 'fire':
      special.forEach(([x,y]) => {
        set([x,y], range(rng, 8))
        marked[key([x,y])] = 3
        if (active === 'embers') state!.multiplier = Math.min(18, state!.multiplier + 1)
        if (active === 'wildfire') {
          neighbors(grid,[x,y]).forEach(cell => { marked[key(cell)] = 2 })
          region(Math.floor(grid.length / 2), Math.floor(state!.played / 3), 2)
        }
      })
      if (special.length) message = 'Огненные клетки'
      break
    case 'train':
      if (special.length && (!state || state.level === 0)) collect(1)
      if (state?.level === 1) cash().forEach(cell => set(cell, WILD))
      if (state?.level === 2) {
        special.forEach(cell => set(cell, WILD))
        all.filter(([x,y]) => grid[x][y]?.id === WILD).forEach(keep)
      }
      break
    case 'gravity': {
      const center = [Math.floor(grid.length / 2), Math.floor(grid[0].length / 2)] as Coordinate
      if (active === 'singularity') {
        const near = neighbors(grid, center).filter(([x,y]) => (grid[x][y]?.id ?? 99) < WILD)
        if (near[0]) {
          const [x,y] = near[0]
          const cell = grid[x][y]!
          set([x,y], grid[center[0]][center[1]]?.id === SCATTER ? cell.id : grid[center[0]][center[1]]?.id ?? 0)
          set(center, cell.id)
          message = 'Гравитационный сдвиг'
        }
      }
      special.forEach(([x,y], i) => {
        if (grid[x][y]?.id !== SPECIAL) return
        const link: Coordinate[] = [[x,y]]
        if (grid[x+1]?.[y]) link.push([x+1,y])
        const id = 5 + range(rng, 3)
        group(link,id,i + 1)
        if (active === 'planets') neighbors(grid, [x,y]).filter(cell => !link.some(p => key(p) === key(cell))).forEach(cell => set(cell,id))
      })
      break
    }
    case 'swords':
      expand(SPECIAL, WILD)
      if (active === 'oath') {
        expand(WILD, WILD)
        all.filter(([x,y]) => grid[x][y]?.id === WILD).forEach(keep)
      }
      if (active === 'samurai') {
        const x = state!.played % grid.length
        const y = state!.played % game.rows
        set([x,y], WILD)
        set([x,(y + 1) % game.rows], WILD)
        message = 'Удар самурая'
      }
      break
    case 'ice':
      special.forEach(cell => {
        const id = range(rng, 8)
        set(cell,id)
        if (active === 'frost') keep(cell)
      })
      if (active === 'thaw') {
        const open = Math.min(game.rows - 1, 1 + Math.floor(state!.played / 2))
        all.forEach(cell => {
          if (cell[1] > open) set(cell,SPECIAL)
          else marked[key(cell)] = 2
        })
      }
      if (special.length) message = 'Раскол льда'
      break
    case 'merge':
      special.forEach((cell, i) => {
        const [x,y] = cell
        if (grid[x][y]?.id !== SPECIAL) return
        const pair = neighbors(grid,cell).find(([a,b]) => grid[a][b]?.id === SPECIAL)
        const id = 4 + range(rng, 4)
        if (pair && active === 'merge') {
          group([cell,pair],id,i + 1)
          neighbors(grid, pair).filter(p => key(p) !== key(cell)).forEach(pos => set(pos,id))
          message = 'Слияние плодов'
        } else set(cell,id)
      })
      break
    case 'captain':
      if (special.length && cash().length) {
        if (active === 'plunder') state!.level = Math.min(3, state!.level + 1)
        collect(state?.level === 3 ? 2 : 1)
      }
      break
    case 'spell':
      if (active === 'arc-fire') {
        adjacent().forEach(([x,y]) => {
          if (grid[x][y]?.id !== SCATTER) {
            grid[x][y] = null
            changed.push([x,y])
          }
        })
        message = 'Заклинание огня'
      }
      if (active === 'arc-ice') {
        adjacent().forEach(keep)
        message = 'Заклинание льда'
      }
      if (active === 'arc-storm') {
        const id = range(rng, 8)
        adjacent().forEach(cell => set(cell,id))
        message = 'Заклинание молнии'
      }
      special.forEach(cell => set(cell, 4 + range(rng, 4)))
      break
    case 'royal':
      if (active === 'coronation') {
        expand(state!.target, state!.target)
        if (special.length) region(special[0][0], 0, 3)
      }
      if (active === 'prism') {
        special.forEach(([x,y]) => {
          const id = (state!.played + y) % 8
          set([x,y], id)
          if (y > 0) set([x,y-1], id)
          if (y + 1 < grid[x].length) set([x,y+1], id)
        })
      }
      if (special.length && !state) collect(1)
      special.filter(([x,y]) => grid[x][y]?.id === SPECIAL).forEach(cell => set(cell,WILD))
      break
  }
  return { changed, marked, message, collected }
}

export function winFactor(game: Game, grid: Grid, win: Win, marks: Record<string, number>, state: BonusState | null) {
  let factor = Math.max(1, ...win.cells.map(cell => marks[key(cell)] ?? 1))
  const mode = state?.mode
  if (mode === 'fury') factor = Math.max(1, Math.min(6, win.cells.filter(cell => marks[key(cell)]).length))
  if (game.feature === 'bolts' && !state) {
    const amount = grid.flat().filter(cell => cell?.id === SPECIAL).reduce((sum, cell) => sum + (cell?.value ?? 0), 0)
    factor *= Math.max(1, Math.min(16, amount))
  }
  return Math.min(30, factor * (state?.multiplier ?? 1))
}

export function onWins(game: Game, grid: Grid, wins: Win[], marks: Record<string, number>, state: BonusState | null) {
  if (game.feature === 'cells' || game.feature === 'merge') {
    const hit = new Set(wins.flatMap(win => win.cells.map(key)))
    for (const id of hit) marks[id] = Math.min(16, (marks[id] ?? 1) * 2)
    if (state && (state.mode === 'candy-charge' || state.mode === 'merge')) state.marks = {...marks}
  }
  if (state?.mode === 'frost') for (const win of wins) {
    const cell = win.cells[0]
    state.sticky[key(cell)] = {...grid[cell[0]][cell[1]]!}
  }
}
