import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/unbounded'
import './ui/style.css'
import { load } from './engine/session'
import { findGame } from './games/catalog'
import Lobby, {type Panel} from './ui/Lobby'
import { DemoPanel, HistoryPanel, Modal, SettingsPanel } from './ui/common'

const TestLab = import.meta.env.DEV ? lazy(() => import('./ui/TestLab')) : null
const GamePage = lazy(() => import('./ui/GamePage'))
const titles = {history: 'История игры', settings: 'Настройки', demo: 'Демонстрационный режим'}

function App() {
  const [save,setSave] = useState(load)
  const [route,setRoute] = useState(location.hash)
  const [panel,setPanel] = useState<Panel | null>(null)
  useEffect(() => {
    const refresh = () => setSave(load())
    const navigate = () => {setPanel(null);setRoute(location.hash);window.scrollTo(0,0)}
    window.addEventListener('fitnaeb-save',refresh)
    window.addEventListener('storage',refresh)
    window.addEventListener('hashchange',navigate)
    return () => {
      window.removeEventListener('fitnaeb-save',refresh)
      window.removeEventListener('storage',refresh)
      window.removeEventListener('hashchange',navigate)
    }
  },[])
  const game = route.startsWith('#/game/') ? findGame(route.slice(7)) : undefined
  useEffect(() => {document.title = game ? `${game.title} · FITNAEB` : 'FITNAEB — игровые миры'},[game])
  if (route === '#/qa' && TestLab) return <Suspense fallback={<div className="loading">Загрузка…</div>}><TestLab/></Suspense>
  return <>
    {game ? <Suspense fallback={<div className="loading" role="status">Загрузка игры…</div>}><GamePage key={game.id} game={game} save={save} onPanel={setPanel}/></Suspense> : <Lobby save={save} onPanel={setPanel}/>}
    {panel && <Modal title={titles[panel]} onClose={() => setPanel(null)}>
      {panel === 'settings' && <SettingsPanel settings={save.settings}/>}
      {panel === 'history' && <HistoryPanel save={save}/>}
      {panel === 'demo' && <DemoPanel save={save}/>}
    </Modal>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
