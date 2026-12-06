import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Coins, LockKeyhole, Play, RotateCw, Sparkles } from 'lucide-react'
import type { Bonus, BonusState, Game } from '../engine/types'
import { bonusArt } from './assets'
import { dollars, number } from './common'
import { winTier } from './win-tier'

type Source = BonusState['source']
const rounds = (mode: Bonus) => mode.hold ? 'Респины' : 'Вращения'

function Chapter({title,onClose,children,mode}: {
  title: string; onClose: () => void; children: ReactNode; mode?: Bonus
}) {
  const panel = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = panel.current
    element?.showModal()
    return () => {if (element?.open) element.close()}
  },[])
  return <dialog ref={panel} className={`game-chapter ${mode ? 'game-chapter-story' : ''}`}
    style={mode ? {'--chapter-art':`url("${bonusArt(mode.id)}")`} as CSSProperties : undefined}
    aria-label={title} onCancel={event => {event.preventDefault();onClose()}}>
    {children}
  </dialog>
}

export function BonusChooser({game,natural,source,onSource,onSelect,onClose,busy,bet,target,onTarget,error}: {
  game: Game; natural: boolean; source: Source; onSource: (source: 'purchase'|'practice') => void
  onSelect: (id: string) => void; onClose: () => void; busy: boolean; bet: number
  target: number; onTarget: (target: number) => void; error: string
}) {
  return <Chapter title={natural ? 'Бонус активирован' : 'Бонусные режимы'} onClose={onClose}>
    <header className="chapter-nav">
      <button className="chapter-back" onClick={onClose} disabled={busy}><ArrowLeft size={18}/> К игре</button>
      <span>{game.title}</span>
    </header>
    <div className="chapter-selection">
      <header className="chapter-heading">
        <p className="chapter-label"><Sparkles size={15}/>{natural ? 'Бонус активирован' : game.title}</p>
        <h2>Выберите бонус</h2>
      </header>
      {!natural && <div className="chapter-options">
        <div className="modal-tabs chapter-tabs">
          <button aria-pressed={source === 'practice'} onClick={() => onSource('practice')}>Тренировка</button>
          <button aria-pressed={source === 'purchase'} onClick={() => onSource('purchase')}>За демо-доллары</button>
        </div>
        <p>{source === 'practice' ? 'Бесплатный запуск · результаты в серии' : 'Оплата демо-долларами'}</p>
      </div>}
      <div className="chapter-cards" data-count={game.bonuses.length}>
        {game.bonuses.map((mode,index) => <article className="chapter-card" key={mode.id}>
          <div className="chapter-card-art"><img src={bonusArt(mode.id)} alt=""/></div>
          <div className="chapter-card-info">
            <span className="chapter-card-type">{mode.hold ? <LockKeyhole size={15}/> : <RotateCw size={15}/>} {rounds(mode)} <strong>{mode.turns}</strong></span>
            <h3>{mode.title}</h3>
            <p>{mode.description}</p>
            {!mode.hold && (game.feature === 'book' || mode.id === 'coronation') && <label className="chapter-target">
              <span>Расширяющийся символ</span>
              <select value={target} onChange={event => onTarget(+event.target.value)}>
                {game.symbols.slice(0,8).map((name,i) => <option value={i} key={i}>{name}</option>)}
              </select>
            </label>}
            <button className="chapter-action" data-testid={`bonus-option-${index}`} disabled={busy} onClick={() => onSelect(mode.id)}>
              {source === 'purchase' ? `${dollars.format(bet * mode.cost)}` : 'Выбрать'} <ArrowRight size={18}/>
            </button>
          </div>
        </article>)}
      </div>
      {error && <p className="game-error" role="alert">{error}</p>}
    </div>
  </Chapter>
}

export function BonusIntro({game,mode,state,onStart,onClose}: {
  game: Game; mode: Bonus; state: BonusState; onStart: (automatic: boolean) => void; onClose: () => void
}) {
  return <Chapter title="Вступление в бонус" mode={mode} onClose={onClose}>
    <header className="chapter-nav">
      <button className="chapter-back" onClick={onClose}><ArrowLeft size={18}/> К полю</button>
      <span>{game.title}</span>
    </header>
    <section className="episode">
      <p className="chapter-label"><Sparkles size={16}/> {state.source === 'practice' ? 'Тренировка' : 'Бонусный раунд'}</p>
      <h2>{mode.title}</h2>
      <div className="episode-number"><strong>{number.format(state.left)}</strong><span>{rounds(mode)}</span></div>
      <p className="episode-description">{mode.description}</p>
      <div className="episode-actions">
        <button className="chapter-action" onClick={() => onStart(true)}><Play size={16} fill="currentColor"/> Играть серию</button>
        <button className="chapter-back" onClick={() => onStart(false)}>По одному</button>
      </div>
    </section>
  </Chapter>
}

export function BonusFinale({mode,summary,onClose}: {mode: Bonus; summary: BonusState; onClose: () => void}) {
  const tier = winTier(summary.total,summary.bet)
  return <Chapter title="Бонус завершён" mode={mode} onClose={onClose}>
    <section className="episode episode-finale">
      <p className="chapter-label"><Sparkles size={16}/> Бонус завершён</p>
      <h2>{mode.title}</h2>
      {tier && <div className="finale-tier" data-tier={tier.id}>{tier.label}</div>}
      <div className="episode-number episode-total"><strong>{dollars.format(summary.total)}</strong><span><Coins size={16}/> {summary.source === 'practice' ? 'Выигрыш в тренировке' : 'Выигрыш за серию'}</span></div>
      <p className="episode-description">{rounds(mode)} {number.format(summary.played)}</p>
      <div className="episode-actions">
        <button className="chapter-action" onClick={onClose}>Вернуться к игре <ArrowRight size={18}/></button>
      </div>
    </section>
  </Chapter>
}
