import { createHash } from 'node:crypto'
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'

const manifests = [
  ['media-', (await readFile('media/SHA256','utf8')).trim()],
  ['atlas-', (await readFile('media/ATLAS-SHA256','utf8')).trim()],
]
const revision = manifests.map(([,hash])=>hash).join('\n')
const marker = 'public/.media-sha'
try {
  if ((await readFile(marker,'utf8')).trim() === revision) {
    await access('public/art/titan-hero.webp')
    await access('public/audio/wrath-of-titans.ogg')
    process.exit(0)
  }
} catch {
  // A fresh checkout has yet to extract the runtime media.
}
const files = await readdir('media')

async function extract(prefix, manifest) {
  const parts = files.filter(file => file.startsWith(prefix) && /^\d+$/.test(file.slice(prefix.length))).sort()
  const zipped = Buffer.concat(await Promise.all(parts.map(file => readFile(path.join('media',file)))))
  if (createHash('sha256').update(zipped).digest('hex') !== manifest) throw Error(`Invalid checksum for ${prefix} archive`)
  const tar = gunzipSync(zipped)
  const writes = []
  let offset = 0
  while (offset+512 <= tar.length && tar[offset] !== 0) {
    const name = tar.toString('utf8',offset,offset+100).split('\0')[0].replace(/^\.\//,'')
    const type = tar.toString('utf8',offset+156,offset+157)
    const length = Number.parseInt(tar.toString('ascii',offset+124,offset+136).split('\0')[0].trim(),8)
    if (!Number.isSafeInteger(length) || length < 0 || offset+512+length > tar.length) throw Error('Invalid FITNAEB media entry')
    if (type === '0' && /^(?:art\/[-a-z0-9]+\.webp|audio\/[-a-z0-9]+\.ogg|favicon\.png)$/.test(name)) {
      const target = path.join('public',name)
      const bytes = tar.subarray(offset+512,offset+512+length)
      writes.push(mkdir(path.dirname(target),{recursive:true}).then(()=>writeFile(target,bytes)))
    } else if (type !== '5') throw Error(`Unexpected FITNAEB media entry: ${name}`)
    offset += 512+Math.ceil(length/512)*512
  }
  await Promise.all(writes)
  if (!writes.length) throw Error(`Empty ${prefix} archive`)
  return writes.length
}
const original = await extract(...manifests[0])
const latest = await extract(...manifests[1])
await writeFile(marker,revision+'\n')
console.log(`Restored ${original} optimized media files and ${latest} refreshed atlases.`)
