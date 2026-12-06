import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ChevronDown, Coins, FastForward, Gem, Info, Play, RotateCw, Settings2, ShieldCheck, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react'
import { BETS, previewGrid } from '../engine/round'
import { initialGame, change, openBonus, play, setBet, type Save } from '../engine/session'
import { lines, units } from '../engine/pays'
import { BPS, MAX_WIN, type BonusState, type Game } from '../engine/types'
import { kindNames } from '../games/catalog'
import { atlas, bonusArt, scene } from './assets'
import { Brand, Modal, number, Wallet } from './common'
import { Board, type BoardHandle } from './Board'
import { GameAudio } from './audio'
import type { Panel } from './Lobby'
import './game.css'

export default function GamePage({game,save,onPanel}: {game:Game; save:Save; onPanel:(panel:Panel)=>void}) {
  const slot = save.games[game.id] ?? initialGame()
  const bonusState = slot.bonus
  const mode = game.bonuses.find(bonus => bonus.id === bonusState?.mode)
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
  const board = useRef<BoardHandle>(null)
  const audio = useRef<GameAudio | null>(null)
  const guard = useRef(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    audio.current = new GameAudio(game)
    audio.current.settings(save.settings)
    return () => {alive.current = false; audio.current?.destroy();audio.current = null}
  },[game])
  useEffect(() => {audio.current?.settings(save.settings)},[save.settings])
  const natural = slot.pending != null
  const speed = save.settings.reduced ? 4 : save.settings.speed
  const usedSource = natural ? 'natural' : source
  const stake = bonusState?.bet ?? slot.bet
  const image = mode ? bonusArt(mode.id) : scene(game)
  const vertical = mode ? image : scene(game,true)

  async function spinNow() {
    if (guard.current) return
    if (natural) {setDialog('bonus');return}
    guard.current = true
    setBusy(true)
    setSummary(null)
    setError('')
    setResult(0)
    setNotice(mode?.hold ? 'Респин' : 'Барабаны вращаются')
    audio.current?.start()
    try {
      const {value: round} = await play(game)
      if (!alive.current) return
      let payout = 0
      await board.current?.play(round.frames,speed,frame => {
        if (!alive.current) return
        payout += frame.amount
        setResult(payout)
        if (frame.message) setNotice(frame.message)
        audio.current?.cue(frame.phase)
      })
      if (!alive.current) return
      const end = round.frames.at(-1)
      if (end) setBoardGrid(end.grid)
      setResult(round.payout)
      setNotice(round.payout ? 'Результат начислен' : 'Вращение завершено')
      if (round.summary) setSummary(round.summary)
      if (round.trigger && !bonusState) {
        audio.current?.cue('bonus')
        setDialog('bonus')
      }
    } catch (reason) {
      if (alive.current) {setError((reason as Error).message);setResult(slot.last);setNotice('')}
    } finally {
      guard.current = false
      if (alive.current) setBusy(false)
    }
  }

  async function selectBonus(id: string) {
    if (guard.current) return
    guard.current = true
    setBusy(true)
    try {
      const selected = game.bonuses.find(bonus => bonus.id === id)
      await openBonus(game,id,usedSource,target)
      if (!alive.current) return
      setDialog(null)
      if (selected?.hold) setBoardGrid(Array.from({length:game.columns},()=>Array(game.rows + (id === 'reserve' ? 1 : 0)).fill(null)))
      setSummary(null)
      setResult(0)
      setNotice('Бонус готов к запуску')
      setError('')
      audio.current?.start()
      audio.current?.cue('bonus')
    } catch (reason) {
      if (alive.current) setError((reason as Error).message)
    } finally {
      guard.current = false
      if (alive.current) setBusy(false)
    }
  }

  const pickSymbol = game.feature === 'book' || game.feature === 'royal'
  return <div className={`game-page ${save.settings.reduced ? 'reduced-motion' : ''}`} style={{'--game-accent':game.accent,'--game-ink':game.ink} as CSSProperties}>
    <header className="game-header">
      <a href="#/" className="btn quiet game-back" aria-label="Вернуться в каталог"><ArrowLeft size={17}/><span>Каталог</span></a>
      <Brand/>
      <div className="game-header-right"><Wallet points={save.balance}/><button className="icon-btn" onClick={() => onPanel('settings')} aria-label="Настройки"><Settings2 size={18}/></button></div>
    </header>
    <main className={`game-scene ${mode ? 'bonus-scene' : ''}`} style={{'--scene':`url("${image}")`,'--portrait':`url("${vertical}")`} as CSSProperties}>
      <div className="scene-ambient" aria-hidden="true"><i/><i/><i/></div>
      <div className="game-title">
        <p><ShieldCheck size={14}/> {bonusState?.source === 'practice' ? 'ТРЕНИРОВКА' : game.theme.toUpperCase()}</p>
        <h1>{game.title}</h1>
        {mode && <div className="bonus-banner" data-testid="bonus-banner"><Sparkles size={16}/> <strong>{mode.title}</strong><span>Осталось {bonusState!.left}</span>{bonusState!.multiplier > 1 && <span>×{bonusState!.multiplier}</span>}{bonusState!.level > 0 && <span>Этап {bonusState!.level + 1}</span>}</div>}
      </div>
      <section className="game-machine" aria-label="Слот">
        <div className="machine-bar"><span><Gem size={14}/> {kindNames[game.kind]}</span><span>{game.columns} × {game.minRows ? `${game.minRows}–${game.rows}` : game.rows}</span></div>
        <Board game={game} grid={boardGrid} ref={board}/>
        <div className="outcome" aria-live="polite">
          <span className="outcome-label">{notice || (mode ? 'Бонусная серия' : 'Последний результат')}</span>
          <strong><Coins size={17}/> {number.format(result)}</strong>
          {bonusState && <span className="series-total">Серия {number.format(bonusState.total)}</span>}
        </div>
        <div className="controls">
          <div className="control-tools">
            <button className="icon-btn" onClick={() => {setTab('rules');setDialog('rules')}} aria-label="Правила и выплаты"><Info size={19}/></button>
            <button className="icon-btn" onClick={() => void change(data => {data.settings.muted = !data.settings.muted})} aria-label={save.settings.muted ? 'Включить звук' : 'Выключить звук'}>{save.settings.muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}</button>
            <button className="icon-btn" onClick={() => {
              if (busy) board.current?.skip()
              else void change(data => {data.settings.speed = data.settings.speed === 1 ? 2 : data.settings.speed === 2 ? 4 : 1})
            }} aria-label={busy ? 'Пропустить анимацию' : 'Изменить скорость'}><FastForward size={17}/>{!busy && speed > 1 && <small>{speed}×</small>}</button>
          </div>
          <div className="spin-zone">
            <label className="bet-control"><span>СТАВКА</span><select aria-label="Ставка" value={stake} disabled={busy || Boolean(mode) || natural} onChange={event => void setBet(game,+event.target.value)}>{BETS.map(bet => <option key={bet} value={bet}>{number.format(bet)}</option>)}</select><ChevronDown size={13}/></label>
            <button className="spin-button" data-testid="spin" onClick={() => void spinNow()} disabled={busy}><RotateCw size={23}/><span>{natural ? 'Выбрать бонус' : mode?.hold ? 'Респин' : 'Вращать'}</span></button>
          </div>
          <button className="btn bonus-button" disabled={busy || Boolean(mode)} onClick={() => {setError('');setDialog('bonus')}}><Zap size={17}/> Бонусы</button>
        </div>
        {error && !dialog && <p className="game-error" role="alert">{error}</p>}
      </section>
      <div className="scene-footer"><span>Виртуальные очки</span><button onClick={() => onPanel('demo')}>Правила демо</button></div>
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
    {dialog === 'bonus' && <Modal title={natural ? 'Бонус активирован' : 'Бонусные режимы'} onClose={() => {if (!busy) {setDialog(null);setError('')}}}>
      <div className="bonus-picker">
        {!natural && <div className="modal-tabs"><button aria-pressed={source === 'practice'} onClick={() => {setSource('practice');setError('')}}>Тренировка</button><button aria-pressed={source === 'purchase'} onClick={() => {setSource('purchase');setError('')}}>За очки</button></div>}
        <p>{natural ? 'Выберите режим, чтобы начать серию.' : source === 'practice' ? 'Бесплатный запуск. Результаты не начисляются на баланс.' : 'Цена каждого режима зависит от условной ставки.'}</p>
        <div className="bonus-list">{game.bonuses.map((bonus,index) => <article className="bonus-option" key={bonus.id} style={{'--bonus-art':`url("${bonusArt(bonus.id)}")`} as CSSProperties}>
          <div><h3>{bonus.title}</h3><span>{bonus.turns} {bonus.hold ? 'респ.' : 'вращ.'}{usedSource === 'purchase' ? ` · ${number.format(stake * bonus.cost)} очков` : ''}</span><p>{bonus.description}</p></div>
          {pickSymbol && (!bonus.hold && (game.feature === 'book' || bonus.id === 'coronation')) && <label className="target-select">Символ <select value={target} onChange={event => setTarget(+event.target.value)}>{game.symbols.slice(0,8).map((name,i) => <option value={i} key={i}>{name}</option>)}</select></label>}
          <button className="btn primary" data-testid={`bonus-option-${index}`} disabled={busy} onClick={() => void selectBonus(bonus.id)}><Play size={14} fill="currentColor"/> Открыть</button>
        </article>)}</div>
        {error && <p className="game-error" role="alert">{error}</p>}
      </div>
    </Modal>}
    {summary && !dialog && <Modal title="Бонус завершён" onClose={() => setSummary(null)}><div className="bonus-result"><Sparkles size={28}/><strong>{number.format(summary.total)} очков</strong><p>{summary.source === 'practice' ? 'Результат тренировки' : `Сыграно вращений: ${summary.played}`}</p><button className="btn primary" onClick={() => setSummary(null)}>Продолжить</button></div></Modal>}
  </div>
}
