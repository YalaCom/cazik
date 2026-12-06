import { writeFileSync } from 'node:fs'
import { games } from '../src/games/catalog'
import { boltValues, cashValues } from '../src/engine/features'
import { lines, units } from '../src/engine/pays'
import { BPS, CASH, SCATTER, SPECIAL, WILD, type Game } from '../src/engine/types'

const binomial = (n: number, p: number, k: number) => {
  let choose=1
  for (let i=1;i<=k;i++) choose*=((n-i+1)/i)
  return choose*p**k*(1-p)**(n-k)
}

const probabilities = (game: Game) => game.weights.map(w=>w/game.weights.reduce((a,b)=>a+b,0))

function linearReturn(game: Game) {
  const probs=probabilities(game)
  const grid=game.columns*game.rows
  const pCash=probs[CASH], pSpecial=probs[SPECIAL]
  const meanCash=cashValues.reduce((sum,value)=>sum+Math.round(value*game.payScale),0)/cashValues.length
  let collection=0
  if (['captain','collector','train'].includes(game.feature)) collection=grid*pCash*meanCash*(1-(1-pSpecial)**(grid-1))
  if (game.feature==='vault') {
    const condition=Array.from({length:5},(_,k)=>binomial(grid-1,pCash,k)).reduce((a,b)=>a+b,0)
    collection=grid*pCash*meanCash*(1-condition)
  }
  if (game.feature==='swords') {
    const survival=(1-pSpecial)**(game.rows-1)
    probs[WILD]+=pSpecial
    probs[SPECIAL]=0
    for (let id=0;id<WILD;id++) {
      probs[WILD]+=probs[id]*(1-survival)
      probs[id]*=survival
    }
  }
  const symbols=probs.flatMap((p,id)=>{
    if (!p) return []
    if (id===WILD && game.feature==='wild-values') return [{p:p/2,id,m:2},{p:p/2,id,m:3}]
    return [{p,id,m:1}]
  })
  let expected=0
  const visit = (depth:number, symbol:number, match:number, factor:number, still:boolean, p:number) => {
    if (depth===game.columns) {
      if (symbol < WILD) expected+=p*units(game,symbol<0 ? 7 : symbol,match)*Math.min(20,factor)
      return
    }
    for (const {p:chance,id,m} of symbols) {
      const connected=still && (id===WILD || (id<WILD && (symbol<0 || id===symbol)))
      const nextSymbol=symbol<0 && id!==WILD ? id : symbol
      visit(depth+1,nextSymbol,match+(connected?1:0),factor*(connected?m:1),connected,p*chance)
    }
  }
  visit(0,-1,0,1,true,1)
  return (expected*lines(game.rows,game.columns).length+collection)/BPS
}

function firstAnywhere(game: Game) {
  const probs=probabilities(game)
  const n=game.rows*game.columns
  const effect=probs[SPECIAL]
  let expected=0
  for (let id=0;id<WILD;id++) {
    for (let count=game.minMatch;count<=n;count++) {
      let weight=0
      if (game.feature==='bolts') {
        const chance=effect/(1-probs[id])
        let sum=Array(17).fill(0) as number[]
        sum[0]=1
        for (let j=0;j<n-count;j++) {
          const next=Array(17).fill(0) as number[]
          sum.forEach((value,m)=>{
            next[m]+=value*(1-chance)
            boltValues.forEach(bolt=>{next[Math.min(16,m+bolt)]+=value*chance/boltValues.length})
          })
          sum=next
        }
        const mean=sum.reduce((acc,p,m)=>acc+p*Math.max(1,m),0)
        weight=binomial(n,probs[id],count)*mean
      } else if (game.feature==='fire') {
        const replaced=effect/8
        const hit=probs[id]+replaced
        weight=binomial(n,hit,count)*(1+2*(1-(1-replaced/hit)**count))
      } else {
        weight=(binomial(n,probs[id]+effect,count)+7*binomial(n,probs[id],count))/8
      }
      expected+=units(game,id,count)*weight
    }
  }
  return expected/BPS
}

const line=games.filter(game=>game.kind==='lines')
const anywhere=games.filter(game=>game.kind==='anywhere')
const table=[...line.map(game=>[game.title,'База, без округления и отсечения',linearReturn(game)] as const),...anywhere.map(game=>[game.title,'Первое поле, без каскадов и округления',firstAnywhere(game)] as const)]
writeFileSync('docs/analytic.md',`# Аналитические расчёты

| Игра | Область | Ожидаемая выплата / ставка |
|---|---|---:|
${table.map(([name,scope,value])=>`| ${name} | ${scope} | ${(100*value).toFixed(4)}% |`).join('\n')}

Для каждой линии перебираются независимые исходы её клеток, включая разбиение вероятности Wild с множителями. Ожидания по линиям складываются даже при общих клетках. Для Samurai Legends берётся точное маргинальное распределение одной позиции после расширения меча. Ожидание сбора выводится из условной вероятности появления сборщика или нужного числа монет среди остальных клеток.

Для выплат по полю суммируется биномиальное распределение количества каждого символа. В Wrath of Titans сумма молний вычисляется условной свёрткой на позициях, не занятых выигравшим символом. Inferno Kingdom учитывает вероятность, что среди выигравших клеток есть огненная. Mystic Fortune усредняет восемь возможных раскрытий шара.

Полный теоретический возврат при фиксированной политике выбора бонуса равен E[B] + Pr(T) · Σ pᵢ E[Fᵢ | T]. Здесь B — базовая выплата со всеми каскадами, T — естественный триггер, Fᵢ — полная выплата бонуса, pᵢ — вероятность выбора режима. Естественный, купленный и тренировочный бонусы используют один алгоритм начального состояния, поэтому E[Fᵢ | T] = E[Fᵢ] при одинаковом выборе символа и ставке. Для покупки делитель равен числу ставок, указанному в цене режима.

Формула задаёт точное ожидание модели. Для полных каскадных и бонусных цепочек отчёт приводит измеренную оценку с интервалом. Точный численный расчёт этих цепочек остаётся отдельной задачей.
`)
console.log(`Calculated ${table.length} analytical expectations.`)
