import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const config = JSON.parse(await readFile(process.argv[2] ?? 'art-inputs.json','utf8'))
const catalog = await readFile('src/games/catalog.ts','utf8')
const ids = [...catalog.matchAll(/id: '([^']+)', title:/g)].map(match => match[1])
const output = 'public/art'
await mkdir(output,{recursive:true})

function art(name) {return path.join(output,name + '.webp')}

async function partition(file,columns,rows) {
  const {width,height} = await sharp(file).metadata()
  return Promise.all(Array.from({length:columns*rows},(_,i) => {
    const x = i%columns
    const y = Math.floor(i/columns)
    const left = Math.round(x*width/columns)
    const top = Math.round(y*height/rows)
    return sharp(file).extract({left,top,width:Math.round((x+1)*width/columns)-left,height:Math.round((y+1)*height/rows)-top}).png().toBuffer()
  }))
}

async function cutSymbol(buffer) {
  const {data,info} = await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const {width,height} = info
  const area = width*height
  const visited = new Uint8Array(area)
  const queue = []
  const enqueue = (x,y) => {
    const index = y*width+x
    if (visited[index]) return
    const i = index*3
    if (Math.max(data[i],data[i+1],data[i+2]) > 33) return
    visited[index] = 1
    queue.push(index)
  }
  for (let x=0;x<width;x++) {enqueue(x,0);enqueue(x,height-1)}
  for (let y=0;y<height;y++) {enqueue(0,y);enqueue(width-1,y)}
  for (let k=0;k<queue.length;k++) {
    const x = queue[k]%width
    const y = Math.floor(queue[k]/width)
    if (x>0) enqueue(x-1,y)
    if (x+1<width) enqueue(x+1,y)
    if (y>0) enqueue(x,y-1)
    if (y+1<height) enqueue(x,y+1)
  }

  const rgba = Buffer.alloc(area*4)
  for (let i=0;i<area;i++) {
    if (visited[i]) continue
    const r = data[i*3], g = data[i*3+1], b = data[i*3+2]
    const x = i%width
    const high = Math.max(r,g,b)
    const edge = (x>0 && visited[i-1]) || (x+1<width && visited[i+1]) || visited[i-width] || visited[i+width]
    rgba[i*4] = r
    rgba[i*4+1] = g
    rgba[i*4+2] = b
    rgba[i*4+3] = edge ? Math.min(255,Math.round((high-33)*255/95)) : 255
  }

  const labeled = new Uint8Array(area)
  const components = []
  for (let origin=0;origin<area;origin++) {
    if (labeled[origin] || !rgba[origin*4+3]) continue
    const pixels = [origin]
    labeled[origin] = 1
    let x0=width,x1=0,y0=height,y1=0
    for (let j=0;j<pixels.length;j++) {
      const index=pixels[j]
      const x=index%width, y=Math.floor(index/width)
      x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y)
      const sides = [x>0 ? index-1 : -1,x+1<width ? index+1 : -1,index-width,index+width]
      for (const n of sides) if (n>=0 && n<area && !labeled[n] && rgba[n*4+3]) {
        labeled[n]=1
        pixels.push(n)
      }
    }
    components.push({pixels,x0,x1,y0,y1})
  }
  components.sort((a,b)=>b.pixels.length-a.pixels.length)
  const main=components[0]
  if (!main) throw Error('Empty sprite')
  const margin=7
  let minX=main.x0,maxX=main.x1,minY=main.y0,maxY=main.y1
  for (const part of components.slice(1)) {
    const within = part.x0>=main.x0-margin && part.x1<=main.x1+margin && part.y0>=main.y0-margin && part.y1<=main.y1+margin
    if (within) {
      minX=Math.min(minX,part.x0); maxX=Math.max(maxX,part.x1); minY=Math.min(minY,part.y0); maxY=Math.max(maxY,part.y1)
    } else for (const pixel of part.pixels) rgba[pixel*4+3]=0
  }
  if (maxX <= minX || maxY <= minY) throw Error('Empty sprite')
  const crop = await sharp(rgba,{raw:{width,height,channels:4}}).extract({left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1}).resize(113,113,{fit:'contain',background:'#00000000'}).png().toBuffer()
  return crop
}

const maps = [
  [4,5,6,7,11,9], [0,1,2,3,7,9], [8,6,1,5,9,0], [0,2,8,9,4,11], [3,1,6,11,9,5],
  [1,2,4,8,9,6], [0,2,5,6,9,11], [2,4,5,6,7,11], [0,1,3,5,6,7], [4,11,9,5,6,7],
  [0,1,6,4,9,11], [0,4,5,6,7,11], [0,1,2,4,6,9], [0,2,3,4,6,7], [0,1,3,4,6,11],
  [0,1,2,5,6,7], [0,1,2,5,6,7], [0,1,2,5,6,9], [0,1,2,5,6,9], [0,1,2,5,7,11],
]

const bonusIds = [
  ['storm','fury','candy-charge','reactor','sticky','walking','fishing','dive','eternal','shifting'],
  ['dragon','rewrite','cache','gods','vault','reserve','reveal','portals','temple','embers'],
  ['wildfire','express','singularity','planets','oath','samurai','frost','thaw','merge','plunder'],
  ['chests','arc-fire','arc-ice','arc-storm','coronation','treasury','prism'],
]

const [covers, themed, supplement, scenes] = await Promise.all([
  partition(config.covers,5,4),
  Promise.all(config.themed.map(file => partition(file,6,5))).then(groups => Promise.all(groups.flat().map(cutSymbol))),
  Promise.all(config.supplement.map(file => partition(file,6,5))).then(groups => Promise.all(groups.flat().map(cutSymbol))),
  Promise.all(config.scenes.map(file => partition(file,2,5))).then(groups => groups.flat()),
])
await sharp(config.hero).resize({width:1550,withoutEnlargement:true}).webp({quality:87}).toFile(art('titan-hero'))

for (const [i,id] of ids.entries()) {
  await Promise.all([
    sharp(covers[i]).resize(352,352,{fit:'cover'}).webp({quality:86}).toFile(art(id)),
    sharp(scenes[i]).resize(1060,598,{fit:'cover'}).webp({quality:83}).toFile(art(id + '-scene')),
    sharp(scenes[i]).resize(458,740,{fit:'cover',position:sharp.strategy.attention}).webp({quality:80}).toFile(art(id + '-portrait')),
  ])
  const sprites = Array(12)
  maps[i].forEach((symbol,index) => {sprites[symbol] = themed[i*6+index]})
  let extra = 0
  for (let symbol = 0; symbol < sprites.length; symbol++) if (!sprites[symbol]) sprites[symbol] = supplement[i*6+extra++]
  await sharp({create:{width:512,height:384,channels:4,background:'#00000000'}})
    .composite(sprites.map((input,j) => ({input,left:j%4*128+7,top:Math.floor(j/4)*128+7})))
    .webp({quality:88,alphaQuality:100}).toFile(art(id+'-symbols'))
}

for (const [sheet,file] of config.bonuses.entries()) {
  const items = await partition(file,5,2)
  await Promise.all(bonusIds[sheet].map((id,i) => sharp(items[i]).resize(694,427,{fit:'cover'}).webp({quality:83}).toFile(art('bonus-'+id))))
}
console.log(`Rendered ${ids.length} covers, landscapes, portraits and atlases, ${bonusIds.flat().length} bonus illustrations and the Titan feature.`)
