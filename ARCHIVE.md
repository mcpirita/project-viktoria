# Проект на паузе — законсервирован 11.12.2026

Работа остановлена 11.12.2026, вернуться планируем через 1–3 месяца. Папка проекта
с компьютера удалена: код — в этом репозитории, медиа — на Google Drive.

## Где что лежит

| Что | Где |
|---|---|
| Код, планы, история, сжатые видео и фото сайта (`public/works`) | этот репозиторий |
| Живой сайт | https://project-viktoria.vercel.app — Vercel выкатывает каждый push в `main` |
| Исходники от Виктории — `Commercials/` (1,9 ГБ) | Google Drive → `Projects Websites/Project Viktoria/` |
| Мастер-видео для лупов — `loop-masters/` (750 МБ) | там же |
| Скриншоты дизайн-сессии 10.09.2026 (`research/*-2026-09-10`), `.mcp.json`, `.vercel` | там же → `Локальные файлы проекта/` |

Репозиторий **публичный**: исходники от Виктории и всё личное сюда не класть.

## Ветки

- **`main`** — то, что на сайте. 11.12.2026 сюда выкачены починка стилей и отклик
  на нажатия (см. [план дизайн-полировки](plans/2026-09-10-design-motion-polish.md),
  раздел «Выкат 2026-12-11»).
- **`design/motion-polish`** — полная работа сессии 10.09.2026, включая то, что
  Дмитрий решил **не** выкатывать: тень под работами и тон поля (P4.5), кнопку
  «Say hello» в шапке (P4.6), печатающийся заголовок «Let's build the next scene.»
  (`TypedHeading`). Захочется вернуть что-то из этого — брать отсюда.
- **`release/fixes`** — ветка, из которой собран выкат 11.12.2026, совпадает с `main`.

## На чём остановились

Активного плана нет. Открытые хвосты:

- [MVP-лендинг](plans/2026-06-17-mvp-portfolio-landing.md) — `приостановлен`:
  добрать лупы для `lascana` и `bmw-f74`, замеры K6. Для лупов нужны мастер-видео с Drive.
- [Фаза 2 — админка Keystatic](plans/2026-06-26-phase2-admin-keystatic.md) —
  `приостановлен`: P0 пройден, P1 не начат (GitHub-mode + auth, singleton-ы
  about/contact, CSP).
- Мелочи: прямой апостроф в «Let's build the next scene.» (типографский `’`
  предложен, решение за Дмитрием); 6 уязвимостей в `npm audit`
  (next / sharp / postcss / nanoid) — лечатся обновлением Next, `npm audit fix --force`
  вслепую не запускать: он поднимает мажорную версию Next.

## Как восстановить

Проще всего — сказать Claude: «Восстанови проект Виктория по ARCHIVE.md».

Вручную, в Терминале:

```sh
mkdir -p ~/Websites/"Vika's Website" && cd ~/Websites/"Vika's Website"
git clone https://github.com/mcpirita/project-viktoria.git "Project Виктория"
cd "Project Виктория"
npm install
npm run dev        # → http://localhost:3000
```

Путь лучше сохранить прежним — `~/Websites/Vika's Website/Project Виктория`:
на него завязаны `.mcp.json` и история сессий Claude.

**Локальные файлы** (с Drive, папка `Локальные файлы проекта/`), по необходимости:

- `mcp.json` → в корень проекта как `.mcp.json` — Playwright MCP, чтобы Claude
  проверял сайт в браузере;
- `vercel/` → как `.vercel/` — нужен только для Vercel CLI, выкат идёт через GitHub
  и без него;
- `research/*` → в `research/`.

**Медиа** — только когда нужны (новые лупы, новые работы). Скачать `Commercials/`
и `loop-masters/` с Drive в `~/Websites/Vika's Website/`. Скрипты по умолчанию ищут
`~/Downloads/Commercials`, поэтому путь передавать явно:

```sh
npx tsx scripts/import-media.ts "$HOME/Websites/Vika's Website/Commercials"
npx tsx scripts/make-loops.ts "$HOME/Websites/Vika's Website/loop-masters"   # пакетом
```

`scripts/import-use-this.ts` путь не принимает — читает `~/Downloads/Commercials`
(константа `SOURCE_ROOT`). Для видео нужен `ffmpeg` (`brew install ffmpeg`).

## Подводные камни

- **Push в `main` = выкат на живой сайт.** Эксперименты — только в отдельной ветке.
- **Tailwind v4:** CSS-переменная в классе пишется в круглых скобках —
  `bg-(--color-maroon)`, а не `bg-[--color-maroon]`. Квадратный вариант (синтаксис v3)
  молча компилируется в невалидный CSS: из-за этого сайт с июня по декабрь 2026
  работал без половины стилей — заголовки 16px, без полей и цветов.
- **Turbopack держит кэш CSS в `.next/dev`:** если правка `globals.css` не доезжает
  до браузера — `rm -rf .next`.
- **Next.js 16** — сверяться с `node_modules/next/dist/docs/`.
- Node на момент консервации — v24.14.1 (минимум по `package.json` — 20.9).
