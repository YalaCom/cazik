import { BPS, WILD, type Coordinate, type Game, type Grid, type Win } from './types'

export const key = ([x, y]: Coordinate) => `${x}:${y}`
export const unkey = (id: string) => id.split(':').map(Number) as Coordinate

export function positions(grid: Grid): Coordinate[] {
  return grid.flatMap((column, x) => column.map((_, y) => [x, y] as Coordinate))
}

export function neighbors(grid: Grid, [x, y]: Coordinate, diagonal = false): Coordinate[] {
  const offsets = diagonal ? [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] : [[-1,0],[1,0],[0,-1],[0,1]]
  return offsets.map(([dx, dy]) => [x + dx, y + dy] as Coordinate)
    .filter(([a,b]) => a >= 0 && b >= 0 && b < (grid[a]?.length ?? 0))
}

export function component(grid: Grid, origin: Coordinate, id: number, visited = new Set<string>()) {
  const found: Coordinate[] = []
  const queue = [origin]
  while (queue.length) {
    const cell = queue.pop()!
    if (visited.has(key(cell))) continue
    const [x,y] = cell
    if (grid[x]?.[y]?.id !== id) continue
    visited.add(key(cell))
    found.push(cell)
    queue.push(...neighbors(grid, cell))
  }
  return found
}

export function lines(rows: number, columns: number) {
  const straight = Array.from({length: rows}, (_, y) => Array(columns).fill(y) as number[])
  const last = rows - 1
  const line = (ys: number[]) => Array.from({length: columns}, (_, x) => ys[x % ys.length])
  const mid = Math.floor(last / 2)
  const patterns = [
    ...straight,
    line([0,mid,last,mid,0]), line([last,mid,0,mid,last]),
    line([0,0,last,last,0]), line([last,last,0,0,last]),
    line([0,last,last,last,0]), line([last,0,0,0,last]),
  ]
  return [...new Map(patterns.map(pattern => [pattern.join(','), pattern])).values()]
}

export function units(game: Game, symbol: number, size: number, min = game.minMatch) {
  return size < min ? 0 : Math.round(game.pay[symbol] * game.payScale * game.growth ** Math.min(size - min, 5))
}

export function evaluate(game: Game, grid: Grid, mode?: string): Win[] {
  const wins: Win[] = []
  const kind = mode === 'portals' ? 'cluster' : game.kind
  const min = mode === 'portals' ? 4 : game.minMatch
  const add = (symbol: number, cells: Coordinate[], size = cells.length, paths = 1, factor = 1) => {
    if (size >= min) wins.push({symbol, cells, size, paths, units: units(game, symbol, size, min) * paths * factor})
  }
  const all = positions(grid)

  if (kind === 'anywhere') {
    const groups: Coordinate[][] = Array.from({length: game.pay.length}, () => [])
    for (const cell of all) {
      const [x,y] = cell
      const id = grid[x][y]?.id
      if (id !== undefined && id < groups.length) groups[id].push(cell)
    }
    groups.forEach((group, symbol) => add(symbol, group))
  }

  if (kind === 'cluster') {
    const visited = new Set<string>()
    for (const cell of all) {
      const id = grid[cell[0]][cell[1]]?.id
      if (id === undefined || id >= WILD || visited.has(key(cell))) continue
      add(id, component(grid, cell, id, visited))
    }
  }

  if (kind === 'lines') {
    for (const line of lines(game.rows, grid.length)) {
      const coords = line.map((y, x) => [x, y] as Coordinate)
      const reel = coords.map(([x,y]) => grid[x][y])
      const symbol = reel.find(cell => cell?.id !== WILD)?.id ?? game.pay.length - 1
      if (symbol >= WILD) continue
      const cells: Coordinate[] = []
      let factor = 1
      for (const [x,y] of coords) {
        const cell = grid[x][y]
        if (!cell || (cell.id !== symbol && cell.id !== WILD)) break
        if (cell.id === WILD) factor *= cell.value ?? 1
        cells.push([x,y])
      }
      add(symbol, cells, cells.length, 1, Math.min(20, factor))
    }
  }

  if (kind === 'ways') {
    game.pay.forEach((_, symbol) => {
      const exact: Coordinate[] = []
      let totalPaths = 1
      let wildPaths = 1
      let reels = 0
      for (const [x, column] of grid.entries()) {
        const matches: Coordinate[] = []
        let wilds = 0
        column.forEach((cell, y) => {
          if (cell?.id === symbol || cell?.id === WILD) matches.push([x,y])
          if (cell?.id === WILD) wilds++
        })
        if (!matches.length) break
        totalPaths *= matches.length
        wildPaths *= wilds
        reels++
        exact.push(...matches)
      }
      if (totalPaths > wildPaths) add(symbol, exact, reels, totalPaths - wildPaths)
      if (symbol === game.pay.length - 1 && wildPaths > 0) {
        const wildCells: Coordinate[] = []
        let choices = 1
        let columns = 0
        for (const [x, column] of grid.entries()) {
          const here = column.flatMap((cell, y) => cell?.id === WILD ? [[x,y] as Coordinate] : [])
          if (!here.length) break
          columns++
          choices *= here.length
          wildCells.push(...here)
        }
        add(symbol, wildCells, columns, choices)
      }
    })
  }
  return wins
}

export const toPoints = (bet: number, amount: number) => Math.round(bet * amount / BPS)
