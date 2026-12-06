import { useState } from 'react'
import { games } from '../games/catalog'
import { seeded } from '../engine/random'
import { spin, startBonus } from '../engine/round'
import { CASH, SCATTER, SPECIAL, WILD, type BonusState, type Grid } from '../engine/types'
import { Brand } from './common'
import { Board } from './Board'
import './game.css'

export default function TestLab() {
  const [gameId,setGameId] = useState(games[0].id)
  const [mode,setMode] = useState('')
  const [seed,setSeed] = useState(104)
  const [scenario,setScenario] = useState('random')
  const [state,setState] = useState<BonusState | null>(null)
  const [log,setLog] = useState('')
  const [grid,setGrid] = useState<Grid | null>(null)
  const game = games.find(item => item.id === gameId)!
  function reset() {setState(null);setGrid(null);setLog('')}
  function run(aggregate = false) {
    const rng = seeded(seed + (state?.played ?? 0))
    const bonus = game.bonuses.find(option => option.id === mode)
    const initial = state ? JSON.parse(JSON.stringify(state)) as BonusState : bonus ? startBonus(bonus,100,'practice') : null
    if (aggregate) {
      let paid = 0
      let triggered = 0
      for (let i=0;i<1000;i++) {
        const round=spin(game,100,rng,initial,{record:false})
        paid += round.payout
        if (round.trigger) triggered++
      }
      setLog(JSON.stringify({spins:1000,mean:paid/1000,triggers:triggered},null,2))
      return
    }
    const ids: Record<string,number> = { win:0, scatter:SCATTER, wild:WILD, cash:CASH, special:SPECIAL }
    const scripted: Grid | undefined = scenario === 'random' ? undefined : Array.from({length:game.columns},(_,x) => Array.from({length:game.rows},(_,y) => ({
      id: scenario === 'scatter' && (x >= 3 || y !== 0) ? (x+y)%8 : ids[scenario], value:scenario === 'cash' ? 1000 : scenario === 'special' ? 2 : undefined,
    })))
    const round=spin(game,100,rng,initial,{grid:scripted})
    setState(round.bonus)
    setGrid(round.frames.at(-1)?.grid ?? null)
    setLog(JSON.stringify({payout:round.payout,trigger:round.trigger,bonus:round.bonus,summary:round.summary,frames:round.frames.map(({phase,amount,message})=>({phase,amount,message}))},null,2))
  }
  return <main className="lab"><Brand/><h1>Проверка движка</h1>
    <div className="lab-controls">
      <label>Игра<select value={gameId} onChange={event=>{setGameId(event.target.value);setMode('');reset()}}>{games.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label>Режим<select value={mode} onChange={event=>{setMode(event.target.value);reset()}}><option value="">Базовый</option>{game.bonuses.map(option=><option key={option.id} value={option.id}>{option.title}</option>)}</select></label>
      <label>Поле<select value={scenario} onChange={event=>setScenario(event.target.value)}><option value="random">Случайное</option><option value="win">Совпадение</option><option value="scatter">Три Scatter</option><option value="wild">Wild</option><option value="cash">Денежные</option><option value="special">Специальные</option></select></label>
      <label>Seed<input type="number" value={seed} onChange={event=>setSeed(+event.target.value)}/></label>
    </div>
    <div className="lab-controls"><button className="btn primary" onClick={()=>run()}>Один ход</button><button className="btn quiet" onClick={()=>run(true)}>1 000 ходов</button><button className="btn quiet" onClick={reset}>Сбросить состояние</button></div>
    {grid && <Board key={game.id} game={game} grid={grid}/>}
    {log && <pre data-testid="lab-result">{log}</pre>}
  </main>
}
