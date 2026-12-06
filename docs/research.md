# Референсы и инструменты

Референс — публичный каталог Pragmatic Play. Исследование касалось структуры хода, условий выигрыша, поведения бонусов и способа объяснения механик в интерфейсе. В FITNAEB используются собственные конфигурации, сцены, персонажи, символы и звук.

| Материалы | Наблюдения |
|---|---|
| [Gates of Olympus](https://www.pragmaticplay.com/en/games/gates-of-olympus/), [Gates of Olympus 1000](https://www.pragmaticplay.com/en/games/gates-of-olympus-1000/), [Starlight Princess](https://www.pragmaticplay.com/en/games/starlight-princess/) | Выплаты по всему полю, удаление выигравших символов, падение замены, применение суммарных множителей. |
| [Sweet Bonanza](https://www.pragmaticplay.com/en/games/sweet-bonanza/), [Sweet Bonanza 1000](https://www.pragmaticplay.com/en/games/sweet-bonanza-1000/), [Sweet Rush Bonanza](https://www.pragmaticplay.com/en/games/sweet-rush-bonanza/) | Различные множители выносятся либо в символы, либо на сами клетки. |
| [Sugar Rush](https://www.pragmaticplay.com/en/games/sugar-rush/), [Sugar Rush 1000](https://www.pragmaticplay.com/en/games/sugar-rush-1000/), [Fruit Party](https://www.pragmaticplay.com/en/games/fruit-party-slot/) | Кластеры с соседством по сторонам. Клеточная память и отдельная визуализация увеличения множителя. |
| [The Dog House Megaways](https://www.pragmaticplay.com/en/games/the-dog-house-megaways-slot/), [The Dog House Megaways 1000](https://www.pragmaticplay.com/en/games/the-dog-house-megaways-1000/), [Dog or Alive](https://www.pragmaticplay.com/en/games/the-dog-house-dog-or-alive/), [Wild West Gold](https://www.pragmaticplay.com/en/games/wild-west-gold-slot/) | Выбор бонуса, позиционная память Wild, высота барабанов и самостоятельные множители на Wild. |
| [Big Bass Bonanza](https://www.pragmaticplay.com/en/games/big-bass-bonanza/), [Big Bass Bonanza 1000](https://www.pragmaticplay.com/en/games/big-bass-bonanza-1000/), [Big Bass Hold & Spinner](https://www.pragmaticplay.com/en/games/big-bass-hold-and-spinner/) | Номинал показывается на денежном символе. Сборщик добавляет его к итогу; накопление сборщиков изменяет уровень бонуса. |
| [Power of Thor Megaways](https://www.pragmaticplay.com/en/games/power-of-thor-megaways/), [Power of Merlin Megaways](https://www.pragmaticplay.com/en/games/power-of-merlin-megaways/), [Mahjong Wins](https://www.pragmaticplay.com/en/games/mahjong-wins/) | Переменные высоты, превращение групп символов и повторная оценка после падения. |
| [Hot to Burn Hold & Spin](https://www.pragmaticplay.com/en/games/hot-to-burn-hold-and-spin/), [Money Stacks Megaways](https://www.pragmaticplay.com/en/games/money-stacks-megaways/) | Отдельный счётчик респинов, фиксация монет, восстановление попыток и дополняющие сборщики. |
| [John Hunter and the Book of Tut Respin](https://www.pragmaticplay.com/en/games/john-hunter-and-the-book-of-tut-respin/) | Выбор расширяющегося символа, его действие на барабан, отдельные респины и повторный триггер. |
| [5 Lions Megaways](https://www.pragmaticplay.com/en/games/5-lions-megaways/), [Madame Destiny Megaways](https://www.pragmaticplay.com/en/games/madame-destiny-megaways/) | Режимы могут менять сочетание числа ходов и усилений. В FITNAEB варианты меняют также доступные игровые действия. |

Прочитаны публичные описания всех 24 позиций каталога. Для первых 23 позиций извлечены ссылки на демоплееры. Полный просмотр правил в демоплеерах, покадровая оценка звука и мобильного поведения остаются за пределами завершённого исследования.

Для полноэкранного обновления в браузере открыты официальные бесплатные демо Gates of Olympus, Sugar Rush 1000, The Dog House Megaways и Hot to Burn Hold & Spin. Проверены экраны входа и игровое поле, включая отдельный экран выбора бесплатных вращений в демо Sugar Rush 1000. В FITNAEB это оформлено собственными полноэкранными композициями, показом оставшихся ходов, подсветкой выигравших и закреплённых клеток и отдельной музыкой бонусной фазы. [Каталог Pragmatic Play](https://www.pragmaticplay.com/en/games/)

Документация [Taste Skill](https://github.com/leonxlnx/taste-skill), [Impeccable](https://github.com/pbakaus/impeccable), [React Bits](https://github.com/DavidHDev/react-bits) и [Magic UI](https://github.com/magicuidesign/magicui) использовалась для ориентира по композиции и движению интерфейса. Компоненты портала написаны для собственного бренда.

Изучены [PixiJS](https://github.com/pixijs/pixijs) и [PixiJS Open Games](https://github.com/pixijs/open-games), [GSAP](https://github.com/greensock/GSAP) и [GSAP Skills](https://github.com/greensock/gsap-skills), [Motion](https://github.com/motiondivision/motion), [Howler.js](https://github.com/goldfire/howler.js), [Sharp](https://github.com/lovell/sharp) и [Playwright](https://github.com/microsoft/playwright). Движение централизовано в GSAP, дополнительные компоненты Motion здесь не понадобились.

| Пакет | Версия проверенной сборки | Лицензия |
|---|---:|---|
| React | 19.3.1 | MIT |
| Vite | 7.3.8 | MIT |
| PixiJS | 8.23.0 | MIT |
| GSAP | 3.15.1 | GSAP Standard |
| Howler | 2.2.4 | MIT |
| Sharp | 0.34.5 | Apache-2.0 |
| Playwright | 1.65.2 | Apache-2.0 |
| Vitest | 4.1.12 | MIT |
| Manrope, Unbounded | 5.3.2, 5.3.1 | OFL-1.1 |
