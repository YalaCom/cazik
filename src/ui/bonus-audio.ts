import type { BonusLook } from './bonus-presentation'

type Instrument = OscillatorType
type Arrangement = {
  bpm: number; bass: number[]; melody: number[]; chords: number[][]; lead: Instrument; pad: Instrument
}

const arrangements: Record<BonusLook,Arrangement> = {
  storm: {bpm:108,bass:[0,0,3,-2],melody:[0,7,10,12,10,7,3,7],chords:[[0,7,15],[0,7,14],[3,10,17],[-2,5,12]],lead:'triangle',pad:'sawtooth'},
  prism: {bpm:126,bass:[0,5,3,7],melody:[0,7,12,16,19,16,12,7],chords:[[0,7,16],[5,12,21],[3,10,19],[7,14,23]],lead:'sine',pad:'triangle'},
  forge: {bpm:98,bass:[0,-2,-5,-2],melody:[0,0,7,12,3,10,5,7],chords:[[0,7,15],[-2,5,12],[-5,2,10],[-2,5,14]],lead:'triangle',pad:'triangle'},
  relic: {bpm:86,bass:[0,1,-2,0],melody:[0,1,7,5,8,7,3,1],chords:[[0,7,15],[1,8,17],[-2,5,13],[0,7,12]],lead:'triangle',pad:'sine'},
  tidal: {bpm:92,bass:[0,5,3,-2],melody:[0,7,10,15,12,10,7,5],chords:[[0,7,15],[5,12,19],[3,10,17],[-2,5,14]],lead:'sine',pad:'sine'},
}

export function pitch(note: number) {
  return 440 * 2 ** ((note - 69) / 12)
}

export function strike(context: AudioContext, bus: AudioNode, at: number, midi: number, length: number, level: number,
  instrument: Instrument = 'triangle', slide = 0, attack = .012) {
  const voice = context.createOscillator()
  const envelope = context.createGain()
  voice.type = instrument
  voice.frequency.setValueAtTime(pitch(midi),at)
  if (slide) voice.frequency.exponentialRampToValueAtTime(pitch(midi + slide),at + length)
  envelope.gain.setValueAtTime(.0001,at)
  envelope.gain.exponentialRampToValueAtTime(level,at + Math.min(attack,length / 2))
  envelope.gain.exponentialRampToValueAtTime(.0001,at + length)
  voice.connect(envelope).connect(bus)
  voice.onended = () => {voice.disconnect();envelope.disconnect()}
  voice.start(at)
  voice.stop(at + length + .01)
}

export class BonusAudio {
  private timer?: number
  private next = 0
  private step = 0
  private bus: GainNode
  private filter: BiquadFilterNode
  private style: Arrangement
  private root: number

  constructor(private context: AudioContext, output: AudioNode, style: BonusLook, seed: string) {
    this.style = arrangements[style]
    this.root = 41 + Array.from(seed).reduce((sum,c) => sum + c.charCodeAt(0),0) % 8
    this.bus = context.createGain()
    this.bus.gain.value = 0
    this.filter = context.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = style === 'storm' ? 960 : 2400
    this.filter.connect(this.bus).connect(output)
  }

  volume(value: number) {
    this.bus.gain.setTargetAtTime(value,this.context.currentTime,.11)
  }

  start() {
    if (this.timer !== undefined) return
    this.next = this.context.currentTime + .045
    this.timer = window.setInterval(() => this.schedule(),55)
    this.schedule()
  }

  private schedule() {
    const {context,style,root,filter} = this
    if (context.state !== 'running') return
    const eighth = 30 / style.bpm
    if (this.next < context.currentTime) this.next = context.currentTime + .015
    while (this.next < context.currentTime + .18) {
      const beat = this.step % 8
      const bar = Math.floor(this.step / 8) % style.bass.length
      const key = root + style.bass[bar]
      const at = this.next
      if (beat === 0) {
        for (const note of style.chords[bar]) strike(context,filter,at,root + 12 + note,eighth * 8,.072,style.pad,0,.24)
      }
      if (beat === 0 || beat === 4 || beat === 6) strike(context,filter,at,key,eighth * 1.8,.22,'triangle')
      if (beat === 2 || beat === 6) strike(context,filter,at,28,.12,.19,'sine',-14)
      if (beat % 2 === 0 || bar % 2 === 1) strike(context,filter,at,key + 24 + style.melody[beat],eighth * 1.7,.094,style.lead)
      this.step++
      this.next += eighth
    }
  }

  stop() {
    if (this.timer !== undefined) window.clearInterval(this.timer)
    this.timer = undefined
    this.volume(0)
    window.setTimeout(() => {this.filter.disconnect();this.bus.disconnect()},360)
  }
}
