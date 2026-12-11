# SEO-аудит cartium.store

Снято 2026-12-09 с живого сайта `https://cartium.store/` (Vercel) и с `main` @ `778ce51`.
Инструменты: curl (заголовки, статусы, редиректы), локальный Lighthouse 13 (мобильный профиль,
Chrome headless), разбор собранного `dist/index.html`, подсказки Google (autocomplete, `gl=ua`).
PageSpeed Insights API в день аудита отказал по квоте, поэтому полевых данных CrUX нет:
у сайта, скорее всего, ещё мало трафика для CrUX.

Предыдущий аудит (`docs/AUDIT-marketing-seo.md`, 2026-10-30) писался, когда сайт жил на github.io.
Домен с тех пор есть, часть пунктов закрыта, часть осталась.

## Итог в пяти строках

1. **Фундамент хороший.** Статическая сборка Astro: весь текст есть в исходном HTML без JavaScript,
   один H1, canonical, OG, `lang="uk"`, адаптивные AVIF/WebP с размерами. Lighthouse: SEO 100,
   Accessibility 100, Best Practices 100.
2. **Сайт = одна страница.** Нет sitemap, нет 404-страницы (Vercel отдаёт голый текст), нет страниц
   под отдельные задачи продавца. Одна страница не возьмёт больше одного-двух кластеров запросов.
3. **`www.cartium.store` отдаёт чужое приложение** «Modern Store» (Next.js, `noindex`, «Not Found»
   со статусом 200). Это не редирект на основной домен: склейки хостов нет.
4. **Аналитики нет вообще.** Ни GA4, ни GTM, ни событий, ни UTM. Воронку «поиск → сайт → бот» сейчас
   измерить нельзя.
5. **Скорость: загрузка быстрая, интерактивность тяжёлая.** LCP 1,3 с, CLS 0, но TBT 1 590 мс и
   7 с работы главного потока на мобильном (Style & Layout 2,4 с). Это риск по INP.

## Что проверено и что найдено

| Область | Состояние | Приоритет |
|---|---|---|
| Рендеринг | SSG (Astro, `output: static`). Контент в HTML, JS только анимация и демо | ок |
| `<title>` | «Cartium: магазин у Telegram, готовий за вечір» (46 симв.) | P2: усилить под запрос |
| Description | 147 симв., конкретика (оплаты, ТТН, 14 днів) | ок |
| Canonical | `https://cartium.store/`, абсолютный, совпадает с адресом | ок |
| Дубли URL | `/index.html` и `/?utm_*` отдают 200, но с canonical на `/` | ок (canonical решает) |
| HTTP → HTTPS | `http://cartium.store/` → 308 → `https://cartium.store/` | ок |
| www | `https://www.cartium.store/` 200, другой сайт («Modern Store», `noindex`) | **P0** |
| robots.txt | `Allow: /`, без строки `Sitemap:` | P1 |
| sitemap.xml | 404 | P1 |
| 404 | Голый текст Vercel `404: NOT_FOUND`, без навигации и бренда | P1 |
| H1 / заголовки | Один H1, 9 H2 в порядке секций. В H1 текст склеен «Telegram,готовий» (нет пробела между строками-span) | P2 |
| Alt | 40 `<img>`: 20 с осмысленным alt, 20 декоративных с пустым alt (картинки внутри демо, дублируют подписи) | ок |
| Размеры картинок | у всех растровых есть width/height, 36 из 40 lazy, hero eager + `fetchpriority` | ок |
| Schema.org | Один `SoftwareApplication` c тремя `Offer`. Нет `Organization`, `WebSite`. `offers.url` ведёт в Telegram | P1 |
| FAQ-разметка | Нет. С мая 2026 Google не показывает FAQ-сниппеты; разметка полезна только для понимания страницы | P3 |
| OG / Twitter | og:title/description/image 1200×630, `summary_large_image` | ок, нет `og:image:alt`, `twitter:title` берётся из OG |
| Фавиконки | svg, ico, apple-touch-icon. Нет `site.webmanifest` | P3 |
| Внутренние ссылки | Только якоря одной страницы (`#demo`, `#pricing`…). Внутренних страниц нет | P1 (с новыми страницами) |
| Внешние ссылки | `docs.cartium.store` (200), `cartium.work/terms`, `/privacy` (200), бот, поддержка | ок |
| Битая ссылка | «Канал Cartium» → `t.me/your_cartium_channel` (заглушка) в FinalCta и подвале | **P0** |
| Юр. страницы на домене | `cartium.store/terms`, `/privacy` → 404. Подвал ссылается на `cartium.work/*` напрямую, так что пользователь не теряется | P3 |
| Локализация | Только `uk`. Других языков нет, hreflang не нужен | ок |
| Аналитика | Нет ни одного скрипта и ни одного события | **P0** |
| Cookie / согласие | Сайт cookie не ставит (только `localStorage` для темы). Баннера нет и пока не нужен | учесть при GA4 |
| Политика | `cartium.work/privacy` п. 7.2: «не використовує сторонні рекламні cookies» (про WebApp). Аналитика лендинга в политике не описана | P1 вместе с GA4 |
| Search Console / Bing | Признаков подтверждения нет (ни meta, ни файла). Нужен доступ владельца | P0 (ручной шаг) |

## Скорость (Lighthouse 13, мобильный, 4× CPU, медленный 4G)

| Метрика | Значение | Оценка |
|---|---|---|
| Performance | 73 | |
| FCP | 1,3 с | хорошо |
| LCP | 1,3 с | хорошо |
| CLS | 0 | хорошо |
| TBT | 1 590 мс | плохо (лабораторный аналог INP) |
| Speed Index | 2,9 с | нормально |
| TTFB | 80 мс (кэш Vercel HIT) | хорошо |
| Вес страницы | 529 КБ, 21 запрос | нормально |
| HTML | 453 КБ (88 КБ gzip), из них ~140 КБ встроенного CSS и ~120 КБ SVG | тяжеловато |
| JS | 1 файл, 66 КБ gzip (GSAP + ScrollTrigger + Lenis + демо) | нормально |

Главный поток: Style & Layout 2,4 с, Other 3,1 с, Rendering 0,8 с, скрипты 0,6 с. Самые длинные задачи
в момент инициализации: 767 мс и 572 мс (разбор/раскладка большого DOM), затем 224 мс и 117 мс в
`main.ts` (forced reflow ~90 мс). Иначе говоря, дорогой не код, а **раскладка большого DOM и замеры
в начале анимаций**. Что делать, в `technical-implementation.md`, раздел «Производительность».

## Позиционирование (для текстов)

Из страницы, `docs/BRIEF.md` и `.agents/product-marketing.md`: Cartium это не конструктор сайтов, а
магазин внутри Telegram-бота продавца (Mini App + управление в боті і WebApp). Сильные отличия для
украинского рынка: LiqPay, plata by mono, Stripe, PayPal, післяплата; ТТН Нової пошти прямо из
заказа; без процента с продаж; 14 дней Pro бесплатно без карты. Аудитория пришла из Instagram-директа
и Telegram-переписки.

## Выдача и конкуренты (коротко)

По запросам «як створити магазин в телеграмі», «магазин в телеграм бот», «конструктор магазину
telegram» в выдаче почти только русскоязычные статьи (Мой склад, Т-Банк, DTF, vc.ru, lpmotor,
callibri) и конструкторы под РФ. Украиноязычной практической статьи с LiqPay/mono и Новой почтой
поиск не нашёл. Это и есть окно для контента Cartium. Подробно в `keyword-strategy.md`.

Источники: [Мой склад](https://www.moysklad.ru/poleznoe/shkola-torgovli/kak-sozdat-magazin-v-telegram/),
[Т-Банк, рейтинг конструкторов](https://secrets.tbank.ru/blogi-kompanij/rejting-konstruktorov-magazina-v-telegram/),
[PrivatBank, способи оплати](https://privatbank.ua/business/handbook/sposoby_oplaty_v_internet_mahazyni_prodazhi_v_instagram_telegram_ta_inshykh_platformakh),
[Google: FAQ structured data](https://developers.google.com/search/docs/appearance/structured-data/faqpage),
[SEJ: Google drops FAQ rich results](https://www.searchenginejournal.com/google-drops-faq-rich-results/574429/).

## Приоритеты

**P0, до всего остального**
1. `www.cartium.store` → 308 на `https://cartium.store/` (настройка доменов в Vercel, нужен Илья).
2. Заглушка канала: убрать кнопку или вписать реальный канал.
3. Search Console + Bing: подтвердить домен (DNS TXT), отправить sitemap.
4. Аналитика с согласием (GA4 через GTM, события воронки, UTM).

**P1, техническое SEO**
5. `@astrojs/sitemap`, `Sitemap:` в robots.txt.
6. Своя страница 404 со ссылками на главную и демо.
7. Общий SEO-компонент: title, description, canonical, robots, OG, Twitter, JSON-LD на каждую страницу.
8. JSON-LD: `Organization` + `WebSite` + `SoftwareApplication` (честные `Offer` без выдуманных оценок),
   `BreadcrumbList` на внутренних страницах.
9. Обновить политику конфиденциальности (раздел про аналитику сайта) до включения GA4.

**P2, страницы и контент**
10. 2–3 страницы под реальные задачи продавца и раздел гайдов (см. `keyword-strategy.md`).
11. Title главной под основной кластер, пробел в H1.
12. Снизить работу главного потока (TBT/INP).

**P3**
13. `site.webmanifest`, `og:image:alt`, юр. страницы на `cartium.store` через rewrites.
