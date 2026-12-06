import { useEffect, useRef, type ReactNode } from 'react'
import { AudioLines, CircleHelp, Coins, Flame, RotateCcw, Shield, X } from 'lucide-react'
import { change, OPENING_BALANCE, type Save, type Settings } from '../engine/session'
import { findGame } from '../games/catalog'
import { bonusSoundtracks } from './bonus-soundtracks'

export const number = new Intl.NumberFormat('ru-RU')
export const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})

export function Brand() {
  return <a className="brand" href="#/" aria-label="FITNAEB — главная"><span className="brand-mark"><Flame size={24} strokeWidth={2.8} /></span><span>FIT<span>NAEB</span><small>FORMATS OF PLAY</small></span></a>
}

export function Wallet({points}: {points: number}) {
  return <div className="wallet" aria-label={`Демо-баланс ${dollars.format(points)}`}><span className="wallet-icon"><Coins size={18}/></span><span><strong>{dollars.format(points)}</strong><small>демо-доллары</small></span></div>
}

export function Modal({title, onClose, children}: {title: string; onClose: () => void; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className="modal" onCancel={event => {event.preventDefault();onClose()}} onClick={event => {if (event.target === event.currentTarget) onClose()}} aria-label={title}>
    <section className="modal-content">
      <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Закрыть"><X size={20}/></button></div>
      {children}
    </section>
  </dialog>
}

export function SettingsPanel({settings}: {settings: Settings}) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {void change(save => {save.settings[key] = value})}
  return <div className="settings-form">
    <label className="setting-check"><AudioLines size={18}/> Без звука <input type="checkbox" checked={settings.muted} onChange={event => set('muted',event.target.checked)}/></label>
    <label>Музыка <input type="range" min="0" max="1" step=".01" value={settings.music} onChange={event => set('music',+event.target.value)}/></label>
    <label>Эффекты <input type="range" min="0" max="1" step=".01" value={settings.effects} onChange={event => set('effects',+event.target.value)}/></label>
    <label>Скорость <select value={settings.speed} onChange={event => set('speed',+event.target.value)}><option value="1">Обычная</option><option value="2">Быстрая ×2</option><option value="4">Мгновенная</option></select></label>
    <label className="setting-check">Уменьшить движение <input type="checkbox" checked={settings.reduced} onChange={event => set('reduced',event.target.checked)}/></label>
  </div>
}

export function DemoPanel({save}: {save: Save}) {
  return <div className="demo-panel"><div className="info-block"><Shield size={22}/><p>Валюта FITNAEB — виртуальные демо-доллары. Их нельзя купить за реальные деньги, обменять, передать или вывести.</p></div><div className="info-block"><CircleHelp size={22}/><p>Любой бонус можно открыть в тренировке бесплатно. В тренировке результаты отображаются в игре, а баланс остаётся прежним.</p></div><p>Пополнение восстанавливает баланс до {dollars.format(OPENING_BALANCE)}.</p><button className="btn quiet" disabled={save.balance >= OPENING_BALANCE} onClick={() => void change(data => {data.balance = Math.max(data.balance,OPENING_BALANCE)})}><RotateCcw size={17}/> Пополнить демо-баланс</button><details><summary>Музыка бонусов</summary><p>Scott Buckley · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Фрагменты подготовлены для зацикленного воспроизведения.</p><ul>{Object.values(bonusSoundtracks).map(track => <li key={track.title}><a href={track.source} target="_blank" rel="noreferrer">{track.title}</a></li>)}</ul></details></div>
}

export function HistoryPanel({save}: {save: Save}) {
  if (!save.history.length) return <p className="empty-copy">История появится после первого вращения.</p>
  const names = {spin: 'Вращение', purchase: 'Открытие бонуса', bonus: 'Бонусное вращение'}
  return <div className="history-list">{save.history.map((item, index) => <div className="history-row" key={`${item.time}-${index}`}><span><strong>{findGame(item.game)?.title ?? item.game}</strong><small>{names[item.event]} · {new Date(item.time).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})}</small></span><strong className={item.payout >= item.cost ? 'positive' : ''}>{item.payout >= item.cost ? '+' : '−'}{dollars.format(Math.abs(item.payout - item.cost))}</strong></div>)}</div>
}
