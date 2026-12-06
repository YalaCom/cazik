import { expect, test } from '@playwright/test'
import { games } from '../src/games/catalog'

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
    expect(base.balance).toBe(10000-10+base.entry.payout)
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
    if (!natural) await expect(page.locator('.wallet strong')).toHaveText(new Intl.NumberFormat('ru-RU').format(base.balance))
    expect(errors).toEqual([])
  })
}

test('buy, practice completion, restoration and insufficient points', async ({page})=>{
  await page.goto('/#/game/vault-breakers')
  await page.getByRole('button',{name:'Бонусы',exact:true}).click()
  await page.getByRole('button',{name:'За очки',exact:true}).click()
  await page.getByTestId('bonus-option-1').click()
  await page.getByRole('button',{name:'По одному'}).click()
  await expect(page.locator('.wallet strong')).toHaveText(new Intl.NumberFormat('ru-RU').format(10000 - 10 * games[8].bonuses[1].cost))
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
  await expect(page.getByRole('alert')).toHaveText('Недостаточно очков для этой ставки')
  await page.getByRole('button',{name:'Правила демо',exact:true}).click()
  await page.getByRole('button',{name:'Пополнить очки'}).click()
  await expect(page.locator('.wallet strong')).toHaveText(/10\s000/)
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
    Reflect.set(window,'playedScoreNotes',0)
    const oscillator = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function(this: AudioContext) {
      Reflect.set(window,'playedScoreNotes',Reflect.get(window,'playedScoreNotes')+1)
      return oscillator.call(this)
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
  await page.getByTestId('bonus-option-2').click()
  await expect(page.getByRole('dialog',{name:'Вступление в бонус'})).toContainText('School of Lightning')
  await page.screenshot({path:'test-results/screens/arcane-bonus-intro.png'})
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'playedScoreNotes'))).toBeGreaterThan(7)
  const start = Number(await page.getByTestId('bonus-turns').textContent())
  await page.getByRole('button',{name:'Играть серию'}).click()
  await expect.poll(async()=>Number(await page.getByTestId('bonus-turns').textContent())).toBeLessThan(start)
  await page.getByRole('button',{name:'Пауза'}).click()
  const count = await page.getByTestId('bonus-turns').textContent()
  await page.waitForTimeout(700)
  await expect(page.getByTestId('bonus-turns')).toHaveText(count!)
  await page.getByRole('button',{name:'Серия',exact:true}).click()
  await expect(page.getByRole('dialog',{name:'Бонус завершён'})).toContainText('Очки в тренировке')
  await expect(page.locator('.wallet strong')).toHaveText(/10\s000/)
  await page.screenshot({path:'test-results/screens/arcane-bonus-finale.png'})
  await page.getByRole('button',{name:'Вернуться к игре',exact:true}).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
