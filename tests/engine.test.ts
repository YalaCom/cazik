import { describe, expect, it } from 'vitest'
import { games } from '../src/games/catalog'
import { evaluate, units } from '../src/engine/pays'
import { seeded } from '../src/engine/random'
import { spin, startBonus } from '../src/engine/round'
import { CASH, MAX_WIN, SCATTER, WILD, type BonusState, type Game, type Grid } from '../src/engine/types'

const all = (game: Game, id: number): Grid => Array.from({length:game.columns},()=>Array.from({length:game.rows},()=>({id})))

describe('independent payout evaluators',()=>{
  it('counts wins anywhere with real configured amounts',()=>{
    const game=games[0]
    const grid=all(game,SCATTER)
    Array.from({length:8},(_,i)=>{grid[i%6][Math.floor(i/6)]={id:0}})
    expect(evaluate(game,grid)).toMatchObject([{symbol:0,size:8,paths:1,units:133}])
  })
  it('does not connect diagonal candy cells',()=>{
    const game=games[1], grid=all(game,SCATTER)
    for (let i=0;i<5;i++) grid[i][i]={id:0}
    expect(evaluate(game,grid)).toEqual([])
    for (let i=0;i<5;i++) grid[0][i]={id:1}
    expect(evaluate(game,grid)[0]).toMatchObject({symbol:1,size:5,units:1101})
  })
  it('multiplies wilds on the same line',()=>{
    const game=games[2], grid=all(game,SCATTER)
    grid[0][1]={id:0}
    grid[1][1]={id:WILD,value:2}
    grid[2][1]={id:WILD,value:3}
    expect(evaluate(game,grid)).toMatchObject([{symbol:0,size:3,units:978}])
  })
  it('does not award one all-wild way to multiple symbols',()=>{
    const game=games[5]
    const grid: Grid = [[{id:WILD}],[{id:WILD}],[{id:WILD}],[{id:1}],[{id:SCATTER}]]
    const wins=evaluate(game,grid)
    expect(wins.map(win=>[win.symbol,win.size,win.paths])).toEqual([[1,4,1],[7,3,1]])
  })
})

for (const game of games) {
  describe(game.title,()=>{
    it('replays the same seed, pays exact frame totals and respects the cap',()=>{
      const a=seeded(199), b=seeded(199)
      for (let n=0;n<12;n++) {
        const first=spin(game,50,a)
        expect(first).toEqual(spin(game,50,b))
        expect(first.payout).toBe(first.frames.reduce((sum,frame)=>sum+frame.amount,0))
        expect(first.payout).toBeLessThanOrEqual(MAX_WIN*50)
      }
    })
    it('recognizes a forced natural trigger from the recorded board',()=>{
      const grid=all(game,0)
      for (let x=0;x<3;x++) grid[x][0]={id:SCATTER}
      const round=spin(game,10,seeded(883),null,{grid})
      expect(round.trigger).toBe(true)
      expect(round.payout).toBeGreaterThan(0)
    })
    for (const bonus of game.bonuses) {
      it(`${bonus.title} restores from JSON, completes and settles its exact total`,()=>{
        let state: BonusState | null = startBonus(bonus,50,'practice',5)
        const rng=seeded(127)
        let payout=0
        let played=0
        while (state && played < 100) {
          const restored=JSON.parse(JSON.stringify(state)) as BonusState
          const round=spin(game,50,rng,restored)
          expect(restored).toEqual(state)
          expect(round.payout).toBe(round.frames.reduce((sum,frame)=>sum+frame.amount,0))
          expect(round.payout).toBeGreaterThanOrEqual(0)
          payout += round.payout
          played++
          if (round.bonus && round.bonus.left > 0) expect(round.bonus.total).toBe(payout)
          if (round.summary) {
            expect(round.summary.total).toBe(payout)
            expect(round.summary.played).toBe(played)
          }
          state=round.bonus
        }
        expect(state).toBeNull()
        expect(payout).toBeLessThanOrEqual(MAX_WIN*50)
      })
    }
  })
}

it('restores hold respins on new cash and pays existing coins once',()=>{
  const game=games[8], bonus=game.bonuses[0]
  const state=startBonus(bonus,100,'purchase')
  const result=spin(game,100,()=>0, state)
  expect(result.bonus).toBeNull()
  expect(result.payout).toBe(Math.round((20000 * game.payScale + 15 * Math.round(250 * game.payScale))/10))
  expect(result.frames[0].grid.flat().every(cell=>cell?.id===CASH)).toBe(true)

  state.left=1
  state.sticky['0:0']={id:CASH,value:500}
  const final=spin(game,100,()=>.999,state)
  expect(final.payout).toBe(50)
  expect(final.summary?.left).toBe(0)
})

it('validates model ranges and tables',()=>{
  for (const game of games) {
    expect(game.weights).toHaveLength(12)
    expect(game.symbols).toHaveLength(12)
    expect(new Set(game.bonuses.map(bonus=>bonus.id)).size).toBe(game.bonuses.length)
    for (let id=0;id<8;id++) expect(units(game,id,game.minMatch+2)).toBeGreaterThan(units(game,id,game.minMatch))
  }
})
