/* FitNaeb: independent virtual-credit reels, exact RTP and hit frequency. */
const slots=[
  {
    "id": "olympus",
    "name": "Гнев Олимпа",
    "en": "OLYMPUS",
    "tag": "Мифология",
    "color": "#e5b45b",
    "dark": "#231828",
    "icon": "⚡",
    "symbols": [
      "♠",
      "♣",
      "♦",
      "♥",
      "🏺",
      "🦅",
      "⚡"
    ],
    "weights": [
      28,
      23,
      18,
      14,
      9,
      5,
      3
    ],
    "target": 0.965,
    "chance": 0.010526315789473684,
    "bonus": {
      "name": "Гром Зевса",
      "mode": "sum",
      "steps": 4,
      "values": [
        1,
        2,
        3,
        5,
        8,
        15
      ],
      "labels": [
        "Облако",
        "Молния",
        "Небеса",
        "Олимп"
      ],
      "hint": "Четыре молнии складывают множители."
    }
  },
  {
    "id": "pharaoh",
    "name": "Гробница фараона",
    "en": "PHARAOH",
    "tag": "Приключения",
    "color": "#e7ad45",
    "dark": "#342214",
    "icon": "𓂀",
    "symbols": [
      "9",
      "10",
      "J",
      "Q",
      "𓂀",
      "𓆣",
      "𓁹"
    ],
    "weights": [
      27,
      24,
      19,
      14,
      9,
      5,
      2
    ],
    "target": 0.958,
    "chance": 0.00909090909090909,
    "bonus": {
      "name": "Тайна саркофага",
      "mode": "pick",
      "steps": 1,
      "values": [
        3,
        5,
        8,
        12,
        25,
        40
      ],
      "labels": [
        "Саркофаг"
      ],
      "hint": "Выбери один из шести закрытых саркофагов."
    }
  },
  {
    "id": "neon",
    "name": "Neon District",
    "en": "NEON / 2077",
    "tag": "Киберпанк",
    "color": "#eb65cf",
    "dark": "#251036",
    "icon": "◈",
    "symbols": [
      "9",
      "10",
      "J",
      "Q",
      "💾",
      "🤖",
      "◈"
    ],
    "weights": [
      29,
      22,
      18,
      13,
      9,
      6,
      3
    ],
    "target": 0.962,
    "chance": 0.01,
    "bonus": {
      "name": "Взлом сети",
      "mode": "product",
      "steps": 3,
      "values": [
        1,
        1,
        2,
        2,
        3,
        4
      ],
      "labels": [
        "Шлюз",
        "Сервер",
        "Ядро"
      ],
      "hint": "Три взломанных узла перемножают коэффициенты."
    }
  },
  {
    "id": "fruit",
    "name": "Fruit Club",
    "en": "FRUIT CLUB",
    "tag": "Классика",
    "color": "#ff6475",
    "dark": "#321020",
    "icon": "🍒",
    "symbols": [
      "🍒",
      "🍋",
      "🍊",
      "🍇",
      "🍉",
      "🔔",
      "7️⃣"
    ],
    "weights": [
      25,
      23,
      19,
      15,
      10,
      6,
      2
    ],
    "target": 0.97,
    "chance": 0.0125,
    "bonus": {
      "name": "Фруктовый барабан",
      "mode": "wheel",
      "steps": 1,
      "values": [
        2,
        4,
        6,
        8,
        12,
        20
      ],
      "labels": [
        "Колесо"
      ],
      "hint": "Равновероятные секторы дают приз."
    }
  },
  {
    "id": "pirate",
    "name": "Чёрный флаг",
    "en": "BLACK FLAG",
    "tag": "Приключения",
    "color": "#e9bd7a",
    "dark": "#102c30",
    "icon": "☠",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "⚓",
      "🗡️",
      "☠"
    ],
    "weights": [
      30,
      22,
      17,
      13,
      9,
      6,
      3
    ],
    "target": 0.955,
    "chance": 0.008,
    "bonus": {
      "name": "Клад капитана",
      "mode": "treasure",
      "steps": 5,
      "values": [
        1,
        2,
        3,
        4,
        6,
        12
      ],
      "labels": [
        "Песок",
        "Пальма",
        "Скала",
        "Карта",
        "Сундук"
      ],
      "hint": "Открой пять тайников; последний сундук оплачивается втройне."
    }
  },
  {
    "id": "space",
    "name": "Void Station",
    "en": "VOID STATION",
    "tag": "Космос",
    "color": "#84aaff",
    "dark": "#111c40",
    "icon": "🪐",
    "symbols": [
      "9",
      "10",
      "J",
      "Q",
      "☄️",
      "🚀",
      "🪐"
    ],
    "weights": [
      28,
      22,
      19,
      14,
      9,
      5,
      3
    ],
    "target": 0.964,
    "chance": 0.008695652173913044,
    "bonus": {
      "name": "Прыжок в гиперпространство",
      "mode": "max",
      "steps": 4,
      "values": [
        2,
        3,
        5,
        10,
        20,
        45
      ],
      "labels": [
        "Альфа",
        "Бета",
        "Гамма",
        "Омега"
      ],
      "hint": "Исследуй четыре сектора. Выплачивается крупнейшая находка."
    }
  },
  {
    "id": "wild",
    "name": "Дикий Запад",
    "en": "WILD WEST",
    "tag": "Приключения",
    "color": "#e4a36a",
    "dark": "#372319",
    "icon": "🤠",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "🌵",
      "⭐",
      "🤠"
    ],
    "weights": [
      27,
      23,
      18,
      15,
      9,
      6,
      2
    ],
    "target": 0.96,
    "chance": 0.009523809523809525,
    "bonus": {
      "name": "Дуэль",
      "mode": "duel",
      "steps": 3,
      "values": [
        1,
        2,
        3,
        5,
        8,
        10
      ],
      "labels": [
        "Первый выстрел",
        "Второй выстрел",
        "Финал"
      ],
      "hint": "Три дуэли. Твой результат v, соперника 11−v; выплачивается большее число каждого раунда."
    }
  },
  {
    "id": "jade",
    "name": "Нефритовый дракон",
    "en": "JADE DRAGON",
    "tag": "Мифология",
    "color": "#6de0ac",
    "dark": "#0c2e28",
    "icon": "🐉",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "🪙",
      "🏮",
      "🐉"
    ],
    "weights": [
      29,
      23,
      18,
      12,
      10,
      5,
      3
    ],
    "target": 0.966,
    "chance": 0.008333333333333333,
    "bonus": {
      "name": "Жемчужины дракона",
      "mode": "collect",
      "steps": 4,
      "values": [
        1,
        2,
        3,
        4,
        5,
        6
      ],
      "labels": [
        "Вода",
        "Земля",
        "Огонь",
        "Небо"
      ],
      "hint": "Собери четыре жемчужины; каждая стоит 2× своего номинала."
    }
  },
  {
    "id": "ice",
    "name": "Ледяная корона",
    "en": "FROST QUEEN",
    "tag": "Мифология",
    "color": "#8cdef8",
    "dark": "#142b45",
    "icon": "❄",
    "symbols": [
      "♠",
      "♣",
      "♦",
      "♥",
      "❄",
      "👑",
      "💎"
    ],
    "weights": [
      26,
      24,
      19,
      14,
      10,
      5,
      2
    ],
    "target": 0.959,
    "chance": 0.01,
    "bonus": {
      "name": "Замёрзшие кристаллы",
      "mode": "ladder",
      "steps": 4,
      "values": [
        1,
        2,
        3,
        4,
        6,
        8
      ],
      "labels": [
        "Лёд",
        "Иней",
        "Кристалл",
        "Корона"
      ],
      "hint": "Каждая следующая ступень удваивает вес своего уровня: 1, 2, 4, 8."
    }
  },
  {
    "id": "gold",
    "name": "Золотая шахта",
    "en": "GOLD RUSH",
    "tag": "Приключения",
    "color": "#f5cb62",
    "dark": "#322916",
    "icon": "⛏",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "🪨",
      "⛏",
      "💰"
    ],
    "weights": [
      28,
      24,
      18,
      13,
      9,
      6,
      2
    ],
    "target": 0.963,
    "chance": 0.01,
    "bonus": {
      "name": "Золотая жила",
      "mode": "respins",
      "steps": 5,
      "values": [
        1,
        1,
        2,
        3,
        5,
        8
      ],
      "labels": [
        "Вагон 1",
        "Вагон 2",
        "Вагон 3",
        "Вагон 4",
        "Вагон 5"
      ],
      "hint": "Пять респинов специального барабана: сумма значений плюс 3× за каждое повторение предыдущего значения."
    }
  },
  {
    "id": "sakura",
    "name": "Sakura Spirits",
    "en": "SAKURA",
    "tag": "Мифология",
    "color": "#ff9db7",
    "dark": "#342036",
    "icon": "🌸",
    "symbols": [
      "9",
      "10",
      "J",
      "Q",
      "🌸",
      "🪭",
      "🦊"
    ],
    "weights": [
      27,
      22,
      19,
      15,
      9,
      5,
      3
    ],
    "target": 0.967,
    "chance": 0.010526315789473684,
    "bonus": {
      "name": "Печати духов",
      "mode": "match",
      "steps": 4,
      "values": [
        2,
        3,
        4,
        6,
        8,
        12
      ],
      "labels": [
        "Весна",
        "Лето",
        "Осень",
        "Зима"
      ],
      "hint": "Сумма печатей; за каждую пару одинаковых результатов добавляется 4×."
    }
  },
  {
    "id": "ocean",
    "name": "Глубина",
    "en": "ABYSS",
    "tag": "Приключения",
    "color": "#58cdd9",
    "dark": "#0b293f",
    "icon": "🐙",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "🐚",
      "🐠",
      "🐙"
    ],
    "weights": [
      30,
      23,
      17,
      13,
      9,
      5,
      3
    ],
    "target": 0.956,
    "chance": 0.009523809523809525,
    "bonus": {
      "name": "Сокровища бездны",
      "mode": "min",
      "steps": 3,
      "values": [
        2,
        4,
        6,
        10,
        15,
        30
      ],
      "labels": [
        "Риф",
        "Впадина",
        "Бездна"
      ],
      "hint": "Три находки; сумма плюс удвоенная наименьшая находка."
    }
  },
  {
    "id": "candy",
    "name": "Sugar Storm",
    "en": "SUGAR STORM",
    "tag": "Классика",
    "color": "#f49bdc",
    "dark": "#372047",
    "icon": "🍬",
    "symbols": [
      "🍬",
      "🍭",
      "🍩",
      "🧁",
      "🍫",
      "🍰",
      "🎀"
    ],
    "weights": [
      26,
      23,
      20,
      14,
      9,
      5,
      3
    ],
    "target": 0.969,
    "chance": 0.011111111111111112,
    "bonus": {
      "name": "Сладкая лавина",
      "mode": "cascade",
      "steps": 4,
      "values": [
        1,
        2,
        3,
        4,
        6,
        8
      ],
      "labels": [
        "Волна 1",
        "Волна 2",
        "Волна 3",
        "Волна 4"
      ],
      "hint": "Четыре каскада: коэффициенты умножаются на 1, 2, 3 и 4."
    }
  },
  {
    "id": "inferno",
    "name": "Inferno",
    "en": "INFERNO",
    "tag": "Мифология",
    "color": "#ff7550",
    "dark": "#37161a",
    "icon": "🔥",
    "symbols": [
      "9",
      "J",
      "Q",
      "K",
      "🌋",
      "💀",
      "🔥"
    ],
    "weights": [
      31,
      23,
      16,
      13,
      9,
      5,
      3
    ],
    "target": 0.954,
    "chance": 0.007407407407407408,
    "bonus": {
      "name": "Кузница ада",
      "mode": "forge",
      "steps": 3,
      "values": [
        1,
        2,
        3,
        5,
        8,
        12
      ],
      "labels": [
        "Металл",
        "Горн",
        "Молот"
      ],
      "hint": "Первый и второй результаты складываются и умножаются на третий."
    }
  },
  {
    "id": "diamond",
    "name": "Diamond Society",
    "en": "DIAMOND SOCIETY",
    "tag": "Классика",
    "color": "#d4e5e8",
    "dark": "#232b35",
    "icon": "💎",
    "symbols": [
      "♠",
      "♣",
      "♦",
      "♥",
      "🔔",
      "👑",
      "💎"
    ],
    "weights": [
      25,
      24,
      19,
      15,
      9,
      6,
      2
    ],
    "target": 0.968,
    "chance": 0.007142857142857143,
    "bonus": {
      "name": "Хранилище",
      "mode": "vault",
      "steps": 3,
      "values": [
        1,
        2,
        3,
        4,
        5,
        6
      ],
      "labels": [
        "Код",
        "Ключ",
        "Замок"
      ],
      "hint": "Сумма трёх кодов. За совпадение всех трёх добавляется 60×."
    }
  }
];
const lines=[[0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2]];
function bonusTotal(mode,a){
 const s=a.reduce((x,y)=>x+y,0);
 switch(mode){
 case "treasure":return s+2*a[a.length-1];
 case "respins":return s+3*a.slice(1).filter((v,i)=>v===a[i]).length;
 case "product":return a.reduce((x,y)=>x*y,1);
 case "max":return Math.max(...a);
 case "duel":return a.reduce((x,y)=>x+Math.max(y,11-y),0);
 case "collect":return s*2;
 case "ladder":return a.reduce((x,y,i)=>x+y*2**i,0);
 case "match":return s+4*a.reduce((n,v,i)=>n+a.slice(0,i).filter(w=>w===v).length,0);
 case "min":return s+2*Math.min(...a);
 case "cascade":return a.reduce((x,y,i)=>x+y*(i+1),0);
 case "forge":return (a[0]+a[1])*(a[2]||1);
 case "vault":return s+(a.length===3&&a.every(v=>v===a[0])?60:0);
 default:return s;
 }
}
function bonusMean(b){let sum=0,count=0;function visit(a){if(a.length===b.steps){sum+=bonusTotal(b.mode,a);count++;return;}for(const v of b.values)visit([...a,v]);}visit([]);return sum/count;}
function hitProbability(p,lines){let total=0;for(let mask=1;mask<(1<<lines.length);mask++){let parent=Array.from({length:9},(_,i)=>i),n=0;function root(x){while(parent[x]!==x)x=parent[x];return x;}function join(a,b){parent[root(a)]=root(b);}for(let j=0;j<lines.length;j++)if(mask&(1<<j)){n++;let l=lines[j];join(l[0],3+l[1]);join(l[0],6+l[2]);}let groups={};for(let i=0;i<9;i++){let r=root(i);groups[r]=(groups[r]||0)+1;}let pr=1;for(const k of Object.values(groups))if(k>1)pr*=p.reduce((s,v)=>s+v**k,0);total+=(n%2?1:-1)*pr;}return total;}
function prepare(g){let p=g.weights.map(w=>w/g.weights.reduce((a,b)=>a+b,0));let raw=p.map((_,i)=>[1.6*1.65**i,4.4*1.85**i,12*2.15**i]);let expected=t=>lines.length*p.reduce((s,v,i)=>s+t[i][0]*v**3*(1-v)+t[i][1]*v**4*(1-v)+t[i][2]*v**5,0);let mean=bonusMean(g.bonus),bonusRtp=mean*g.chance;let k=(g.target-bonusRtp)/expected(raw);if(k<=0)throw Error(g.id+" invalid RTP");let pay=raw.map(a=>a.map(v=>Math.max(1,Math.round(v*k*100))/100));let base=expected(pay);let hit=hitProbability(p,lines);return {...g,p,pay,mean,base,rtp:base+bonusRtp,hit:1-(1-hit)*(1-g.chance)};}
function rng(){let a=new Uint32Array(2);crypto.getRandomValues(a);return (a[0]*2097152+(a[1]>>>11))/9007199254740992;}
function weighted(p,r=rng){let u=r();for(let i=0;i<p.length;i++){u-=p[i];if(u<0)return i;}return p.length-1;}
function spin(g,r=rng){let grid=Array.from({length:5},()=>Array.from({length:3},()=>weighted(g.p,r)));let hits=[];let units=0;lines.forEach((l,i)=>{let v=grid[0][l[0]],n=1;while(n<5&&grid[n][l[n]]===v)n++;if(n>=3){let x=g.pay[v][n-3];units+=Math.round(x*100);hits.push({line:i,symbol:v,count:n,mult:x});}});return {grid,hits,mult:units/100,bonus:r()<g.chance};}
function drawBonus(b,r=rng){return b.values[Math.min(b.values.length-1,Math.floor(r()*b.values.length))];}
const games=slots.map(prepare);
export {games,lines,bonusTotal,drawBonus,spin,rng,prepare};
