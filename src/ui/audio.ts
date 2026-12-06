import { Howl, Howler } from 'howler'
import type { Game, Frame } from '../engine/types'
import type { Settings } from '../engine/session'
import { asset } from './assets'
import { BonusAudio, strike } from './bonus-audio'
import type { BonusLook } from './bonus-presentation'

type Cue = Frame['phase'] | 'reels' | 'bonus' | 'retrigger' | 'upgrade' | 'finale' | 'reset'
const times: Record<string, [number, number]> = { land:[0,480], transform:[600,430], win:[1200,480], drop:[1800,325], hold:[2400,370], collect:[3000,480], bonus:[3600,850] }
const cues: Partial<Record<Cue,{notes: number[]; length: number; interval: number; type?: OscillatorType; slide?: number}>> = {
  reels: {notes:[45,52],length:.29,interval:.045,slide:9,type:'sine'},
  bonus: {notes:[48,55,60,67,72,76],length:.55,interval:.083},
  win: {notes:[65,72,77],length:.26,interval:.062,type:'sine'},
  hold: {notes:[56,68,73],length:.20,interval:.028,type:'sine'},
  transform: {notes:[51,63],length:.24,interval:.05,slide:7,type:'triangle'},
  collect: {notes:[60,64,67,72],length:.31,interval:.06,type:'sine'},
  retrigger: {notes:[60,67,74,79],length:.42,interval:.098},
  reset: {notes:[52,57,64],length:.26,interval:.067},
  upgrade: {notes:[53,60,68,72],length:.41,interval:.083},
  finale: {notes:[48,55,60,64,67,72],length:.74,interval:.128,type:'sine'},
}

export class GameAudio {
  private music: Howl
  private effects: Howl
  private score?: BonusAudio
  private effectBus?: GainNode
  private playing = false
  private musicLevel = 0
  private effectsLevel = 0
  private chapter?: {mode: string; look: BonusLook}
  private root: number
  private foreground = true

  constructor(game: Game) {
    this.root = Array.from(game.id).reduce((sum,char) => sum + char.charCodeAt(0),0) % 6
    this.music = new Howl({src:[asset(`audio/${game.id}.ogg`)],loop:true,preload:false,volume:0,html5:false})
    this.effects = new Howl({src:[asset(`audio/${game.id}-events.ogg`)],sprite:times,preload:false,volume:0})
  }

  private mix() {
    const music = this.foreground ? this.musicLevel : 0
    const effects = this.foreground ? this.effectsLevel : 0
    this.music.volume(this.score ? 0 : music)
    this.effects.volume(effects * .64)
    this.score?.volume(music)
    if (this.effectBus) this.effectBus.gain.setTargetAtTime(effects,this.effectBus.context.currentTime,.025)
  }

  settings(settings: Settings) {
    this.musicLevel = settings.muted ? 0 : settings.music
    this.effectsLevel = settings.muted ? 0 : settings.effects
    this.mix()
  }

  focus(visible: boolean) {
    this.foreground = visible
    this.mix()
  }

  start() {
    if (this.playing) return
    this.playing = true
    if (Howler.ctx) {
      void Howler.ctx.resume().catch(() => undefined)
      this.effectBus = Howler.ctx.createGain()
      this.effectBus.connect(Howler.masterGain)
    }
    this.startScore()
    this.mix()
    this.music.play()
  }

  bonus(mode?: string, look?: BonusLook) {
    if (this.chapter?.mode === mode) return
    const old = this.score
    this.score = undefined
    this.chapter = mode && look ? {mode,look} : undefined
    old?.stop()
    this.startScore()
    if (this.playing) {
      const level = this.score || !this.foreground ? 0 : this.musicLevel
      this.music.fade(this.music.volume() as number,level,340)
    }
  }

  private startScore() {
    if (!this.playing || !this.chapter || !Howler.ctx) return
    this.score = new BonusAudio(Howler.ctx,Howler.masterGain,this.chapter.look,this.chapter.mode)
    this.score.start()
    this.score.volume(this.foreground ? this.musicLevel : 0)
  }

  cue(event: Cue, variation = 0) {
    if (!this.foreground || !this.effectsLevel) return
    const score = cues[event]
    if (score && this.effectBus && Howler.ctx.state === 'running') {
      const now = Howler.ctx.currentTime + .01
      const boost = Math.min(3,variation) * 2
      score.notes.forEach((note,i) => strike(Howler.ctx,this.effectBus!,now + score.interval * i,
        note + this.root + boost,score.length,.21,score.type,score.slide))
    } else if (event in times) this.effects.play(event)
    else if (event === 'finale') this.effects.play('collect')
    else if (event !== 'reels') this.effects.play('bonus')
  }

  destroy() {
    this.score?.stop()
    this.effectBus?.disconnect()
    this.music.unload()
    this.effects.unload()
  }
}
