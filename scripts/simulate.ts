import { mkdirSync, writeFileSync } from 'node:fs'
import { games } from '../src/games/catalog'
import { spin, startBonus } from '../src/engine/round'
import { seeded } from '../src/engine/random'
import { SCATTER, type Bonus, type Game, type Random } from '../src/engine/types'

const stake = 100
const trials = Number(process.argv[2] ?? 10000)
const seed = Number(process.argv[3] ?? 601206)
if (!Number.isSafeInteger(trials) || trials < 2 || !Number.isSafeInteger(seed)) throw Error('Provide trial count >= 2 and a valid integer seed')

class Statistics {
  private sum = 0
  private square = 0
  private positive = 0
  private max = 0
  private count = 0
  private limit = 0
  private bins=[0,0,0,0,0,0]
  add(value: number) {
    this.count++
    this.sum+=value
    this.square+=value**2
    if (value) this.positive++
    if (value===2000) this.limit++
    this.max=Math.max(this.max,value)
    const bin = value === 0 ? 0 : value < 1 ? 1 : value < 5 ? 2 : value < 20 ? 3 : value < 100 ? 4 : 5
    this.bins[bin]++
  }
  values() {
    const mean=this.sum/this.count
    const variance=Math.max(0,(this.square-this.count*mean**2)/(this.count-1))
    const margin=1.96*Math.sqrt(variance/this.count)
    return { trials:this.count,mean,variance,sd:Math.sqrt(variance),ci95:[Math.max(0,mean-margin),mean+margin],hit:this.positive/this.count,max:this.max,limit:this.limit,bins:this.bins }
  }
}

function describeBonus(game: Game, config: Bonus, rng: Random, target: number) {
  let bonus = startBonus(config,stake,'natural',target)
  for (;;) {
    const turn = spin(game,stake,rng,bonus,{record:false})
    if (!turn.bonus) {
      if (!turn.summary) throw Error(`${config.id} ended without a summary`)
      return turn.summary
    }
    bonus=turn.bonus
    if (bonus.played > 120) throw Error(`${config.id} did not terminate`)
  }
}

function initialTrigger(game: Game) {
  const p = game.weights[SCATTER]/game.weights.reduce((a,b)=>a+b,0)
  const low = game.minRows ?? game.rows
  const height = Array(game.rows-low+1).fill(1/(game.rows-low+1)) as number[]
  let counts = [1]
  for (let x=0;x<game.columns;x++) {
    const acc=Array(counts.length+game.rows).fill(0) as number[]
    counts.forEach((value,i)=>height.forEach((chance,j)=>{acc[i+low+j]+=value*chance}))
    counts=acc
  }
  return counts.reduce((sum,weight,n)=>{
    const none=(1-p)**n
    const one=n*p*(1-p)**(n-1)
    const two=n*(n-1)/2*p*p*(1-p)**(n-2)
    return sum+weight*Math.max(0,1-none-one-two)
  },0)
}

const results = games.map((game,index)=>{
  const rng=seeded(seed+index*337)
  const base=new Statistics()
  const combined=new Statistics()
  let triggered=0
  for (let i=0;i<trials;i++) {
    const round=spin(game,stake,rng,null,{record:false})
    base.add(round.payout/stake)
    let total=round.payout
    if (round.trigger) {
      triggered++
      const bonus=game.bonuses[Math.floor(rng()*game.bonuses.length)]
      total += describeBonus(game,bonus,rng,7).total
    }
    combined.add(total/stake)
  }
  const bonuses=game.bonuses.map((bonus,j)=>{
    const rng=seeded(seed+index*213+j*541+200000)
    const stats=new Statistics()
    let turns=0
    let extensions=0
    for (let i=0;i<trials;i++) {
      const completed=describeBonus(game,bonus,rng,7)
      stats.add(completed.total/stake)
      turns+=completed.played
      if (completed.retriggers || (bonus.hold && completed.played>bonus.turns)) extensions++
    }
    const result=stats.values()
    return {mode:bonus.id,...result,evOverPrice:result.mean/bonus.cost,price:bonus.cost,averageSpins:turns/trials,extended:extensions/trials}
  })
  console.log(`${game.title.padEnd(19)} ${(combined.values().mean*100).toFixed(2).padStart(8)}%  ${triggered} triggers`)
  return {id:game.id,title:game.title,initialTrigger:initialTrigger(game),triggered,triggerRate:triggered/trials,base:base.values(),combined:combined.values(),bonuses}
})
const pct = (value: number) => `${(value*100).toFixed(2)}%`
const n = (value: number) => value.toFixed(3)
const rows = results.map(row=>`| ${row.title} | ${pct(row.base.mean)} | ${pct(row.combined.mean)} | ${row.combined.ci95.map(pct).join(' – ')} | ${n(row.combined.sd)} | ${pct(row.initialTrigger)} | ${pct(row.triggerRate)} | ${n(row.combined.max)} |`).join('\n')
const bonusRows = results.flatMap(row=>row.bonuses.map(bonus=>`| ${row.title} | ${bonus.mode} | ${n(bonus.mean)} | ${bonus.ci95.map(n).join(' – ')} | ${n(bonus.sd)} | ${bonus.price} | ${pct(bonus.evOverPrice)} | ${n(bonus.averageSpins)} | ${pct(bonus.extended)} |`)).join('\n')
mkdirSync('docs',{recursive:true})
writeFileSync('docs/simulation.json',JSON.stringify({seed,trials,stake,bins:['0','(0,1)','[1,5)','[5,20)','[20,100)','[100,∞)'],results},null,2)+'\n')
writeFileSync('docs/simulation.md',`# Математические симуляции

Seed **${seed}**. Для каждой игры выполнено **${trials.toLocaleString('ru-RU')}** базовых вращений по ${stake} очков. Для каждого бонуса отдельно выполнено столько же полных серий. В общей метрике после естественного триггера режим выбирался равновероятно, а для расширяющихся символов выбирался восьмой символ таблицы.

95% интервалы рассчитаны нормальным приближением с выборочным стандартным отклонением. Редкие крупные выплаты могут существенно влиять на оценку. В JSON приведены дисперсия, частота ненулевой выплаты, число достижений лимита и гистограмма по диапазонам в ставках.

«Теория первого поля» — точная вероятность хотя бы трёх Scatter на начальном поле через свёртку высот барабанов и биномиальное распределение. «Триггер в симуляции» включает каскады. Полный возврат дан по Монте-Карло. Для покупки возврат делится на указанную стоимость режима в ставках. Выплаты округляются до целого очка, поэтому результат при других ставках может отличаться.

| Игра | База | Общий возврат | 95% интервал | SD в ставках | Теория первого поля | Триггер в симуляции | Наблюдаемый максимум |
|---|---:|---:|---:|---:|---:|---:|---:|
${rows}

## Бонусы

| Игра | Режим | Средняя выплата в ставках | 95% интервал | SD в ставках | Цена в ставках | Выплата / цена | Средняя длина серии | Продление серии |
|---|---|---:|---:|---:|---:|---:|---:|
${bonusRows}
`)
