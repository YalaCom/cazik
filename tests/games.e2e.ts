import { expect, test } from '@playwright/test'
import { games } from '../src/games/catalog'

test.describe.configure({mode:'parallel'})

for (const game of games) {
  test(`${game.title} opens on desktop, completes a spin, and resumes a bonus on mobile`, async ({page}) => {
    const errors: string[] = []
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
    page.on('response',response=>{if(response.status()>=400) errors.push(`HTTP ${response.status()} ${response.url()}`)})
    await page.goto(`/#/game/${game.id}`)
    await expect(page.getByRole('heading',{name:game.title,exact:true})).toBeVisible()
    await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
    await expect(page.locator('.pixi-host canvas')).toBeVisible()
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
    await expect(page.getByTestId('bonus-banner')).toContainText(game.bonuses[0].title)
    await page.screenshot({path:`test-results/screens/${game.id}-bonus.png`})
    await page.setViewportSize({width:390,height:844})
    await page.reload()
    await expect(page.getByTestId('bonus-banner')).toContainText(game.bonuses[0].title)
    await expect(page.locator('.board-view')).toHaveAttribute('data-renderer','pixi')
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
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
