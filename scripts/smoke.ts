import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { chromium, expect } from '@playwright/test'

const appPath = '/cazik/'
const dist = new URL('../dist/',import.meta.url)
const types: Record<string,string> = {
  '.html':'text/html',
  '.js':'text/javascript',
  '.css':'text/css',
  '.png':'image/png',
  '.webp':'image/webp',
  '.ogg':'audio/ogg',
  '.mp3':'audio/mpeg',
  '.woff2':'font/woff2',
}
const server = createServer(async (request,response)=>{
  const path = new URL(request.url ?? '/', 'http://localhost').pathname
  const file = path.slice(appPath.length) || 'index.html'
  if (!path.startsWith(appPath) || !/^[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(file)) {
    response.writeHead(404).end()
    return
  }
  try {
    const bytes=await readFile(new URL(file,dist))
    response.writeHead(200,{'Content-Type':types[extname(file)] ?? 'application/octet-stream'}).end(bytes)
  } catch {
    // Serve files strictly as Pages does, so a missing image cannot become a successful HTML response.
    response.writeHead(404).end()
  }
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const address=server.address()
if (!address || typeof address==='string') throw Error('Static regression server has no port')

try {
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_BIN,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  })
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
    const issues: string[]=[]
    page.on('pageerror',error=>issues.push(error.message))
    page.on('response',response=>{if(response.status()>=400)issues.push(`${response.status()} ${response.url()}`)})
    await page.goto(`http://127.0.0.1:${address.port}${appPath}`)
    await expect(page.locator('.game-card')).toHaveCount(20)
    await expect(page.locator('.wallet strong')).toHaveText('$1,000,000')
    const heroLoad=page.waitForResponse(response=>response.url().endsWith('/art/titan-hero.webp'))
    await page.reload()
    expect((await heroLoad).status()).toBe(200)
    const sceneLoad=page.waitForResponse(response=>response.url().endsWith('/art/diamond-empire-portrait.webp'))
    await page.getByRole('link',{name:'Играть в Diamond Empire',exact:true}).click()
    expect((await sceneLoad).status()).toBe(200)
    await expect(page.locator('[data-renderer=pixi]')).toBeVisible()
    const bonusLoad=page.waitForResponse(response=>response.url().endsWith('/art/bonus-prism.webp'))
    await page.getByRole('button',{name:'Бонусы',exact:true}).click()
    expect((await bonusLoad).status()).toBe(200)
    const track=page.waitForResponse(response=>/bonus-prism.*\.mp3$/.test(response.url()))
    await page.getByTestId('bonus-option-2').click()
    expect((await track).status()).toBe(200)
    await expect(page.getByRole('dialog',{name:'Вступление в бонус'})).toContainText('Prismatic Hall')
    await page.getByRole('button',{name:'По одному'}).click()
    await expect(page.getByTestId('bonus-banner')).toContainText('Prismatic Hall')
    await page.getByTestId('spin').click()
    await expect(page.locator('.outcome-label')).toHaveText(/Результат начислен|Вращение завершено/)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
    expect(issues).toEqual([])
    console.log('Production smoke passed under /cazik/: hero, mobile scene, bonus art and playable Pixi reels.')
  } finally {
    await browser.close()
  }
} finally {
  server.close()
}
