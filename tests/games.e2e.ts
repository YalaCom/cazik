import { expect, test } from '@playwright/test'
import { games } from '../src/games/catalog'
import { OPENING_BALANCE } from '../src/engine/session'
const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})

test.describe.configure({mode:'parallel'})

for (const game of games) {
  test(`${game.title} opens on desktop, completes a spin, and resumes a bonus on mobile`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'})
    const errors: string[] = []
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
    page.on('response',response=>{if(response.status()>=400) errors.push(`HTTP ${response.status()} ${response.url()}`)})
    await page.goto(`/#/game/${game.id}`)
    await expect(page.getByRole('heading',{name:game.title,exact:true})).toBeVisible()
    await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
    await expect(page.locator('.pixi-host canvas')).toBeVisible()
    const field = await page.locator('.board-view').boundingBox()
    expect(field?.height).toBeGreaterThan(650)
    await expect(page.getByTestId('spin')).toBeInViewport()
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:`test-results/screens/${game.id}-desktop.png`})
    await page.getByRole('button',{name:'Правила и выплаты'}).click()
    await page.getByRole('button',{name:'Таблица выплат'}).click()
    await expect(page.locator('tbody tr')).toHaveCount(8)
    await page.getByRole('button',{name:'Закрыть'}).click()

    await page.getByRole('button',{name:'Изменить скорость'}).click()
    await page.getByRole('button',{name:'Изменить скорость'}).click()
    await page.getByTestId('spin').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click()})
    await expect(page.locator('.outcome-label')).toHaveText(/Результат начислен|Вращение завершено/)
    const base = await page.evaluate(()=>{
      const save=JSON.parse(localStorage.getItem('fitnaeb.save.v1')!)
      return {events:save.history.length,balance:save.balance,entry:save.history[0]}
    })
    expect(base.events).toBe(1)
    expect(base.balance).toBe(OPENING_BALANCE-10+base.entry.payout)
    const natural = await page.getByRole('dialog',{name:'Бонус активирован'}).isVisible()
    if (!natural) await page.getByRole('button',{name:'Бонусы',exact:true}).click()
    await page.getByTestId('bonus-option-0').click()
    await expect(page.getByRole('dialog',{name:'Вступление в бонус'})).toContainText(game.bonuses[0].title)
    await page.getByRole('button',{name:'По одному'}).click()
    await expect(page.getByTestId('bonus-banner')).toContainText(game.bonuses[0].title)
    await page.screenshot({path:`test-results/screens/${game.id}-bonus.png`})
    await page.setViewportSize({width:390,height:844})
    await page.reload()
    await expect(page.getByTestId('bonus-banner')).toContainText(game.bonuses[0].title)
    await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
    await expect(page.getByTestId('spin')).toBeInViewport()
    expect((await page.getByTestId('game-viewport').boundingBox())?.height).toBe(844)
    await page.screenshot({path:`test-results/screens/${game.id}-mobile.png`})
    await page.getByTestId('spin').click()
    await expect(page.locator('.outcome-label')).toHaveText(/Результат начислен|Вращение завершено/)
    if (!natural) await expect(page.locator('.wallet strong')).toHaveText(dollars.format(base.balance))
    expect(errors).toEqual([])
  })
}

test('buy, practice completion, restoration and insufficient points', async ({page})=>{
  await page.goto('/#/game/vault-breakers')
  await page.getByRole('button',{name:'Бонусы',exact:true}).click()
  await page.getByRole('button',{name:'За демо-доллары',exact:true}).click()
  await page.getByTestId('bonus-option-1').click()
  await page.getByRole('button',{name:'По одному'}).click()
  await expect(page.locator('.wallet strong')).toHaveText(dollars.format(OPENING_BALANCE - 10 * games[8].bonuses[1].cost))
  await expect(page.getByTestId('bonus-banner')).toContainText('Deep Reserve')
  await page.evaluate(()=>{
    const key='fitnaeb.save.v1'
    const save=JSON.parse(localStorage.getItem(key)!)
    save.balance=0
    localStorage.setItem(key,JSON.stringify(save))
  })
  await page.goto('/#/game/wrath-of-titans')
  await page.reload()
  await page.getByTestId('spin').click()
  await expect(page.getByRole('alert')).toHaveText('Недостаточно демо-долларов для этой ставки')
  await page.getByRole('button',{name:'Правила демо',exact:true}).click()
  await page.getByRole('button',{name:'Пополнить демо-баланс'}).click()
  await expect(page.locator('.wallet strong')).toHaveText(dollars.format(OPENING_BALANCE))
})


test('native fullscreen returns to the catalog, and the canvas fits mobile landscape', async ({page})=>{
  await page.goto('/#/game/candy-reactor')
  await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
  await page.setViewportSize({width:844,height:390})
  await expect(page.getByTestId('spin')).toBeInViewport()
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(844)
  const supported = await page.evaluate(()=>document.fullscreenEnabled)
  if (supported) {
    await page.getByRole('button',{name:'На весь экран'}).click()
    await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(true)
  }
  await page.getByRole('link',{name:'Вернуться в каталог'}).click()
  await expect.poll(()=>page.evaluate(()=>Boolean(document.fullscreenElement))).toBe(false)
})

test('bonus chapter changes the score, can pause between turns and closes with the earned total',async ({page})=>{
  await page.addInitScript(()=>{
    const startBuffer = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(this: AudioBufferSourceNode,...args: Parameters<AudioBufferSourceNode['start']>) {
      if (this.loop && (this.buffer?.duration ?? 0) > 25) Reflect.set(window,'bonusTrackDuration',this.buffer!.duration)
      return startBuffer.apply(this,args)
    }
    const original = crypto.getRandomValues.bind(crypto)
    let seed=0
    Object.defineProperty(crypto,'getRandomValues',{value:(buffer: ArrayBufferView)=>{
      if (!(buffer instanceof Uint32Array)) return original(buffer)
      buffer.forEach((_,i)=>{buffer[i]=0x10000000+(seed++%5)*0x19000000})
      return buffer
    }})
  })
  await page.goto('/#/game/arcane-academy')
  await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
  await page.getByRole('button',{name:'Изменить скорость'}).click()
  await page.getByRole('button',{name:'Изменить скорость'}).click()
  await page.getByRole('button',{name:'Бонусы',exact:true}).click()
  await expect(page.getByRole('dialog',{name:'Бонусные режимы'})).toBeVisible()
  expect((await page.getByRole('dialog',{name:'Бонусные режимы'}).boundingBox())?.width).toBe(1440)
  await page.screenshot({path:'test-results/screens/arcane-fullscreen-choice.png'})
  const track = page.waitForResponse(response => /bonus-storm.*\.mp3$/.test(response.url()))
  await page.getByTestId('bonus-option-2').click()
  await expect(page.getByRole('dialog',{name:'Вступление в бонус'})).toContainText('School of Lightning')
  await page.screenshot({path:'test-results/screens/arcane-bonus-intro.png'})
  expect((await track).ok()).toBe(true)
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'bonusTrackDuration'))).toBeGreaterThan(25)
  const start = Number(await page.getByTestId('bonus-turns').textContent())
  await page.getByRole('button',{name:'Играть серию'}).click()
  await expect.poll(async()=>Number(await page.getByTestId('bonus-turns').textContent())).toBeLessThan(start)
  await page.getByRole('button',{name:'Пауза'}).click()
  await expect(page.locator('.win-callout[data-settled="true"]')).toContainText('SENSATIONAL!')
  await page.screenshot({path:'test-results/screens/arcane-sensational.png'})
  const count = await page.getByTestId('bonus-turns').textContent()
  await page.waitForTimeout(700)
  await expect(page.getByTestId('bonus-turns')).toHaveText(count!)
  await page.getByRole('button',{name:'Серия',exact:true}).click()
  await expect(page.getByRole('dialog',{name:'Бонус завершён'})).toContainText('Выигрыш в тренировке',{timeout:20000})
  await expect(page.locator('.finale-tier')).toHaveText('SENSATIONAL!')
  await expect(page.locator('.wallet strong')).toHaveText(dollars.format(OPENING_BALANCE))
  await page.screenshot({path:'test-results/screens/arcane-bonus-finale.png'})
  await page.getByRole('button',{name:'Вернуться к игре',exact:true}).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})


test('a saved points balance gets one USD grant and retains later wager deductions',async ({page})=>{
  await page.goto('/#/game/wrath-of-titans')
  await page.evaluate(()=>{
    localStorage.setItem('fitnaeb.save.v1',JSON.stringify({balance:23,favorites:[],games:{},history:[],
      settings:{speed:4,music:0,effects:0,muted:true,reduced:true}}))
  })
  await page.reload()
  await expect(page.locator('.wallet strong')).toHaveText('$1,000,000')
  await page.getByTestId('spin').click()
  await expect(page.locator('.outcome-label')).toHaveText(/Результат начислен|Вращение завершено/)
  const save = await page.evaluate(()=>JSON.parse(localStorage.getItem('fitnaeb.save.v1')!))
  expect(save.currency).toBe('USD')
  expect(save.balance).toBe(OPENING_BALANCE-10+save.history[0].payout)
  await page.reload()
  await expect(page.locator('.wallet strong')).toHaveText(dollars.format(save.balance))
})
