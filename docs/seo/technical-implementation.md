# Техническое SEO: план и реализация

Статус: **план, ждёт согласования Ильи** (2026-12-09). После реализации каждый пункт получает отметку
«сделано» и ссылку на коммит. Аудит: `audit.md`, запросы: `keyword-strategy.md`.

## Архитектура (что остаётся как есть)

- Astro 7, `output: static`, деплой на Vercel из `main`. Новые страницы тоже статические.
- Главная, её дизайн, анимации и демо не меняются, кроме точечных правок ниже.
- Стили и токены из `src/styles/global.css`; правила текста из `CLAUDE.md` (украинский, без длинных тире).

## 1. Метаданные: один компонент на все страницы

`src/components/Seo.astro` (или расширение `Base.astro`) принимает `title`, `description`, `path`,
`noindex?`, `image?`, `breadcrumbs?`, `jsonLd?` и выводит:

- `<title>`, `meta description`, `link canonical` (абсолютный, со слэшем в конце);
- `meta robots` только если `noindex` (404);
- Open Graph (`og:type`, `og:url`, `og:title`, `og:description`, `og:image`, `og:image:alt`, `og:locale`);
- Twitter (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`);
- JSON-LD (раздел 4).

Главная: title меняется на `Магазин у Telegram з оплатою і Новою поштою | Cartium`, description прежний.
В H1 добавить пробел между строками (текст «Telegram, готовий» вместо «Telegram,готовий»), визуально ничего не меняется.

## 2. Индексация

| Что | Как |
|---|---|
| sitemap | `@astrojs/sitemap`: `/sitemap-index.xml`, только канонические 200-страницы, 404 исключена фильтром |
| robots.txt | `Allow: /` + `Sitemap: https://cartium.store/sitemap-index.xml`. Ничего не закрываем: приватных путей на сайте нет |
| 404 | `src/pages/404.astro`: бренд, `noindex`, ссылки на главную, демо, гайды и бот. Vercel сам отдаёт её со статусом 404 |
| Слэш | `trailingSlash: 'always'` в Astro, `"trailingSlash": true` в `vercel.json`: `/guides` → 308 → `/guides/` |
| Дубли | `/index.html` → 308 → `/` в `vercel.json`; `?utm_*` остаются 200 с canonical на чистый адрес |
| www | `www.cartium.store` → 308 → `https://cartium.store/` в настройках доменов Vercel. Сейчас www привязан к другому проекту («Modern Store»). **Нужен Илья** |
| Ресурсы | CSS/JS/картинки не закрыты в robots, проверяется в Search Console → «Проверка URL» |

## 3. Редиректы

Карта редиректов (живёт здесь, обновлять при любом переносе URL):

| Откуда | Куда | Код | Где | Статус |
|---|---|---|---|---|
| `http://cartium.store/*` | `https://cartium.store/*` | 308 | Vercel (авто) | работает |
| `https://www.cartium.store/*` | `https://cartium.store/*` | 308 | Vercel → Domains | **нужен Илья** |
| `/index.html` | `/` | 308 | `vercel.json` | план |
| `/<path>` без слэша | `/<path>/` | 308 | `vercel.json` `trailingSlash` | план |
| `bhy4uk.github.io/cartium-website/` | — | — | Pages уже отдаёт 404; редирект с github.io невозможен | ок |

Широких редиректов «всё на главную» нет и не будет. Цепочек нет: каждый редирект одношаговый.

## 4. Structured data

На всех страницах один граф `@graph`:

- `Organization` (`@id: https://cartium.store/#org`): name, url, logo, `sameAs` (бот, поддержка, docs).
  Без адреса, телефонов и наград: их нет в источниках.
- `WebSite` (`@id: #website`): name, url, `inLanguage: uk`, `publisher → #org`. Без SearchAction: поиска на сайте нет.
- `SoftwareApplication` на главной: name, `applicationCategory: BusinessApplication`,
  `operatingSystem: Telegram`, `offers` из `PLANS` (цена в USD в месяц, `url` на `/#pricing`, а не в
  Telegram), `publisher → #org`. **Без `aggregateRating` и `review`**: их нет. Это значит, что
  rich-сниппета приложения не будет; разметка всё равно помогает Google и AI-ответам понять продукт.
- `BreadcrumbList` на внутренних страницах.
- `Article` (headline, dateModified, author → `#org`) на гайдах.
- `FAQPage` не добавляем: с мая 2026 Google не показывает FAQ-сниппеты, а польза для понимания уже
  закрыта видимым текстом FAQ.

Проверка: Rich Results Test и validator.schema.org по каждой странице, результат в `audit.md` → финал.

## 5. Новые страницы

См. `keyword-strategy.md`: `/telegram-bot-dlya-magazynu/`, `/oplata-v-telegram/`,
`/nova-poshta-dlya-telegram-magazynu/`, `/guides/` и первый гайд `/guides/yak-stvoryty-magazyn-u-telegram/`.

Общая раскладка: Nav (якоря ведут на `/#…`), H1 + лид + CTA, 3–5 смысловых блоков с реальными
экранами из `src/assets/shots` (только демо-магазин, вымышленные данные), блок «що далі» с
внутренними ссылками, финальный CTA, Footer. Факты только из `config.ts`, BRIEF и docs.cartium.store.
Без отзывов, чисел клиентов и логотипов.

## 6. Производительность

Цель: TBT на мобильном < 600 мс без потери анимаций. Шаги по порядку, после каждого замер Lighthouse:

1. Отложить инициализацию тяжёлых сцен ниже первого экрана (демо, Showcase, ChatStory, Growth) до
   `requestIdleCallback` / появления секции рядом с экраном, а не на старте.
2. Убрать forced reflow в `main.ts` (~90 мс): собирать замеры до записи стилей.
3. `content-visibility: auto` только для секций без ScrollTrigger-pin (Faq, Compare, Footer),
   с `contain-intrinsic-size`, чтобы не было CLS.
4. Проверить, нужны ли все 5 начертаний шрифта до первого экрана (сейчас прелоад 2, это правильно).

Если шаг ломает анимацию или демо, он откатывается.

## 7. Аналитика

Отдельно в `analytics-events.md`.

## 8. Международное SEO

Язык один (`uk`), hreflang не нужен. `og:locale uk_UA` уже есть. Автоперенаправления по IP нет и не будет.
