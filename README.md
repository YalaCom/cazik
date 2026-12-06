# FITNAEB

Игровой симулятор с двадцатью оригинальными слотами и 37 бонусными режимами. Все операции выполняются с виртуальными очками. Начальный баланс — 10 000. Пополнение бесплатно; покупка, перевод и вывод за реальные деньги отсутствуют.

## Запуск

Нужны Node.js 24 и npm.

```sh
npm ci
npm run dev
```

Команды dev и build автоматически восстанавливают оптимизированную графику и звук из `media/` в `public/` и проверяют SHA-256 архива. Для статической сборки используйте `npm run build`, для просмотра сборки — `npm run preview`. Маршруты игр работают через URL-фрагмент и сохраняются при перезагрузке на GitHub Pages.

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run test:production
npm run simulate -- 10000 20261206
npm run analytic
npm run specs
```

При наличии системного Chromium его можно передать как `CHROMIUM_BIN`. Маршрут `/#/qa` доступен в режиме разработки для воспроизведения seed, подстановки поля, запуска бонуса и просмотра кадров расчёта. Тестовые ходы не обращаются к виртуальному балансу.

## Архитектура

- `src/games/catalog.ts` задаёт размеры, веса, таблицы выплат, собственные правила и режимы каждой игры.
- `src/engine/` формирует поля и события, считает комбинации, хранит бонусные состояния. Обычная игра использует браузерный криптографический RNG. Повторяемый RNG применяется в тестах и симуляторе.
- `src/engine/session.ts` проводит ставку, итог и бонусное состояние одной операцией. Результат сохраняется до анимации. Web Locks последовательно выполняет изменения из нескольких открытых вкладок у браузеров, поддерживающих этот API. Хранение привязано к браузеру и адресу сайта.
- `src/ui/` содержит каталог React, PixiJS-поле, анимации GSAP и аудио Howler. Каждый слот загружает собственный атлас и звуковой набор при открытии. Отрисовка читает готовые кадры и не участвует в расчёте исхода.
- `scripts/` содержит генераторы спецификаций, статистики и звука, раскладку текстур Sharp и восстановление архива ресурсов.

## Игры

| | | | |
|---|---|---|---|
| [Wrath of Titans](docs/games/wrath-of-titans.md) | [Candy Reactor](docs/games/candy-reactor.md) | [Wild Frontier](docs/games/wild-frontier.md) | [Ocean Hunter](docs/games/ocean-hunter.md) |
| [Pharaoh’s Curse](docs/games/pharaohs-curse.md) | [Dragon Dynasty](docs/games/dragon-dynasty.md) | [Neon Syndicate](docs/games/neon-syndicate.md) | [Viking Ragnarok](docs/games/viking-ragnarok.md) |
| [Vault Breakers](docs/games/vault-breakers.md) | [Mystic Fortune](docs/games/mystic-fortune.md) | [Jungle Relics](docs/games/jungle-relics.md) | [Inferno Kingdom](docs/games/inferno-kingdom.md) |
| [Golden Express](docs/games/golden-express.md) | [Space Collapse](docs/games/space-collapse.md) | [Samurai Legends](docs/games/samurai-legends.md) | [Frozen Empire](docs/games/frozen-empire.md) |
| [Fruit Explosion](docs/games/fruit-explosion.md) | [Pirate’s Fortune](docs/games/pirates-fortune.md) | [Arcane Academy](docs/games/arcane-academy.md) | [Diamond Empire](docs/games/diamond-empire.md) |

## Математика и проверка

[Статистический отчёт](docs/simulation.md) · [Машиночитаемые результаты](docs/simulation.json) · [Аналитические ожидания](docs/analytic.md) · [Референсы](docs/research.md) · [Статус проверки](docs/release.md)

Линии, способы, кластеры и совпадения по полю имеют независимые расчётчики. Конфигурации используют фиксированные веса и цены. Результат не зависит от баланса, предыдущих выигрышей и длительности сессии. Каскады и бонусы моделируются тем же движком, что работает в браузере.

## GitHub Pages

Workflow `.github/workflows/pages.yml` собирает и отправляет каталог `dist/` в GitHub Pages. В настройках Pages источником должен быть **GitHub Actions**. Исходная реализация сохранена в `backup/pre-fitnaeb`.
