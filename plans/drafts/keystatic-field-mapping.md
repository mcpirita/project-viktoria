# Keystatic ↔ Zod: спека маппинга полей `workSchema`

> Артефакт под-агента **[C]** Фазы 2. READ-ONLY анализ, кода не трогаем.
> Цель: задать поля Keystatic-коллекции так, чтобы её JSON-выход проходил
> `workSchema.safeParse` (`src/lib/schema.ts`) — финальный гейт на `next build`
> (см. `loadAllWorks` в `src/lib/works.ts`, строки 265–270).

## 0. Вводные (что подтверждено в репозитории)

- Keystatic **ещё не установлен** (нет `keystatic.config.*`, нет зависимости в `package.json`). Стартуем с чистого листа — спека ни с чем не конфликтует.
- Контент: 16 работ в `src/content/works/<slug>/index.json`, форма `data: 'json'`, одна работа = одна папка.
- Реально встречающиеся формы данных (из живых файлов):
  - `credits` целиком **опускается** в части файлов (Zod `.default({})` подхватывает) — Keystatic-`object` так не умеет, всегда пишет ключ. См. §4 (риск C1).
  - `cover` встречается (`adidas-tommy-cash`, `maison-margiela-tommy-cash`) — это базовое имя кадра из `final`.
  - `loopStart` встречается (`tommy-cash-eurovisioon: 110`, `bolt-interview: 6`).
  - `featured: true` — **не встречается ни в одном файле** (главная сейчас падает на «первые N по order», см. `getFeatured`).
  - `slug` внутри `index.json` — **не задан нигде**, всегда выводится из имени папки (`work.slug ?? dir`, works.ts:274).
  - `production` иногда `""`, иногда отсутствует, иногда заполнен — все три варианта валидны (`.default("")`).

Целевая коллекция Keystatic (псевдокод, **проверить точные имена в spike [D]**):

```ts
collection({
  label: 'Works',
  slugField: 'title',                 // см. §A — кандидат, не финал
  path: 'src/content/works/*/',
  format: { data: 'json' },
  schema: { /* поля ниже */ },
})
```

---

## 1. Таблица маппинга — поле за полем

Колонка «JSON-выход» = что Keystatic запишет в `index.json`; должно совпадать с тем, что ждёт Zod.

| Zod-поле | Zod-тип | Keystatic-поле | Ключевые настройки | JSON-выход |
|---|---|---|---|---|
| `title` | `z.string().default("")` | `fields.text` | `{ label:'Title', defaultValue:'' }` (single-line) | `"Deichmann"` / `""` |
| `client` | `z.string().min(1)` | `fields.text` | `{ label:'Client', validation:{ length:{ min:1 } } }` — **обязательное** | `"Adidas"` |
| `production` | `z.string().default("")` | `fields.text` | `{ label:'Production / Agency', defaultValue:'' }` | `"Bubbles Film · Nafta"` / `""` |
| `category` | `categorySchema = z.enum(CATEGORIES)` | `fields.select` | `options` = все 8 из `CATEGORIES`, `defaultValue:'commercial'` (см. §1.1) | `"commercial"` |
| `role` | `z.string().default("")` | `fields.text` | `{ label:'Victoria's role', defaultValue:'' }` | `"Production Designer"` / `""` |
| `credits` | `z.object({7 optional text}).default({})` | `fields.object` | объект из 7 `fields.text`, каждый `validation:{ length:{ min:0 } }`/без — все опциональны (см. §4 C1) | `{ "director":"…", "dop":"…" }` |
| `cover` | `imageRefSchema.optional()` = `z.string().min(1).optional()` | `fields.text` (v1) — см. §B | `{ label:'Cover frame', description:'имя кадра из final/process' }` | `"tommy-cash-x-adidas-2"` или ключ отсутствует |
| `final` | `z.array(z.string().min(1)).default([])` | `fields.array(fields.text())` | `itemLabel` по значению; см. §B про связь с картинками | `["still-01","still-02"]` |
| `process` | `z.array(z.string().min(1)).default([])` | `fields.array(fields.text())` | то же | `[]` |
| `video` | `z.string().refine(URL\|/path.mp4).optional()` | `fields.text` | `{ label:'Video URL or /path', validation? }` (см. §4 C4) | `"https://youtube…"` / `"/works/x/p.mp4"` / отсутствует |
| `loopStart` | `z.number().min(0).default(0)` | `fields.integer` | `{ defaultValue:0, validation:{ min:0 } }` (см. §4 C2) | `0` / `110` |
| `order` | `z.number().int().default(0)` | `fields.integer` | `{ defaultValue:0 }` | `10` |
| `featured` | `z.boolean().default(false)` | `fields.checkbox` | `{ defaultValue:false }` (см. §C) | `true` / `false` |
| `slug` | `z.string().regex(kebab).optional()` | **не как обычное поле** — `slugField` (см. §A) | НЕ писать в JSON; полагаться на имя папки | (ключ отсутствует) |

### 1.1 `category` — точный список options

`CATEGORIES` (schema.ts:28): порядок важен (= порядок меню). Keystatic `fields.select` хочет `[{ label, value }]`. Value **должно совпадать байт-в-байт** с enum:

```
commercial, costume, set-props, music-video, theater, editorial, film, art
```

Внимание на дефисы: `set-props`, `music-video` — value именно с дефисом (это и enum, и kebab). `defaultValue` — `'commercial'` (первый, самый частый). Если Keystatic запишет value, которого нет в enum, Zod упадёт с `Invalid enum value` — но `select` не даст ввести произвольное, риск только при ручном рассинхроне списка (см. §4 C5).

---

## 2. Поля, которых НЕТ в Keystatic-схеме (и не должно быть)

Эти поля `ResolvedWork` **вычисляются в `works.ts`**, в `index.json` их писать нельзя:

- `loopSrc` — автодетект по файлам/манифесту (`resolveLoop`, works.ts:168). Keystatic про лупы знать не должен.
- `final[].meta` / `process[].meta` (`ResolvedImage`) — подмешиваются из `works.manifest.json` (`resolveImages`). В `index.json` `final`/`process` — голые строки, как и сейчас. Keystatic пишет строки — совпадает.
- вычисленный `slug` в `ResolvedWork` — это рантайм-поле, не файловое.

Вывод: Keystatic-схема описывает **только** 14 полей `workSchema`, из них `slug` — через `slugField`, а не как обычное поле.

---

## 3. Три нетривиальных места

### §A. `slugField` / именование папки

**Факты.** `path: 'src/content/works/*/'` → Keystatic берёт slug записи как **имя папки**. В `works.ts:274` slug сайта = `work.slug ?? dir ?? slugify(title)` — то есть приоритет у явного поля `slug` в JSON, но его нигде нет, поэтому де-факто **slug = имя папки**. Zod-поле `slug` опционально и валидируется regex `^[a-z0-9]+(?:-[a-z0-9]+)*$` (kebab-case) **только если присутствует**.

**Проблема.** Keystatic `slugField` указывает на **существующее текстовое поле** схемы, из которого генерится slug. Если указать `slugField: 'title'`, Keystatic возьмёт slug из `title` — но у нас `title` часто **пустой** (`""` у adidas-tommy-cash, delta, maison-margiela). Пустой title → Keystatic не сможет сгенерить имя папки. Указать `slugField: 'client'` — `client` всегда непустой (`min(1)`), но он содержит точки/пробелы/`·` (`"Adidas · Tommy Cash"`, `"Delta Air Lines"`) — Keystatic сам слагифицирует в kebab, но результат (`adidas-tommy-cash`, `delta-air-lines`) **не обязан совпасть** с уже существующими папками (`adidas-tommy-cash` совпало бы, а `delta` — нет, папка зовётся `delta`, а не `delta-air-lines`).

**Рекомендация (v1).**
1. **НЕ писать `slug` внутрь `index.json`.** Оставляем как сейчас — источник slug = имя папки. Это уже работает и Zod-`slug` (optional) не активируется → regex не может упасть.
2. `slugField` указать на `client` (единственное гарантированно непустое поле), приняв, что Keystatic-слагификация ≠ текущие папки. Это влияет **только на создание НОВЫХ работ** Викторией: новая папка получит имя из client. Существующие 16 папок Keystatic **не переименовывает** (он трогает только slug при создании/ручном изменении). Расхождение «папка `delta` vs client `Delta Air Lines`» сохраняется без вреда: сайт читает slug из имени папки, ему всё равно.
3. **Альтернатива (предпочтительно, проверить в spike):** добавить в Keystatic-схему **отдельное обязательное поле** (например псевдо-`title`-для-slug или сам `slug`) и сделать его `slugField`, чтобы Виктория явно задавала kebab-имя при создании. Но тогда Keystatic **запишет это поле в JSON** → если это поле `slug`, оно попадёт под Zod-regex. Это ок (regex проверит kebab), но дублирует истину (slug в файле И имя папки). Keystatic умеет хранить slug **в имени папки, а не в файле** — это и есть наш кейс с `path: '.../*/'`. **Надо проверить (spike D1):** пишет ли Keystatic `slugField`-значение внутрь `data`-файла, или только в имя папки. По докам — для `path` со `*` slug идёт в имя директории и **не** дублируется в JSON; но это ключевой момент, эмпирически подтвердить.

**Риски.**
- Если Keystatic всё же пишет slug в JSON и это поле `slug` — оно должно быть kebab-case, иначе Zod упадёт. Keystatic-слагификация даёт kebab → совместимо, но проверить пограничные (юникод в client `·`).
- Рассинхрон «имя папки ≠ человеческое имя» косметический, на рендер не влияет.

### §B. Cover-select из существующих кадров

**Факты.** `cover` (schema.ts:95) — **базовое имя одного кадра** из `final`/`process` (напр. `"tommy-cash-x-adidas-2"`). Сами картинки лежат в `public/works/<slug>/`, заливаются **скриптами** (`import-media.ts`), они **вне модели Keystatic** — Keystatic про эти файлы ничего не знает. `pickCover` (логика по комментарию schema.ts:90–94 и works.ts) при отсутствии `cover` берёт первый рендерящийся кадр.

**Что реально в Keystatic, а что нет (честно):**

- **(а) `fields.select` с динамическими options из других полей (`final`/`process`)** — Keystatic `fields.select` принимает **статический** массив `options`. **Динамические options, зависящие от значения соседнего поля, из коробки НЕ поддерживаются** (нет реактивного `options: (formState) => …` в публичном API на момент знания). Значит «выпадашка, автоматически содержащая текущие final/process» — **скорее всего нельзя** напрямую. **Проверить в spike (D2).**
- **(б) `fields.text` с подсказкой** — Виктория вписывает имя кадра руками. Работает 100%, но «магических строк» легко ошибиться (опечатка → Zod примет любую непустую строку, но `pickCover`/рендер не найдут файл → битая обложка, build НЕ упадёт). Минимальная защита: `description` с инструкцией «впиши точное имя из списка final/process выше».
- **(в) `fields.image` / `fields.cloudImage`** — Keystatic умеет управлять загрузкой картинок сам (`fields.image({ directory, publicPath })`). Но это **меняет модель**: тогда картинки заливает Keystatic, а не скрипты v1, и поле хранит путь, а не базовое имя → **расходится с текущей конвенцией** (`final[]` = базовые имена без расширения, манифест-ключи и т.д.). Для v1 это слишком большой передел пайплайна (sharp/heic, деривативы, манифест) — **не рекомендуется сейчас**, кандидат на v2.

**Рекомендация (v1):** вариант **(б) — `fields.text` для `cover`** с понятным `description`. Прагматично, не ломает пайплайн картинок. Дополнительно: можно **не давать поле `cover` вовсе** и полагаться на `pickCover` (первый кадр) — тогда порядок в `final` = выбор обложки (Виктория двигает нужный кадр на первое место в `fields.array`). Это даже удобнее и убирает класс ошибок «cover указывает на несуществующее имя». Предлагаю дать **оба**: `cover` как опциональный text-override, по умолчанию пусто → работает pickCover.

**Что проверить в spike (D2):** есть ли в текущей версии `@keystatic/core` способ реактивных options (или кастомный field-view), чтобы сделать настоящую выпадашку cover из final/process. Если есть — это лучший UX; если нет — остаёмся на (б).

**Риски (б):** опечатка в имени кадра не ловится Zod (любая `min(1)` строка валидна) → обложка молча не отрендерится. Mitigation: положиться на pickCover-фолбэк (битого изображения не будет, просто возьмётся первый кадр) — это уже заложено в works.ts.

### §C. `featured` / `order` — курирование главной

**Факты.** `getFeatured` (works.ts:323): берёт `featured:true` в порядке `order`; если помеченных нет — первые `limit`(12) по `order`. Сортировка всех работ — `order ↑, затем title` (works.ts:287). Сейчас `featured` нигде не `true` → главная = первые 12 по order.

**Рекомендация:** **оставить `featured` (`fields.checkbox`) + `order` (`fields.integer`) — этого достаточно для v1.** Это ровно та модель, что уже читает код, ничего не ломает.
- `featured` checkbox — «показать на главной». Прозрачно для Виктории.
- `order` integer — число, меньше = выше. Минус: ручное проставление чисел утомительно при многих работах (надо помнить, какие заняты).

**Не усложнять, но отметить опции (на будущее, не для v1):**
- Keystatic умеет **drag-and-drop сортировку внутри `fields.array`**, но у нас работы — это **отдельные записи коллекции (папки)**, а не элементы массива. Порядок записей коллекции Keystatic из коробки **не хранит** (нет глобального «порядка коллекции» в файле). Поэтому `order`-число — корректный путь, менять его на что-то «умнее» = вводить отдельный файл-индекс порядка, что ломает «одна работа = один файл». **Не делаем в v1.**
- Совет по UX: дать `order` `description` «шаг 10 (10,20,30…), чтобы вставлять между». Это и сейчас видно в данных (`10`, `13`, `15`, `16`).

**Риск:** дубли `order` допустимы (tie-break по title), коллизий build не ловит — это by design, не проблема.

---

## 4. Совместимость с Zod — конкретные риски и закрытие

Главная угроза: Keystatic пишет ключ/тип, который Zod не ждёт → `safeParse` фейлит → **`next build` падает** (works.ts:266–270). Перечень:

| # | Риск | Где | Закрытие |
|---|---|---|---|
| **C1** | `credits`: Keystatic `fields.object` **всегда пишет объект со всеми 7 ключами** (часто как `""`), тогда как живые файлы либо опускают `credits`, либо дают частичный объект. Zod: `creativeDirector: z.string().optional()` — `""` это валидная строка (пройдёт), **отсутствие** тоже ок. → **Zod не упадёт.** Косметика: JSON станет «шумным» (7 пустых строк вместо опущенного блока). | `credits` | Безопасно для build. Если важна чистота JSON — проверить, умеет ли Keystatic `fields.object` опускать пустые подполя (вероятно нет; **spike D3**). Для v1 принять «шумный» JSON — рендер фильтрует пустые строки (показывает только заполненные, schema.ts:76). |
| **C2** | `loopStart`/`order`: Keystatic `fields.integer` при **пустом** значении пишет `null`, а Zod ждёт `number` (`.default(0)` срабатывает только на **отсутствие ключа**, НЕ на `null`). `null` → Zod `Expected number, received null` → **build падает.** | `loopStart`, `order` | Задать `fields.integer({ defaultValue: 0, validation: { isRequired: true } })` чтобы поле **никогда не было null**. **Проверить точную сигнатуру `validation.isRequired` для integer (spike D4).** Альтернатива — если Keystatic пишет ключ всегда, и пустое = `null`: добавить в Zod `.nullable()` нельзя (нам нельзя трогать схему в этой задаче, и это меняет контракт) → значит держим integer required + defaultValue. |
| **C3** | Пустой `text` пишется как `""`, а не как отсутствие ключа. Для `title`/`production`/`role` Zod `.default("")` — `""` валидна. Для `client` `min(1)` — пустой `""` **упадёт**; закрываем `validation:{ length:{ min:1 } }` на стороне Keystatic (поле обязательное). Для `cover` `optional()` + `min(1)`: пустой `""` от text-поля **упадёт** (`""` не проходит `min(1)`). | `client`, `cover` | `client`: Keystatic-required + `length.min:1`. `cover`: **либо** делать поле так, чтобы пустое = **отсутствие ключа** (Keystatic для необязательного text может писать `""` — тогда `min(1)` упадёт!). **Это реальный риск — проверить в spike (D5):** пишет ли Keystatic пустой optional text как `""` или опускает ключ. Если пишет `""` → нужно `cover` либо required+select, либо обернуть в `conditional`, либо смириться, что Виктория всегда заполняет cover. Простейший фикс v1: **не давать поле cover** (полагаться на pickCover) → класс ошибки исчезает. |
| **C4** | `video`: Zod `.refine(URL OR /path.mp4)`. Keystatic `fields.text` без валидации позволит ввести мусор → Zod-refine упадёт на build. | `video` | Дать Keystatic `validation` с regex, **зеркалящим** refine: `^https?://` ИЛИ `^/.*\.(mp4\|webm\|mov\|m4v\|ogg\|ogv)(\?.*)?$`. **Проверить, поддерживает ли `fields.text.validation` regex-паттерн (spike D6).** Если нет — оставить text + `description` с примерами, ловить ошибку на build (приемлемо: build-ошибка читаемая, formatIssues выводит сообщение refine). Плюс: video **опционально** — пустой `""` от text упадёт под refine (как cover, C3)! Значит video-поле тоже должно опускаться при пустом, либо быть в `conditional` (чекбокс «есть видео?»). **spike D5** распространяется и сюда. |
| **C5** | `category`: рассинхрон списка options Keystatic и `CATEGORIES` enum. Если кто-то добавит категорию в `schema.ts`, но не в Keystatic-конфиг — Виктория не сможет её выбрать (косметика). Обратно — если в Keystatic-options окажется value не из enum, Zod упадёт. | `category` | Держать списки рядом; build ловит value-вне-enum. См. §5 про единый источник. |
| **C6** | `final`/`process`: `z.array(z.string().min(1))`. Keystatic `fields.array(fields.text())` с пустым элементом запишет `""` → `min(1)` упадёт. | `final`,`process` | `fields.array(fields.text({ validation:{ length:{ min:1 } } }))` — запретить пустые элементы массива. Дефолт пустого массива (`[]`) Keystatic пишет как `[]` — совпадает с `.default([])`. |

### Дублируем ли мы истину (Keystatic-конфиг + Zod-схема)?

**Да, частично дублируем** — и это **осознанно приемлемо для v1.** Источников «истины формы» становится два:
1. `src/lib/schema.ts` (`workSchema`) — **финальный гейт**, падает build при расхождении.
2. Keystatic-конфиг — UI-форма + предварительная валидация.

**Как держать в синхроне (v1):** ручная сверка по этой таблице + **`next build` ловит любое расхождение** (Keystatic записал что-то, что Zod не принял → build красный). Это дёшево и надёжно для 14 полей: Zod остаётся «истиной», Keystatic — «удобный ввод, который не должен противоречить Zod».

**Вывод из единого источника (реалистичность):** Keystatic-поля **нельзя автоматически вывести из Zod-схемы** штатными средствами (нет официального `zod→keystatic` генератора; типы Keystatic-полей — собственные, не Zod). Писать свой генератор `workSchema → fields` — **оверинжиниринг для 14 полей и одной коллекции**. Рекомендация: **не выводить из единого источника**, держать оба руками, опираясь на build как на детектор рассинхрона. Пересмотреть, только если коллекций станет много.

---

## 5. Открытые вопросы для spike [D] (эмпирически проверить, НЕ выдумывать API)

> Я не уверен в точных сигнатурах ряда Keystatic-API ниже — их надо подтвердить на установленной версии `@keystatic/core`, а не по памяти.

- **D1 — slug в файле или в имени папки?** Для `path: 'src/content/works/*/'` + `format:{data:'json'}`: пишет ли Keystatic значение `slugField` **внутрь** `index.json`, или только в имя директории? От этого зависит, активируется ли Zod-`slug` regex. (Гипотеза: только имя папки, в JSON не дублируется — подтвердить.)
- **D2 — динамические options для `cover`.** Поддерживает ли текущая версия `fields.select` (или иной механизм / кастомный field-view) **options, зависящие от значений `final`/`process`** той же записи? Если нет — фиксируем `fields.text` для cover (или отказ от поля в пользу pickCover).
- **D3 — `fields.object` и пустые подполя.** Пишет ли `fields.object` для `credits` **все 7 ключей всегда** (включая пустые `""`), или умеет опускать пустые? (Не критично для build — C1 безопасен — но влияет на чистоту JSON.)
- **D4 — `fields.integer` required / поведение пустого.** Точная сигнатура запрета пустого значения (`validation: { isRequired: true }`?) и что integer пишет при пустом вводе — `null`, отсутствие ключа или `0`? Это **критично** (C2): `null` роняет build.
- **D5 — пустой optional `text`: `""` или опущенный ключ?** Для необязательных `cover` и `video`: пишет ли Keystatic пустое значение как `""` (тогда `min(1)`/`refine` **упадут**) или опускает ключ (тогда `optional()` спасает)? **Критично** — определяет, нужны ли `conditional`-обёртки или отказ от полей. Гипотеза: text пишет `""` → нужна стратегия (conditional / required / отказ от поля).
- **D6 — regex-валидация в `fields.text`.** Поддерживает ли `fields.text.validation` кастомный **pattern/regex** (для зеркалирования `video`-refine и, возможно, kebab-slug)? Точная форма (`validation: { pattern: { regex, message } }`?) — подтвердить.
- **D7 — точные имена импортов/фабрик.** Сверить актуальные имена: `collection`, `fields.text/select/array/object/integer/checkbox/conditional`, `slugField`, сигнатуры `config()` — по установленной версии и `node_modules` (проект на Next 16, версия Keystatic важна).
- **D8 — `format:{data:'json'}` и порядок/отступы ключей.** Совпадёт ли JSON Keystatic (порядок ключей, 2-space) с текущим стилем? Не ломает Zod, но влияет на git-диффы. Косметика, отметить.

---

## TL;DR маппинга

14 Zod-полей → Keystatic: `text` для строк (`title/client/production/role`), `select`=CATEGORIES для `category`, `object`(7×text) для `credits`, `array(text)` для `final/process`, `integer` для `order/loopStart`, `checkbox` для `featured`, `text` для `video`, `text` для `cover`, `slug` — через `slugField` (в JSON не писать). Истина формы — Zod (`schema.ts`), Keystatic держим вручную, build ловит рассинхрон. Главные «надо проверить»: пустые optional-поля (`cover`/`video` → `""` vs опущенный ключ, C3/D5) и `integer`-`null` (`order`/`loopStart`, C2/D4) — они реально могут уронить `next build`.
