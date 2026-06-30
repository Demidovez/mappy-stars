# Монетизация кредитов и защита от скриншотов — research notes

Документ для внутреннего ресерча. Решение о рефакторинге принимается отдельно.

Состояние кодовой базы на момент записи: кредиты списываются **только за экспорт** (`export_debit`, по умолчанию 200 кредитов). Расширенные функции частично закрыты тарифом **Plus**, а не кредитами.

---

## 1. Текущая модель

### Списание кредитов

| Операция                 | Стоимость                           | Где в коде                                                               |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------ |
| Экспорт PNG/PDF          | `CREDITS_EXPORT_COST` (default 200) | `export-service.ts` → `creditsService.debitCredits(..., "export_debit")` |
| Refund при failed export | возврат той же суммы                | `export_refund`                                                          |

Других `CreditReason` для списания у пользователя нет.

### Начисление

| Событие         | Кредиты (default)            |
| --------------- | ---------------------------- |
| Signup (FREE)   | 500                          |
| Plus (one-time) | 5000                         |
| Top-up          | 2000 за $4 (только для Plus) |

### Ограничения по тарифу Plus (не кредиты)

| Ограничение      | FREE                 | PLUS                    |
| ---------------- | -------------------- | ----------------------- |
| Проекты          | 1                    | без лимита              |
| Галерея          | 10 файлов, до 10 MiB | 1000 файлов, до 300 MiB |
| PDF-экспорт      | нельзя               | можно                   |
| Докупка кредитов | нельзя               | можно                   |

Константы: `projects-limits.ts`, `user-images-limits.ts`, `export-service.ts` (PDF gate).

### Rate limits (не монетизированы)

- Экспорт: 5 jobs / 10 минут на пользователя
- Загрузка изображений: 30 / 60 с

### Маркетинг vs реальность

В UI уже написано, что кредиты — «за скачивания и расширенные функции» (`editor.ts`), но **расширенные функции сейчас завязаны на Plus**, а не на кредиты.

---

## 2. За что можно снимать кредиты дополнительно

### 2.1. Экспорт (уже есть — можно дифференцировать)

Самый естественный расход: тяжёлый серверный рендер (SVG → PNG/PDF через resvg/pdf-lib).

Идеи поверх текущего:

- **PNG дешевле, PDF дороже** (сейчас PDF ещё и заблокирован без Plus — можно оставить Plus как «включено», а для Free продавать PDF за больше кредитов).
- **Дороже за большой постер** — размер canvas до 100 000 px; печатные A3/A2/A1/A0 тарифицировать по площади.
- **Повторный экспорт** того же проекта — уже списывается каждый раз; можно явно позиционировать как «плата за финальный файл», а не за редактирование.

### 2.2. Квоты вместо жёсткого Plus

- **Дополнительный проект** — 2-й и 3-й проект на Free за N кредитов (создание или дублирование).
- **Слот в галерее** — загрузка 11-го изображения на Free за кредиты.
- **Большой файл** — загрузка >10 MiB на Free за кредиты (на Plus уже до 300 MiB).

Плюс для пользователя: не нужен Plus ради одного лишнего проекта или одной картинки.

### 2.3. «Премиум»-функции редактора

Сейчас **весь редактор бесплатный** — star-map со всеми слоями, кольца, divider-паттерны, фон, координаты, кадр и т.д.

Можно ввести **pay-per-export** (не блокировать редактор):

- **Слои star-map**: планеты, DSO, названия созвездий, galactic plane — «включено в экспорт за +X кредитов».
- **Декоративные кольца** (`mapRingFrames`).
- **Паттерны divider** — базовые бесплатно, сложные за кредиты.
- **Кастомные изображения** в постере — если в экспорте есть `image` из галереи, +кредиты.

Удобная модель: **редактировать можно всё**, кредиты списываются **в момент экспорта** с разбивкой по «премиум-слоям» в постере.

### 2.4. Серверные операции с реальной стоимостью

- **Генерация star-map на сервере** — jsdom + d3-celestial; preview почти бесплатен для владельца. Можно лимитировать бесплатные server-side refresh.
- **Продление гостевого проекта** — токен сейчас 30 дней (`GUEST_PROJECT_TOKEN_TTL_DAYS`).

### 2.5. Форматы и лицензии (если появятся)

- SVG/векторный экспорт — отдельный дорогой job.
- Коммерческая лицензия на файл.
- Водяной знак на Free-экспорте (сейчас водяного знака нет).

### 2.6. Что лучше не тарифицировать кредитами

- Редактирование, autosave, undo/redo — иначе редактор ощущается урезанным.
- Базовый star-map (дата/место/звёзды) — core value продукта.
- Мелкие UI-действия (переименование, сортировка слоёв).

### 2.7. Практичная стратегия (если выбирать 2–3 пункта)

1. Оставить экспорт главным sink'ом кредитов, но сделать **градацию**: PNG / PDF / большой размер / премиум-слои в одном чеке при export.
2. Перевести квоты в **«кредиты ИЛИ Plus»**: лишний проект, лишнее фото, PDF.
3. **Не трогать редактор** — монетизировать **момент ценности** (финальный print-ready файл).

Для новых списаний понадобятся новые `CreditReason` (например `project_slot_debit`, `gallery_slot_debit`, `export_premium_layers`) и точки вызова на сервере. Сейчас единственная точка списания — `export-service.ts`.

Инфраструктура уже есть: `credits-service.ts`, ledger в `credit_transactions`, pricing через `GET /api/billing/me`.

---

## 3. Проблема скриншотов

### Суть

Если в редакторе всё разрешено, часть пользователей настроит постер и сделает скриншот, не тратя кредиты на экспорт.

### Что в архитектуре сейчас

Редактор и экспорт живут в **одном координатном пространстве** — poster-пикселях (A3 ≈ 3508×4961 при 300 dpi).

`CanvasStage` при `zoom = 1`:

```tsx
width: `${project.config.width * zoom}px`,
height: `${project.config.height * zoom}px`,
```

Слои: `element.x * zoom`, шрифт `fontSize * layoutZoom`. В DOM лежит **полноразмерный макет**, уменьшенный zoom'ом под экран.

**Дыра:**

| Способ                               | Результат                                               |
| ------------------------------------ | ------------------------------------------------------- |
| Скриншот viewport при fit-to-screen  | Низкое качество — ок для соцсетей, не для печати        |
| Zoom до 8× (`MAX_ZOOM`)              | Выше разрешение                                         |
| DevTools «Capture node» при zoom = 1 | Почти print-ready (~3508×4961 CSS px)                   |
| Star-map в preview                   | SVG в DOM (`StarMapPreview`), масштабируется без потери |
| Фото в preview                       | **Полный файл** (`fetchUserImageBlob`), не thumb        |

Экспорт — отдельный серверный пайплайн (`renderProjectSvg` → resvg → PNG/PDF). Скриншот его не заменяет по качеству для обычного пользователя, но **технически подкованный** может обойти оплату.

Star-map на сервере для preview генерится с `STAR_MAP_SERVICE_MASTER_WIDTH_PX = 600`, но в DOM SVG растягивается на размер элемента.

### Правильная стратегия

**Не бороться со скриншотом на 100%** (невозможно без убийства UX). **Сделать экспорт единственным разумным путём к print-ready файлу.**

| Скриншот                           | Экспорт                            |
| ---------------------------------- | ---------------------------------- |
| Разрешение экрана                  | 300 dpi, полный размер постера     |
| Нет PDF                            | PDF для типографии                 |
| UI, рамки выделения, фон редактора | Чистый файл                        |
| Нет гарантии при печати            | Серверный рендер (resvg + pdf-lib) |
| Preview может отличаться от финала | Тот же пайплайн, что у печати      |

Массовый пользователь для **печати подарка** всё равно экспортирует. Скриншоты — сегмент «Stories / мессенджер»; его можно отпустить или монетизировать дешевле.

### Варианты решений (от мягкого к жёсткому)

#### A. Принять «preview tier» (база)

- Редактор = макет
- Экспорт = файл для печати

Копирайт: «Для печати A3 нужен экспорт — скриншот будет размытым при увеличении».

#### B. Бесплатный low-res экспорт вместо скриншота (Canva-модель)

- **Preview export** — например 1200 px по длинной стороне + лёгкий watermark — бесплатно или дёшево (50 кредитов)
- **Print export** — полное разрешение — 200 кредитов

Те, кто делал бы скриншот, качают файл у вас; за печать платят.

#### C. Watermark только в редакторе / на preview export

Диагональный «Mappy Stars · Preview» поверх canvas в UI; снимается только на платном export.

#### D. Технически урезать preview (см. раздел 4)

Не держать print-ready разрешение в DOM.

#### E. Не делать

- Блокировать слои/функции в редакторе.
- `user-select: none`, запрет ПКМ.
- Кредиты за каждое изменение star-map.

### Модель кредитов с учётом скриншотов

```
Редактирование     → бесплатно (всегда)
Preview PNG        → 0–50 кредитов (watermark / low-res)
Print PNG          → 200 кредитов
Print PDF          → 200–300 кредитов (или Plus + кредиты)
```

Plus = снятие квот (проекты, галерея) + PDF/top-up, а не «разблокировка кнопок в редакторе».

---

## 4. Техническое урезание preview (подробно)

### 4.1. Идея: два мира координат

Разделить **логические координаты** (save/export) и **координаты отображения** (только canvas).

```
┌─────────────────────────────────────────────────────────┐
│  Editor state (не меняется)                             │
│  poster: 3508 × 4961 px                                 │
│  element.x/y/width/height в poster space                │
│  → save, export, inspector — всё как сейчас             │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│  Display space (новое)                                  │
│  poster на экране: max ~1200 px по длинной стороне       │
│  + zoom пользователя (0.05…8)                           │
│  → только React canvas, не попадает в export            │
└─────────────────────────────────────────────────────────┘
```

**Принцип:** в браузере никогда не существует bitmap/SVG размером 3508×4961. Потолок preview — например **1200–1600 px** по длинной стороне (`PREVIEW_MAX_EDGE_PX`).

Скриншот тогда физически не может дать print-ready файл, даже через DevTools.

### 4.2. Canvas stage — display scale

```ts
displayScale = Math.min(1, PREVIEW_MAX_EDGE_PX / Math.max(posterWidth, posterHeight));
// A3: 1200 / 4961 ≈ 0.24

effectiveScale = zoom * displayScale;
```

Везде в canvas для **размеров и позиций в CSS** — `effectiveScale` вместо `zoom`:

| Было                           | Стало                        |
| ------------------------------ | ---------------------------- |
| stage `width = posterW * zoom` | `posterW * effectiveScale`   |
| `left = element.x * zoom`      | `element.x * effectiveScale` |
| `fontSize * layoutZoom`        | `fontSize * effectiveScale`  |

**Drag/resize:** движение мыши в poster space — делить на `effectiveScale`. Reducer не меняется.

Затронутые области кода (ориентир):

- `CanvasStage.tsx` — размеры stage
- `layer-style.ts` — `layerOuterFramePlacementStyle`
- `element-geometry.ts` — `posterOverflowMaskStyle`
- `useElementDrag.ts`, `useElementResize.ts`, `useCanvasView.ts` — hit-testing и координаты
- `TextPreview`, `DatePreview`, `CoordinatesPreview` — `layoutZoom` → `effectiveScale`

### 4.3. Star-map в preview

Сейчас: skeleton 600 px → client bake → SVG в DOM → растягивание на элемент.

**Вариант A — растр с потолком (проще):**  
skeleton → bake → `canvas.toDataURL()` с `maxEdge = min(elementDisplayPx, 1200)`. В DOM — `<img>`, не SVG.

**Вариант B — SVG с жёстким viewBox:**  
`width/height` в preview не больше 1200 px.

**Экспорт без изменений:** `getStarMapSvgWithOverrides` → полный SVG в `element-renderers.ts`.

Файлы: `StarMapPreview.tsx`, `star-map-service.ts`, API `GET .../star-map/preview`.

### 4.4. User images — только thumbs в редакторе

API уже есть:

- `/api/user-images/[id]/thumb` — WebP, max edge 256 px
- `/api/user-images/[id]/file` — оригинал

Сейчас в preview: `useUserImageObjectUrl` → `fetchUserImageBlob` (полный файл).

Нужно: canvas → thumb (или до 512–1024 при сильном zoom); export → `readFileBufferForOwner` как сейчас.

Файлы: `useUserImageObjectUrl.ts`, `ImagePreview.tsx`, `PosterCanvasBackground.tsx`.

### 4.5. Текст, divider, frame

Рендер в display space. При `displayScale ≈ 0.24` на экране ~24% от print size — для редактирования достаточно.

### 4.6. Zoom и чёткость

1. Базовый cap — 1200 px по длинной стороне постера (в display space).
2. Zoom масштабирует уже урезанный canvas, не poster 1:1.
3. Опционально progressive: при `zoom > 2` подгружать star-map растр 2× (до потолка 1600), но **никогда** до 3508.

Можно снизить `MAX_ZOOM` (сейчас 8) в display space.

### 4.7. Поток данных

```
Editor state (poster px)
    ├── Canvas preview (capped displayScale + thumbs + raster star-map)
    │       └── screenshot max ~1200–2400 px → NOT print ready
    └── Export pipeline (unchanged)
            └── full res PNG/PDF → credits
```

### 4.8. Что не трогать

- `entities/project`, reducer, autosave, guest flow, inspector
- `export-service.ts`, `artifact-generator.ts`, `project-renderer.ts`, `element-renderers.ts`
- Координаты в poster px в БД и API

Preview и export **намеренно расходятся** по качеству (как Figma: экран ≠ export).

### 4.9. Побочные эффекты

| Плюс                     | Минус                                   |
| ------------------------ | --------------------------------------- |
| Скриншот ≠ печать        | WYSIWYG не 100%                         |
| Меньше памяти в браузере | Сложнее math drag/resize                |
| Меньше трафика (thumbs)  | Тесты: zoom, retina, mobile             |
| Дешевле star-map preview | «Wow» при первом export — смягчить copy |

Смягчение разрыва WYSIWYG: редкий бесплатный server preview 800 px с watermark (отдельная фича).

### 4.10. Порядок внедрения

1. **`displayScale` в canvas** — самый большой эффект.
2. **Thumbs для image/background** — быстро, API есть.
3. **Star-map raster cap в preview** — закрывает векторную дыру.
4. **Снизить MAX_ZOOM** в display space — опционально.

Константа `PREVIEW_MAX_EDGE_PX = 1200` в shared config. **Не поднимать cap для Plus** — иначе снова дыра; качество только через export.

### 4.11. Числа для ориентира

| Сценарий                  | Примерная ширина |
| ------------------------- | ---------------- |
| A3 print @ 300 dpi        | ~3508 px         |
| Preview cap               | 1200 px          |
| Скриншот Retina 2× от cap | ~2400 px         |
| Instagram                 | достаточно       |
| A3 в типографии           | недостаточно     |

Разрыв ~3× по линейному размеру (~9× по детализации площади) — то, что продаётся за кредиты.

---

## 5. Связанные файлы в репозитории

| Тема              | Файлы                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Billing / credits | `docs/08-billing.md`, `credits-config.ts`, `credits-service.ts`, `export-service.ts`           |
| Export            | `docs/05-export.md`, `artifact-generator.ts`, `project-renderer.ts`                            |
| Editor canvas     | `CanvasStage.tsx`, `CanvasElementLayer.tsx`, `layer-style.ts`, `constants.ts` (`MAX_ZOOM = 8`) |
| Star-map preview  | `StarMapPreview.tsx`, `star-map-service-payload.ts` (`STAR_MAP_SERVICE_MASTER_WIDTH_PX = 600`) |
| User images       | `docs/07-user-images.md`, `useUserImageObjectUrl.ts`, `user-images-limits.ts`                  |
| Project limits    | `projects-limits.ts` (`FREE_MAX_PROJECTS = 1`)                                                 |
| Poster dimensions | `poster-dimensions.ts`, default A3 @ 300 dpi                                                   |

---

## 6. Открытые вопросы для решения

- [ ] Оставляем только export за кредиты или вводим градацию (preview / print / PDF)?
- [ ] Plus остаётся gate для PDF и квот или часть квот переводим в «кредиты ИЛИ Plus»?
- [ ] Нужен ли watermark в UI или достаточно display scale?
- [ ] Значение `PREVIEW_MAX_EDGE_PX` (1200 vs 1600)?
- [ ] Нужен ли бесплатный low-res export как альтернатива скриншоту?
- [ ] Делаем ли рефакторинг preview (display scale + thumbs + raster star-map)?

---

_Документ создан по итогам внутреннего обсуждения. Не является решением о внедрении._
