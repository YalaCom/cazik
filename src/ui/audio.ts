import { Howl } from 'howler'
import type { Game, Frame } from '../engine/types'
import type { Settings } from '../engine/session'
import { asset } from './assets'
import { bonusSoundtracks } from './bonus-soundtracks'
import type { BonusLook } from './bonus-presentation'

type Cue = Frame['phase'] | 'reels' | 'bonus' | 'retrigger' | 'upgrade' | 'finale' | 'reset'
const times: Record<string, [number, number]> = { land:[0,480], transform:[600,430], win:[1200,480], drop:[1800,325], hold:[2400,370], collect:[3000,480], bonus:[3600,850] }
const cues: Record<Cue,string> = {
  reels:'drop',land:'land',win:'win',drop:'drop',hold:'hold',transform:'transform',
  collect:'collect',bonus:'bonus',retrigger:'bonus',upgrade:'win',finale:'collect',reset:'hold',
}
const fadeTime = 420

export class GameAudio {
  private music: Howl
  private effects: Howl
  private score?: Howl
  private scoreReady = false
  private fading = new Map<Howl,number>()
  private playing = false
  private musicLevel = 0
  private effectsLevel = 0
  private chapter?: {mode: string; look: BonusLook}
  private foreground = true

  constructor(game: Game) {
    this.music = new Howl({src:[asset(`audio/${game.id}.ogg`)],loop:true,preload:false,volume:0})
    this.effects = new Howl({src:[asset(`audio/${game.id}-events.ogg`)],sprite:times,preload:false,volume:0})
  }

  private volume() { return this.foreground ? this.musicLevel : 0 }

  private mix() {
    this.music.volume(this.scoreReady ? 0 : this.volume())
    this.score?.volume(this.scoreReady ? this.volume() : 0)
    this.effects.volume(this.foreground ? this.effectsLevel * .64 : 0)
    if (!this.volume()) for (const track of this.fading.keys()) track.volume(0)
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
    this.mix()
    this.effects.load()
    this.music.load().play()
    this.startScore()
  }

  bonus(mode?: string, look?: BonusLook) {
    if (this.chapter?.mode === mode) return
    const old = this.score
    this.score = undefined
    this.scoreReady = false
    this.chapter = mode && look ? {mode,look} : undefined
    if (old) {
      old.fade(old.volume() as number,0,fadeTime)
      this.fading.set(old,window.setTimeout(() => {
        old.unload()
        this.fading.delete(old)
      },fadeTime + 40))
    }
    if (this.playing) {
      this.music.fade(this.music.volume() as number,this.volume(),fadeTime)
      this.startScore()
    }
  }

  private startScore() {
    if (!this.chapter) return
    const track = new Howl({
      src:[bonusSoundtracks[this.chapter.look].url],
      format:['mp3'],
      loop:true,
      preload:false,
      volume:0,
      onplay:() => {
        if (this.score !== track || this.scoreReady) return
        this.scoreReady = true
        track.fade(0,this.volume(),fadeTime)
        this.music.fade(this.music.volume() as number,0,fadeTime)
      },
      onloaderror:() => {
        if (this.score !== track) return
        this.score = undefined
        this.scoreReady = false
        track.unload()
        this.mix()
      },
    })
    this.score = track
    track.load().play()
  }

  cue(event: Cue, variation = 0) {
    if (!this.foreground || !this.effectsLevel) return
    const id = this.effects.play(cues[event])
    if (variation) this.effects.rate(1 + Math.min(3,variation) * .105,id)
  }

  destroy() {
    this.score?.unload()
    for (const [track,timer] of this.fading) {window.clearTimeout(timer);track.unload()}
    this.fading.clear()
    this.music.unload()
    this.effects.unload()
  }
}
