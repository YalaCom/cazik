import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ChevronDown, Coins, FastForward, Gem, Info, LockKeyhole, Maximize, Minimize, Pause, Play, RotateCw, Settings2, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react'
import { BETS, previewGrid } from '../engine/round'
import { initialGame, change, openBonus, play, setBet, type Save } from '../engine/session'
import { lines, units } from '../engine/pays'
import { BPS, MAX_WIN, type BonusState, type Game } from '../engine/types'
import { kindNames } from '../games/catalog'
import { atlas, bonusArt, scene } from './assets'
import { dollars, Modal, number, Wallet } from './common'
import { winTier } from './win-tier'
import { Board, type BoardHandle } from './Board'
import { BonusChooser, BonusFinale, BonusIntro } from './BonusStage'
import { bonusLook } from './bonus-presentation'
import { GameAudio } from './audio'
import type { Panel } from './Lobby'
import './game.css'
import './bonus.css'

export default function GamePage({game,save,onPanel}: {game:Game; save:Save; onPanel:(panel:Panel)=>void}) {
  const slot = save.games[game.id] ?? initialGame()
  const [dialog,setDialog] = useState<'bonus'|'rules'|null>(slot.pending != null ? 'bonus' : null)
  const [tab,setTab] = useState<'rules'|'pays'>('rules')
  const [source,setSource] = useState<'purchase'|'practice'>('practice')
  const [target,setTarget] = useState(7)
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState(slot.last)
  const [notice,setNotice] = useState('')
  const [error,setError] = useState('')
  const [summary,setSummary] = useState<BonusState | null>(slot.summary ?? null)
  const [boardGrid,setBoardGrid] = useState(() => slot.grid ?? previewGrid(game))
  const [roundBonus,setRoundBonus] = useState<BonusState | null>()
  const [intro,setIntro] = useState(false)
  const [series,setSeries] = useState(false)
  const [fullscreen,setFullscreen] = useState(Boolean(document.fullscreenElement))
  const [celebration,setCelebration] = useState('')
  const [gain,setGain] = useState<{value:number; frame:number; settled?:boolean}|null>(null)
  const board = useRef<BoardHandle>(null)
  const audio = useRef<GameAudio | null>(null)
  const guard = useRef(false)
  const alive = useRef(true)
  const fullscreenOwned = useRef(false)

  const bonusState = roundBonus === undefined ? slot.bonus : roundBonus
  const mode = game.bonuses.find(bonus => bonus.id === bonusState?.mode)
  const look = mode ? bonusLook(game,mode) : undefined
  const finaleMode = game.bonuses.find(bonus => bonus.id === summary?.mode)
  const soundMode = mode ?? finaleMode
  const soundLook = soundMode ? bonusLook(game,soundMode) : undefined
  const natural = slot.pending != null
  const speed = save.settings.reduced ? 4 : save.settings.speed
  const usedSource = natural ? 'natural' : source
  const stake = bonusState?.bet ?? slot.bet
  const gainTier = gain ? winTier(gain.value,stake) : null
  const image = mode ? bonusArt(mode.id) : scene(game)
  const vertical = mode ? image : scene(game,true)

  useEffect(() => {
    alive.current = true
    audio.current = new GameAudio(game)
    function focus() {
      audio.current?.focus(!document.hidden)
      if (document.hidden) setSeries(false)
    }
    function syncFullscreen() {setFullscreen(Boolean(document.fullscreenElement))}
    document.addEventListener('visibilitychange',focus)
    document.addEventListener('fullscreenchange',syncFullscreen)
    return () => {
      alive.current = false
      audio.current?.destroy()
      audio.current = null
      document.removeEventListener('visibilitychange',focus)
      document.removeEventListener('fullscreenchange',syncFullscreen)
      if (fullscreenOwned.current && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    }
  },[game])
  useEffect(() => {audio.current?.settings(save.settings)},[save.settings])
  useEffect(() => {audio.current?.bonus(soundMode?.id,soundLook)},[soundMode?.id,soundLook])
  useEffect(() => {
    if (!slot.bonus) {setSeries(false);setIntro(false)}
  },[slot.bonus])
  useEffect(() => {if (!busy && slot.grid) setBoardGrid(slot.grid)},[busy,slot.grid])
  useEffect(() => {
    if (!celebration) return
    const animation = window.setTimeout(() => setCelebration(''),1650)
    return () => window.clearTimeout(animation)
  },[celebration])

  useEffect(() => {
    if (!gain?.settled) return
    const id = window.setTimeout(() => setGain(null),2000)
    return () => window.clearTimeout(id)
  },[gain])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        fullscreenOwned.current = false
      } else {
        await document.documentElement.requestFullscreen()
        fullscreenOwned.current = true
      }
    } catch {
      setNotice('Полноэкранный режим недоступен в этом браузере')
    }
  }

  async function spinNow() {
    if (guard.current || intro || dialog || summary) return
    if (natural) {setDialog('bonus');return}
    const previous = slot.bonus ?? null
    guard.current = true
    setRoundBonus(previous)
    setBusy(true)
    setError('')
    setResult(0)
    setGain(null)
    setCelebration('')
    setNotice(mode?.hold ? 'Респин' : 'Барабаны вращаются')
    audio.current?.start()
    if (!mode?.hold) audio.current?.cue('reels')
    try {
      const {value: round} = await play(game,previous)
      if (!alive.current) return
      let payout = 0
      let step = 0
      let hits = 0
      await board.current?.play(round.frames,speed,frame => {
        if (!alive.current) return
        payout += frame.amount
        setResult(payout)
        if (frame.message) setNotice(frame.message)
        if (previous && frame.amount && speed < 4) setGain({value:payout,frame:++step})
        if (frame.phase !== 'hold' || frame.cells.length) audio.current?.cue(frame.phase,frame.phase === 'win' ? hits++ : 0)
      })
      if (!alive.current) return
      const end = round.frames.at(-1)
      if (end) setBoardGrid(end.grid)
      setGain(previous && round.payout && !round.summary ? {value:round.payout,frame:step + 1,settled:true} : null)
      setResult(round.payout)
      setNotice(round.payout ? 'Результат начислен' : 'Вращение завершено')
      if (round.summary) {
        setSeries(false)
        setSummary(round.summary)
        audio.current?.cue('finale')
      } else if (previous && round.bonus) {
        if (round.bonus.retriggers > previous.retriggers) {
          setCelebration('Ещё 2 вращения')
          audio.current?.cue('retrigger')
        } else if (mode?.hold && round.frames.some(frame => frame.cells.length > 0)) {
          setCelebration('Респины восстановлены')
          audio.current?.cue('reset')
        } else if (round.bonus.level > previous.level || round.bonus.multiplier > previous.multiplier) {
          setCelebration(round.bonus.level > previous.level ? `Этап ${round.bonus.level + 1}` : `×${round.bonus.multiplier}`)
          audio.current?.cue('upgrade')
        }
      }
      if (round.trigger && !previous) {
        audio.current?.cue('bonus')
        setDialog('bonus')
      }
    } catch (reason) {
      if (alive.current) {
        setSeries(false)
        setError((reason as Error).message)
        setResult(slot.last)
        setNotice('')
      }
    } finally {
      guard.current = false
      if (alive.current) {setRoundBonus(undefined);setBusy(false)}
    }
  }

  const nextSpin = useEffectEvent(() => {if (!document.hidden) void spinNow()})
  useEffect(() => {
    if (!series || !mode || !bonusState || intro || dialog || summary || busy) return
    const id = window.setTimeout(nextSpin,gain?.settled ? 1550 : speed >= 4 ? 400 : 620 / speed)
    return () => window.clearTimeout(id)
  },[series,mode,bonusState,intro,dialog,summary,busy,speed,gain])

  async function selectBonus(id: string) {
    if (guard.current) return
    guard.current = true
    setBusy(true)
    audio.current?.start()
    try {
      const selected = game.bonuses.find(bonus => bonus.id === id)
      const {save: next} = await openBonus(game,id,usedSource,target)
      if (!alive.current) return
      const grid = next.games[game.id]?.grid
      if (grid) setBoardGrid(grid)
      setDialog(null)
      setSummary(null)
      setIntro(true)
      setResult(0)
      setNotice('')
      setError('')
      if (selected) audio.current?.bonus(selected.id,bonusLook(game,selected))
      audio.current?.cue('bonus')
    } catch (reason) {
      if (alive.current) setError((reason as Error).message)
    } finally {
      guard.current = false
      if (alive.current) setBusy(false)
    }
  }

  function startBonusSeries(automatic: boolean) {
    audio.current?.start()
    setIntro(false)
    setSeries(automatic)
  }

  function dismissSummary() {
    const finished = summary
    setSummary(null)
    if (!finished) return
    void change(data => {
      const persisted = data.games[game.id]?.summary
      if (persisted && persisted.mode === finished.mode && persisted.played === finished.played && persisted.total === finished.total) {
        data.games[game.id].summary = undefined
      }
    })
  }

  function showPanel(panel: Panel) {
    setSeries(false)
    onPanel(panel)
  }

  const columns = boardGrid.length
  const rows = Math.max(...boardGrid.map(column => column.length))
  const filled = mode?.hold ? boardGrid.flat().filter(Boolean).length : 0
  const capacity = columns * rows
  return <div className={`game-page ${save.settings.reduced ? 'reduced-motion' : ''}`}
    data-look={soundLook ?? 'base'} data-testid="game-viewport"
    style={{'--game-accent':game.accent,'--game-ink':game.ink} as CSSProperties}>
    <main className={`game-scene ${mode ? 'bonus-scene' : ''}`}
      style={{'--scene':`url("${image}")`,'--portrait':`url("${vertical}")`} as CSSProperties}>
      <div className="game-world" key={mode?.id ?? game.id} aria-hidden="true"/>
      <div className="scene-ambient" aria-hidden="true">{Array.from({length:8},(_,i) => <i key={i} style={{'--spark':i} as CSSProperties}/>)}</div>
      <header className="game-header">
        <a href="#/" className="game-back" aria-label="Вернуться в каталог"><ArrowLeft size={17}/><span>Каталог</span></a>
        <div className="game-title">
          <p>{game.theme}</p>
          <h1>{game.title}</h1>
        </div>
        <div className="game-header-right">
          <Wallet points={save.balance}/>
          {document.fullscreenEnabled && <button className="icon-btn fullscreen-button" onClick={() => void toggleFullscreen()}
            aria-label={fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}>{fullscreen ? <Minimize size={19}/> : <Maximize size={19}/>}</button>}
          <button className="icon-btn" onClick={() => showPanel('settings')} aria-label="Настройки"><Settings2 size={18}/></button>
        </div>
      </header>
      <section className="game-machine" aria-label="Слот">
        <div className="machine-bar">
          {mode && bonusState ? <div className="bonus-banner" data-testid="bonus-banner">
            <div className="bonus-name"><Sparkles size={16}/><div><span>{bonusState.source === 'practice' ? 'Тренировка' : 'Бонусный раунд'}</span><strong>{mode.title}</strong></div></div>
            <div className="bonus-stats">
              <div><span>{mode.hold ? 'Респины' : 'Ходы'}</span><b data-testid="bonus-turns">{bonusState.left}</b></div>
              <div><span>Серия</span><b>{dollars.format(bonusState.total)}</b></div>
              {mode.hold && <div><span>Монеты</span><b>{filled}/{capacity}</b></div>}
              {bonusState.multiplier > 1 && <div><span>Множитель</span><b>×{bonusState.multiplier}</b></div>}
              {bonusState.level > 0 && <div><span>Этап</span><b>{bonusState.level + 1}</b></div>}
            </div>
          </div> : <div className="base-banner">
            <span><Gem size={15}/> {kindNames[game.kind]}</span>
            <span>{columns} × {game.minRows ? `${game.minRows}–${rows}` : rows}</span>
          </div>}
        </div>
        <div className="reel-stage" style={{'--columns':columns,'--rows':rows} as CSSProperties}>
          <div className="reel-frame">
            <Board game={game} grid={boardGrid} ref={board} look={intro ? undefined : look} held={mode?.hold} marks={bonusState?.marks}/>
            {gain && gainTier && !intro && <div key={gain.frame} className="board-gain win-callout" data-tier={gainTier.id} data-settled={Boolean(gain.settled)} role={gain.settled ? 'status' : undefined}>
              <strong>{gainTier.label}</strong><span>+{dollars.format(gain.value)}</span>
            </div>}
            {celebration && !intro && <div className="board-celebration" role="status"><Sparkles size={20}/>{celebration}</div>}
          </div>
        </div>
      </section>
      <footer className="game-dock">
        <div className="outcome" aria-live="polite">
          <span className="outcome-label">{notice || (mode ? 'Бонусная серия' : 'Последний результат')}</span>
          <strong><Coins size={17}/> {dollars.format(result)}</strong>
        </div>
        <div className="spin-zone">
          <label className="bet-control"><span>СТАВКА</span><select aria-label="Ставка" value={stake} disabled={busy || Boolean(mode) || natural} onChange={event => void setBet(game,+event.target.value)}>{BETS.map(bet => <option key={bet} value={bet}>{dollars.format(bet)}</option>)}</select><ChevronDown size={13}/></label>
          <button className="spin-button" data-testid="spin" onClick={() => void spinNow()} disabled={busy || series || Boolean(summary) || intro}>
            {mode?.hold ? <LockKeyhole size={21}/> : <RotateCw size={23}/>}<span>{natural ? 'Выбрать бонус' : mode?.hold ? 'Респин' : 'Вращать'}</span>
          </button>
          {mode ? <button className="btn bonus-button" onClick={() => {audio.current?.start();setSeries(!series)}}>
            {series ? <Pause size={17}/> : <Play size={17}/>}<span>{series ? 'Пауза' : 'Серия'}</span>
          </button> : <button className="btn bonus-button" disabled={busy} onClick={() => {setError('');setDialog('bonus')}}><Zap size={17}/><span>Бонусы</span></button>}
        </div>
        <div className="control-tools">
          <button className="icon-btn" onClick={() => {setSeries(false);setTab('rules');setDialog('rules')}} aria-label="Правила и выплаты"><Info size={19}/></button>
          <button className="icon-btn" onClick={() => {audio.current?.start();void change(data => {data.settings.muted = !data.settings.muted})}} aria-label={save.settings.muted ? 'Включить звук' : 'Выключить звук'}>{save.settings.muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}</button>
          <button className="icon-btn" onClick={() => {
            if (busy) board.current?.skip()
            else void change(data => {data.settings.speed = data.settings.speed === 1 ? 2 : data.settings.speed === 2 ? 4 : 1})
          }} aria-label={busy ? 'Пропустить анимацию' : 'Изменить скорость'}><FastForward size={17}/>{!busy && speed > 1 && <small>{speed}×</small>}</button>
          <button className="demo-link" onClick={() => showPanel('demo')}>Правила демо</button>
        </div>
        {error && !dialog && <p className="game-error" role="alert">{error}</p>}
      </footer>
    </main>
    {dialog === 'rules' && <Modal title="Правила игры" onClose={() => setDialog(null)}>
      <div className="modal-tabs"><button aria-pressed={tab === 'rules'} onClick={() => setTab('rules')}>Правила</button><button aria-pressed={tab === 'pays'} onClick={() => setTab('pays')}>Таблица выплат</button></div>
      {tab === 'rules' ? <div className="rules-copy">
        <p>{game.description}</p>
        <p>{game.kind === 'lines' ? `${lines(game.rows,game.columns).length} линий слева направо` : game.kind === 'ways' ? 'Все способы соединения на соседних барабанах слева направо' : game.kind === 'cluster' ? 'Кластеры соединяются по вертикали и горизонтали' : 'Совпадения в любых клетках поля'}. Минимум {game.minMatch} символов.</p>
        {game.cascades > 0 && <p>Выигравшие символы исчезают. После заполнения поля выполняется повторная проверка, до {game.cascades} каскадов.</p>}
        <p>Три бонусных символа в одном результате открывают бонус. В серии комбинация добавляет два вращения, до двух раз. В режиме респинов попытки возвращаются по правилам выбранного бонуса.</p>
        {game.bonuses.map(bonus => <p key={bonus.id}><strong>{bonus.title} · {bonus.turns} {bonus.hold ? 'респ.' : 'вращ.'}</strong><br/>{bonus.description}</p>)}
        <p>Максимальная выплата — {number.format(MAX_WIN)} ставок за вращение или бонусную серию. Стоимость открытия указана для каждого режима. В тренировке результаты не начисляются на баланс.</p>
      </div> : <div className="paytable"><p>Базовые выплаты в ставках. Множители, способы и сбор учитываются отдельно.</p><table><thead><tr><th>Символ</th>{Array.from({length:(game.kind === 'lines' || game.kind === 'ways' ? game.columns - game.minMatch + 1 : 6)},(_,i) => <th key={i}>{game.minMatch + i}</th>)}</tr></thead><tbody>{game.pay.map((_,symbol) => <tr key={symbol}><th scope="row"><span className="pay-symbol"><i aria-hidden="true" style={{backgroundImage:`url("${atlas(game)}")`,backgroundPosition:`${(symbol%4)/3*100}% ${Math.floor(symbol/4)/2*100}%`}}/>{game.symbols[symbol]}</span></th>{Array.from({length:(game.kind === 'lines' || game.kind === 'ways' ? game.columns - game.minMatch + 1 : 6)},(_,i) => <td key={i}>{units(game,symbol,game.minMatch+i)/BPS}×</td>)}</tr>)}</tbody></table></div>}
    </Modal>}
    {dialog === 'bonus' && <BonusChooser game={game} natural={natural} source={usedSource} busy={busy} bet={stake}
      target={target} onTarget={setTarget} error={error} onSource={next => {setSource(next);setError('')}}
      onSelect={id => void selectBonus(id)} onClose={() => {if (!busy) {setDialog(null);setError('')}}}/>}
    {intro && mode && bonusState && <BonusIntro game={game} mode={mode} state={bonusState} onStart={startBonusSeries} onClose={() => setIntro(false)}/>}
    {summary && finaleMode && !dialog && <BonusFinale mode={finaleMode} summary={summary} onClose={dismissSummary}/>}
  </div>
}
