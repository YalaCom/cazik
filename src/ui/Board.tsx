import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from 'react'
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { key, positions } from '../engine/pays'
import { CASH, SCATTER, WILD, type Frame, type Game, type Grid } from '../engine/types'
import { atlas } from './assets'

export type BoardHandle = { play: (frames: Frame[], speed: number, onFrame: (frame: Frame) => void) => Promise<void>; skip: () => void }
const size = 128
const neutral = 0x221a2b

function textStyle(fill: string, fontSize = 14) {
  return {fontFamily:'Manrope, sans-serif',fontWeight:'800' as const,fontSize,fill,stroke:{color:'#140f19',width:4}}
}

function timing(phase: Frame['phase']) {
  switch (phase) {
    case 'land': return .62
    case 'win': return .56
    case 'drop': return .39
    case 'hold': return .42
    default: return .43
  }
}

export const Board = forwardRef<BoardHandle,{game: Game; grid: Grid}>(function Board({game,grid},ref) {
  const host = useRef<HTMLDivElement>(null)
  const initial = useRef(grid)
  const app = useRef<Application | null>(null)
  const art = useRef<Texture[]>([])
  const stage = useRef<Container | null>(null)
  const animation = useRef<gsap.core.Timeline | null>(null)
  const motion = useRef<gsap.core.Tween[]>([])
  const complete = useRef<(() => void) | null>(null)
  const last = useRef<Frame>({grid,phase:'land',cells:[],amount:0,message:''})
  const [present,setPresent] = useState(last.current)
  const [ready,setReady] = useState(false)
  const [canvas,setCanvas] = useState(false)
  const render = useRef(() => app.current?.render()).current

  function paint(frame: Frame, speed = 0) {
    const previous = last.current.grid
    last.current = frame
    setPresent(frame)
    const player = app.current
    const layer = stage.current
    const mount = host.current
    if (!player || !layer || !mount || !art.current.length) return
    motion.current.forEach(tween => tween.kill())
    motion.current = []
    layer.removeChildren().forEach(child => child.destroy({children:true}))
    const columns = frame.grid.length
    const rows = Math.max(...frame.grid.map(column => column.length))
    const width = Math.max(100,mount.clientWidth)
    const height = Math.max(100,mount.clientHeight)
    player.renderer.resize(width,height)
    const cell = Math.min((width-10)/columns,(height-10)/rows)
    const x0 = (width-columns*cell)/2
    const y0 = (height-rows*cell)/2
    const highlighted = new Set(frame.cells.map(key))
    const clipping = new Graphics().rect(x0,y0,columns*cell,rows*cell).fill(0xffffff)
    const tiles = new Container({mask:clipping})
    const linkedSymbols = new Container({mask:clipping})
    layer.addChild(clipping,tiles,linkedSymbols)
    const groups = new Map<number, [number,number][]>()
    for (const [x,y] of positions(frame.grid)) {
      const link = frame.grid[x][y]?.linked
      if (link === undefined) continue
      const group = groups.get(link) ?? []
      group.push([x,y])
      groups.set(link,group)
    }
    const stroke = parseInt(game.accent.slice(1),16)
    for (const [x,y] of positions(frame.grid)) {
      const current = frame.grid[x][y]
      const coord = key([x,y])
      const win = highlighted.has(coord)
      const charge = frame.marks?.[coord]
      const cx = x0 + x * cell
      const cy = y0 + (y + (rows-frame.grid[x].length)/2) * cell
      const tile = new Container({x:cx,y:cy})
      const box = new Graphics().roundRect(1.5,1.5,cell-3,cell-3,Math.max(4,cell*.095)).fill({color:win ? stroke : neutral,alpha:win ? .30 : .75})
        .stroke({color:win || charge ? stroke : 0xffffff,width:win ? 2 : 1,alpha:win ? .98 : charge ? .55 : .13})
      tile.addChild(box)
      if (current) {
        const texture = art.current[current.id]
        const group = current.linked !== undefined ? groups.get(current.linked) : undefined
        if (group && group.length > 1) {
          const left = Math.min(...group.map(([a])=>a)), right = Math.max(...group.map(([a])=>a))
          const top = Math.min(...group.map(([,b])=>b)), bottom = Math.max(...group.map(([,b])=>b))
          const w = right-left+1, h = bottom-top+1
          if (w*h === group.length) {
            if (current.anchor) {
              const joint = new Sprite({texture,anchor:.5,x:x0+(left+w/2)*cell,y:y0+(top+h/2)*cell,width:cell*.94*Math.max(w,h),height:cell*.94*Math.max(w,h)})
              const border = new Graphics().roundRect(x0+left*cell+3,y0+top*cell+3,w*cell-6,h*cell-6,cell*.12).stroke({color:stroke,width:2,alpha:.66})
              if (w !== h) {joint.width=cell*1.08;joint.height=cell*1.08}
              linkedSymbols.addChild(border,joint)
              if (speed) motion.current.push(gsap.from(joint,{alpha:.3,duration:.25/speed,ease:'power2.out'}))
            }
            tiles.addChild(tile)
            continue
          }
        }
        const icon = new Sprite({texture,anchor:.5,x:cell/2,y:cell/2,width:cell*.92,height:cell*.92})
        if (current.linked && !current.anchor) icon.alpha = .75
        tile.addChild(icon)
        const label = current.id === CASH ? `${(current.value ?? 0)/1000}×` : current.id === WILD ? (current.value ? `×${current.value}` : 'WILD') : current.id === SCATTER ? 'BONUS' : current.value ? `×${current.value}` : ''
        if (label) {
          const caption = new Text({text:label,style:textStyle(game.accent,Math.max(8,cell*.17)),anchor:.5,x:cell/2,y:cell*.82})
          tile.addChild(caption)
        }
        if (charge && charge > 1) {
          tile.addChild(new Text({text:`×${charge}`,style:textStyle('#f5dbad',Math.max(8,cell*.14)),anchor:1,x:cell-3,y:cell*.23}))
        }
        if (speed && (frame.phase === 'land' || frame.phase === 'drop')) {
          const landing = frame.phase === 'land'
          const distance = landing ? cell * rows : cell * .93
          const duration = (landing ? .38 : .24)/speed
          const delay = x*.031/speed
          motion.current.push(gsap.from(icon,{y:icon.y-distance,alpha:landing ? .35 : .15,duration,delay,ease:landing ? 'power2.inOut' : 'bounce.out'}))
          const previousCell = previous[x]?.[y]
          if (landing && previousCell) {
            const outgoing = new Sprite({texture:art.current[previousCell.id],anchor:.5,x:cell/2,y:cell/2,width:cell*.92,height:cell*.92})
            tile.addChild(outgoing)
            motion.current.push(gsap.to(outgoing,{y:outgoing.y+distance,alpha:0,duration,delay,ease:'power2.inOut'}))
          }
        }
        if (speed && win) {
          motion.current.push(gsap.fromTo(icon.scale,{x:icon.scale.x*.72,y:icon.scale.y*.72},{x:icon.scale.x,y:icon.scale.y,duration:.30/speed,ease:'back.out(2)'}))
          motion.current.push(gsap.from(box,{alpha:.28,duration:.3/speed,ease:'power2.out'}))
          if (frame.phase === 'win') for (let i=0;i<4;i++) {
            const angle = i*Math.PI/2 + Math.PI/4
            const spark = new Graphics().circle(cell/2,cell/2,Math.max(1.2,cell*.025)).fill(stroke)
            tile.addChild(spark)
            motion.current.push(gsap.to(spark,{x:Math.cos(angle)*cell*.52,y:Math.sin(angle)*cell*.52,alpha:0,duration:.42/speed,ease:'power3.out'}))
          }
        }
      }
      tiles.addChild(tile)
    }
    player.render()
  }

  useEffect(() => {
    let dead = false
    const instance = new Application()
    let initialized = false
    const resize = new ResizeObserver(() => paint(last.current))
    const mount = host.current!
    const url = atlas(game)
    const fallback = setTimeout(() => { if (!dead) setReady(true) },1600)
    void (async () => {
      try {
        await instance.init({preference:'webgl',backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio,1.6),autoDensity:true,autoStart:false,powerPreference:'low-power'})
        initialized = true
        if (dead) {instance.destroy({removeView:true});return}
        mount.appendChild(instance.canvas)
        instance.canvas.setAttribute('aria-hidden','true')
        app.current = instance
        const base = await Assets.load<Texture>(url)
        if (dead) return
        art.current = Array.from({length:12},(_,i) => new Texture({source:base.source,frame:new Rectangle(i%4*size,Math.floor(i/4)*size,size,size)}))
        stage.current = new Container()
        instance.stage.addChild(stage.current)
        paint(last.current)
        resize.observe(mount)
        setCanvas(true)
      } catch {
        if (!dead) setCanvas(false)
      } finally {
        if (!dead) setReady(true)
      }
    })()
    return () => {
      dead = true
      clearTimeout(fallback)
      resize.disconnect()
      animation.current?.kill()
      gsap.ticker.remove(render)
      motion.current.forEach(tween => tween.kill())
      complete.current?.()
      if (initialized) instance.destroy({removeView:true},{children:true})
      art.current.forEach(texture => texture.destroy(false))
      if (art.current.length) void Assets.unload(url).catch(() => undefined)

    }
    // A Board instance is keyed by game on navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[game.id])

  useEffect(() => {
    if (initial.current === grid) return
    initial.current = grid
    if (animation.current) return
    paint({grid,phase:'land',cells:[],amount:0,message:''})
  },[grid])

  useImperativeHandle(ref, () => ({
    play(frames,speed,onFrame) {
      if (!frames.length) return Promise.resolve()
      const desktopReduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      const show = (frame: Frame, motionSpeed = 0) => {paint(frame,motionSpeed);onFrame(frame)}
      const end = frames.at(-1)!
      if (speed >= 4 || desktopReduced) {
        show(end)
        return Promise.resolve()
      }
      return new Promise(resolve => {
        let delay = 0
        complete.current = () => {
          animation.current?.kill()
          animation.current = null
          gsap.ticker.remove(render)
          render()
          complete.current = null
          resolve()
        }
        gsap.ticker.add(render)
        const timeline = gsap.timeline({onComplete: () => complete.current?.()})
        for (const frame of frames) {
          timeline.call(() => show(frame,speed),[],delay)
          delay += timing(frame.phase)/speed
        }
        timeline.call(() => undefined,[],delay)
        animation.current = timeline
        timeline.data = () => {show(end);complete.current?.()}
      })
    },
    skip() {
      const finish = animation.current?.data
      if (typeof finish === 'function') finish()
    },
  }))
  return <div className="board-view" role="img" aria-label="Игровое поле" data-phase={present.phase} data-ready={ready} data-renderer={canvas ? 'pixi' : ready ? 'fallback' : 'loading'}>
    <div className="pixi-host" ref={host}/>
    {ready && !canvas && <div className="board-fallback" style={{'--columns':present.grid.length,'--atlas':`url("${atlas(game)}")`} as CSSProperties}>{present.grid.map((column,x) => <div key={x}>{column.map((item,y) => <i key={y} style={item ? {backgroundPosition:`${(item.id%4)/3*100}% ${Math.floor(item.id/4)/2*100}%`} : {backgroundImage:'none'}} />)}</div>)}</div>}
    {!ready && <div className="board-progress" role="status">Загрузка барабанов…</div>}
  </div>
})
