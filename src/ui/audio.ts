import { Howl } from 'howler'
import type { Game, Frame } from '../engine/types'
import type { Settings } from '../engine/session'
import { asset } from './assets'

const times: Record<string, [number, number]> = { land:[0,480], transform:[600,430], win:[1200,480], drop:[1800,325], hold:[2400,370], collect:[3000,480], bonus:[3600,850] }

export class GameAudio {
  private music: Howl
  private effects: Howl
  private playing = false

  constructor(game: Game) {
    this.music = new Howl({src:[asset(`audio/${game.id}.ogg`)],loop:true,preload:false,volume:0,html5:false})
    this.effects = new Howl({src:[asset(`audio/${game.id}-events.ogg`)],sprite:times,preload:false,volume:0})
  }

  settings(settings: Settings) {
    this.music.volume(settings.muted ? 0 : settings.music)
    this.effects.volume(settings.muted ? 0 : settings.effects)
  }

  start() {
    if (this.playing) return
    this.playing = true
    this.music.play()
  }

  cue(phase: Frame['phase'] | 'bonus') {this.effects.play(phase)}
  destroy() {this.music.unload();this.effects.unload()}
}
