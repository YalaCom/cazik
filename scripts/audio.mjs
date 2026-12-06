import { mkdir, readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'

const names = [...(await readFile('src/games/catalog.ts','utf8')).matchAll(/id: '([^']+)', title:/g)].map(match=>match[1])
const output = 'public/audio'
await mkdir(output,{recursive:true})
const rate = 22050
const tau = Math.PI*2
const scales = [[0,2,3,7,10],[0,2,4,7,9],[0,3,5,7,10],[0,2,5,7,9],[0,1,5,7,8],[0,2,4,7,9],[0,1,3,7,8],[0,3,5,7,10]]
const themes = [
  [43,74,0,0],[64,116,1,2],[47,90,2,1],[45,68,3,3],[46,83,4,2],
  [48,87,5,1],[41,118,6,3],[40,78,7,0],[39,97,0,2],[50,66,4,3],
  [45,103,2,1],[36,82,6,0],[50,110,1,2],[38,70,3,3],[49,85,5,1],
  [52,65,3,2],[57,124,1,2],[42,92,7,0],[47,81,4,3],[55,76,1,0],
]

function wav(samples) {
  const b = Buffer.alloc(samples.length*2+44)
  b.write('RIFF',0); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
  b.writeUInt32LE(rate,24); b.writeUInt32LE(rate*2,28); b.writeUInt16LE(2,32); b.writeUInt16LE(16,34)
  b.write('data',36); b.writeUInt32LE(samples.length*2,40)
  samples.forEach((v,i)=>b.writeInt16LE(Math.round(Math.min(.97,Math.max(-.97,v))*32767),44+i*2))
  return b
}
function encode(samples,name) {
  const result = spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','wav','-i','pipe:0','-c:a','libvorbis','-q:a','2',path.join(output,name+'.ogg')],{input:wav(samples)})
  if (result.status !== 0) throw Error(`ffmpeg failed in ${tmpdir()}: ${result.stderr}`)
}
function note(out,start,length,midi,amp,timbre) {
  const frequency = 440*2**((midi-69)/12)
  for (let i=0;i<Math.floor(length*rate);i++) {
    const t=i/rate
    const a=frequency*t*tau
    const envelope = Math.min(1,t/.038)*Math.min(1,(length-t)/.10)*Math.exp(-t*(timbre===3?.43:1.55))
    const sample = timbre===0 ? Math.sin(a)+.21*Math.sin(a*2)+.08*Math.sin(a*3.01)
      : timbre===1 ? Math.sin(a+1.2*Math.sin(a*2)*Math.exp(-3*t))+.1*Math.sin(a*.5)
      : timbre===2 ? Math.sin(a)+.30*Math.sin(a*2.99)*Math.exp(-4*t)+.18*Math.sin(a*4.02)
      : Math.sin(a+.3*Math.sin(t*7))+.13*Math.cos(a*1.999)
    out[(i+Math.round(start*rate))%out.length] += amp*envelope*sample
  }
}
function percuss(out,start,length,f,amp) {
  let bits=1238923
  for (let i=0;i<Math.floor(length*rate);i++) {
    bits=(Math.imul(bits,1664525)+1013904223)|0
    const t=i/rate
    const noise=(bits/2147483648)*.16
    out[(i+Math.round(start*rate))%out.length] += amp*(noise+Math.sin(tau*(f*t+17*(1-Math.exp(-7*t)))))*Math.min(1,t/.012)*Math.exp(-t*14)*Math.min(1,(length-t)/.04)
  }
}
for (const [i,name] of names.entries()) {
  const [root,bpm,scaleIndex,timbre] = themes[i]
  const beat=60/bpm
  const samples=new Float32Array(Math.round(32*beat*rate))
  const scale=scales[scaleIndex]
  const progression=[0,(i%3)+1,3,(i%2)+1]
  const steps=[0,3,1,4,2,1,3,2]
  for (let bar=0;bar<8;bar++) {
    const base=bar*4*beat
    const degree=progression[bar%progression.length]
    note(samples,base,3.8*beat,root+scale[degree],.074,timbre)
    note(samples,base,3.8*beat,root+scale[(degree+2)%5]+12,.028,3)
    const perBar=i%3===0 ? 5 : 4
    for (let step=0;step<perBar;step++) {
      const current=steps[(bar+step*(i%3+1)+i)%8]
      const raised=scale[(current+degree)%5]
      note(samples,base+step*(4/perBar)*beat,.68*beat,root+12+raised+(step%3===0?12:0),.052,timbre)
    }
    percuss(samples,base,.26,46+i,.033)
    if (i%2===0) percuss(samples,base+2.5*beat,.15,64+i,.021)
  }
  encode(samples,name)

  const events=new Float32Array(Math.round(4.5*rate))
  const key=root+25
  const cue=[[0,[0,3,5],.14],[.6,[7,12],.19],[1.2,[0,4,7,12],.24],[1.8,[0,-3],.09],[2.4,[0,7],.14],[3,[0,7,12],.21],[3.6,[0,4,7,12,16,19],.32]]
  for (const [start,intervals,length] of cue) {
    intervals.forEach((interval,j)=> note(events,start+j*.067,length,key+interval,.18,timbre))
    if (start===0 || start===1.8 || start===2.4) percuss(events,start,.18,29+i,.15)
  }
  encode(events,name+'-events')
}
console.log(`Rendered ${names.length} independent loops and event sprites.`)
