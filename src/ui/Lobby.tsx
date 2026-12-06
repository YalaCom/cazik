import { useRef, useState, type CSSProperties } from 'react'
import { ArrowDownRight, ArrowRight, ChevronLeft, ChevronRight, CircleHelp, Dice5, Flame, Gamepad2, Grid2X2, Heart, History, Layers3, MoveHorizontal, Play, Search, Settings2, ShieldCheck, Sparkles, X, Zap } from 'lucide-react'
import { change, type Save } from '../engine/session'
import type { Game, PayKind } from '../engine/types'
import { games, kindNames } from '../games/catalog'
import { cover, hero } from './assets'
import { Brand, Wallet } from './common'

type View = 'all' | 'favorites'
export type Panel = 'history' | 'settings' | 'demo'
const featured = [games[0],games[19],games[1]]
const filters = [
  {id: 'all', label: 'Все игры', icon: Grid2X2},
  {id: 'anywhere', label: 'По всему полю', icon: Sparkles},
  {id: 'cluster', label: 'Кластеры', icon: Layers3},
  {id: 'lines', label: 'Линии', icon: MoveHorizontal},
  {id: 'ways', label: 'Способы', icon: Zap},
  {id: 'hold', label: 'Hold & Spin', icon: Dice5},
] as const

export default function Lobby({save,onPanel}: {save: Save; onPanel: (panel: Panel) => void}) {
  const [view,setView] = useState<View>('all')
  const [selected,setSelected] = useState(0)
  const [filter,setFilter] = useState<(typeof filters)[number]['id']>('all')
  const [query,setQuery] = useState('')
  const section = useRef<HTMLElement>(null)
  const current = featured[selected]
  const term = query.trim().toLocaleLowerCase()
  const results = games.filter(game => (view === 'all' || save.favorites.includes(game.id))
    && (filter === 'all' || (filter === 'hold' ? game.bonuses.some(bonus => bonus.hold) : game.kind === filter as PayKind))
    && (!term || `${game.title} ${game.theme}`.toLocaleLowerCase().includes(term)))
  const go = (next: View) => {setView(next);setFilter('all');setQuery('')}
  const jump = () => section.current?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  return <div className="lobby">
    <aside className="sidebar">
      <Brand/>
      <nav className="site-nav" aria-label="Главная навигация">
        <div className="nav-label">ИГРОВАЯ</div>
        <button className={view === 'all' ? 'nav-active' : ''} onClick={() => go('all')}><Gamepad2 size={19}/> Лобби</button>
        <button className={view === 'favorites' ? 'nav-active' : ''} onClick={() => go('favorites')}><Heart size={18}/> Избранное {save.favorites.length > 0 && <span className="nav-count">{save.favorites.length}</span>}</button>
        <button onClick={() => onPanel('history')}><History size={18}/> История</button>
        <div className="nav-label secondary">БОЛЬШЕ</div>
        <button onClick={() => onPanel('settings')}><Settings2 size={18}/> Настройки</button>
        <button onClick={() => onPanel('demo')}><CircleHelp size={18}/> Правила демо</button>
      </nav>
      <button className="sidebar-demo" onClick={() => onPanel('demo')}><ShieldCheck size={19}/><span><strong>Демо-режим</strong><small>Виртуальные очки</small></span><ArrowDownRight size={14}/></button>
    </aside>
    <div className="lobby-body">
      <header className="topbar">
        <div className="mobile-brand"><Brand/></div>
        <div className="crumb"><span className="active-dot"/> Игровой зал</div>
        <div className="header-controls">
          <label className="search-field"><Search size={17}/><input aria-label="Поиск игр" placeholder="Поиск игр" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={15}/></button>}</label>
          <Wallet points={save.balance}/>
          <button className="icon-btn header-settings" onClick={() => onPanel('settings')} aria-label="Настройки"><Settings2 size={18}/></button>
        </div>
      </header>
      <main className="lobby-main">
        {view === 'all' && !term && <section className={`hero ${selected === 0 ? 'hero-titan' : ''}`} aria-label="Избранные игры" style={{'--hero-image':`url("${selected === 0 ? hero : cover(current)}")`} as CSSProperties}>
          <div className="hero-art" key={current.id}/>
          <div className="hero-copy">
            <div className="hero-label"><span/><Flame size={14}/> В ЦЕНТРЕ ВНИМАНИЯ</div>
            <h1>{selected === 0 ? <>WRATH OF<br/><em>TITANS</em></> : current.title.toUpperCase()}</h1>
            <p>{selected === 0 ? 'Гнев небес, каскады символов и два бонусных пути. Готовы бросить вызов титанам?' : current.description}</p>
            <div className="hero-actions"><a className="btn primary" href={`#/game/${current.id}`}><Play size={16} fill="currentColor"/> Играть</a><button className="btn ghost" onClick={jump}>Все игры <ArrowRight size={17}/></button></div>
          </div>
          <div className="hero-nav"><div className="hero-dots">{featured.map((game,index) => <button key={game.id} aria-label={game.title} aria-pressed={selected === index} onClick={() => setSelected(index)}/>)}</div><button className="icon-btn" aria-label="Предыдущая игра" onClick={() => setSelected((selected+featured.length-1)%featured.length)}><ChevronLeft size={18}/></button><button className="icon-btn" aria-label="Следующая игра" onClick={() => setSelected((selected+1)%featured.length)}><ChevronRight size={18}/></button></div>
        </section>}
        <section className="collection" ref={section}>
          <div className="collection-heading"><div><div className="section-kicker"><span/> FITNAEB ORIGINALS</div><h2>{view === 'favorites' ? 'Избранное' : 'Каталог игр'}</h2></div><span className="results-count">{results.length} {results.length === 1 ? 'игра' : results.length > 1 && results.length < 5 ? 'игры' : 'игр'}</span></div>
          <div className="filters" aria-label="Фильтр механик">{filters.map(({id,label,icon: Icon}) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}><Icon size={16}/>{label}</button>)}</div>
          <div className="cards">{results.map((game,index) => <GameCard key={game.id} game={game} favorite={save.favorites.includes(game.id)} eager={index < 5}/>)}</div>
          {!results.length && <div className="no-results"><Search size={28}/><strong>{view === 'favorites' && !save.favorites.length ? 'Пока нет избранных игр' : 'Игры не найдены'}</strong><p>{view === 'favorites' && !save.favorites.length ? 'Добавьте игру в избранное с помощью сердца на её обложке.' : 'Попробуйте другое название или смените фильтр.'}</p><button className="btn quiet" onClick={() => go('all')}>Весь каталог</button></div>}
        </section>
        <footer className="lobby-footer"><Brand/><p>Игровой симулятор с виртуальными очками.</p><button onClick={() => onPanel('demo')}>Правила демо <ArrowRight size={15}/></button></footer>
      </main>
    </div>
  </div>
}

function GameCard({game,favorite,eager}: {game:Game; favorite:boolean; eager:boolean}) {
  const toggle = () => void change(save => {
    save.favorites = save.favorites.includes(game.id) ? save.favorites.filter(item => item !== game.id) : [...save.favorites,game.id]
  })
  return <article className="game-card" style={{'--card-accent':game.accent} as CSSProperties}>
    <a className="card-link" href={`#/game/${game.id}`} aria-label={`Играть в ${game.title}`}>
      <img src={cover(game)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width="360" height="360"/>
      <div className="card-caption"><h3>{game.title}</h3><span>{kindNames[game.kind]}</span></div>
      <span className="card-play"><Play size={19} fill="currentColor"/></span>
    </a>
    <button className="favorite-btn" aria-label={`${favorite ? 'Убрать из избранного' : 'В избранное'} — ${game.title}`} aria-pressed={favorite} onClick={toggle}><Heart size={17} fill={favorite ? 'currentColor' : 'none'}/></button>
  </article>
}
