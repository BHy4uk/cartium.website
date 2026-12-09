# Search Console, Bing и домены: что сделать владельцу

Эти шаги требуют доступа Ильи к Google, Bing, Vercel и DNS. Пока они не сделаны, сайт **не**
подтверждён ни в одном сервисе.

## 1. www → основной домен (Vercel), 5 минут

Сейчас `https://www.cartium.store/` открывает другое приложение («Modern Store», Next.js).

1. Vercel → проект, к которому привязан `www.cartium.store` (не лендинг) → Settings → Domains →
   удалить `www.cartium.store` оттуда.
2. Vercel → проект лендинга → Settings → Domains → Add `www.cartium.store` → выбрать
   «Redirect to `cartium.store`», код 308.
3. Проверка: `curl -I https://www.cartium.store/` → `308`, `location: https://cartium.store/`.

## 2. Google Search Console, 10 минут

1. https://search.google.com/search-console → «Додати ресурс» → **Домен** → `cartium.store`.
   Ресурс-домен покрывает `https`, `http`, `www` и поддомены (включая `docs.cartium.store`).
2. Google покажет TXT-запись вида `google-site-verification=…`. Добавить её в DNS домена
   `cartium.store` (у регистратора или в Vercel → Domains → DNS, если DNS на Vercel):
   тип `TXT`, имя `@`, значение из Search Console.
3. Нажать «Підтвердити» (DNS может обновляться до часа).
4. «Файли Sitemap» → `https://cartium.store/sitemap-index.xml` (появится после деплоя технического SEO).
   Отдельно можно добавить `https://docs.cartium.store/sitemap.xml`.
5. «Перевірка URL» → `https://cartium.store/` → «Запросити індексування». Повторить для новых страниц.
6. Через 2–4 недели: «Ефективність» → запросы и страницы. Эти данные заменят оценки в `keyword-strategy.md`.

## 3. Bing Webmaster Tools, 5 минут

1. https://www.bing.com/webmasters → «Import from Google Search Console» (быстрее всего, после шага 2),
   либо добавить сайт вручную и подтвердить своей TXT/CNAME-записью.
2. Sitemaps → `https://cartium.store/sitemap-index.xml`.
3. Bing отдаёт данные и в ChatGPT-поиск, так что это не формальность.

## 4. GA4 и GTM, 15 минут

1. https://analytics.google.com → создать ресурс «Cartium site», часовой пояс Київ, валюта USD.
   Data stream → Web → `https://cartium.store`. Записать **Measurement ID** `G-…`.
   В настройках потока: Enhanced measurement оставить, но выключить «Form interactions»
   (форм на сайте нет). Admin → Data retention → 14 месяцев. Google Signals не включать.
2. https://tagmanager.google.com → контейнер Web «cartium.store». Записать **GTM ID** `GTM-…`.
3. В GTM: тег «Google tag» с `G-…` на All Pages; триггеры Custom Event под имена из
   `analytics-events.md`; теги «GA4 Event» с параметрами из dataLayer. (Готовый JSON контейнера для
   импорта приложу при реализации.)
4. Vercel → проект лендинга → Settings → Environment Variables → `PUBLIC_GTM_ID = GTM-…`
   только для Production. Redeploy.
5. GA4 → Admin → Events → отметить `telegram_create_store_click` как ключевое событие.
6. Связать GA4 с Search Console: GA4 → Admin → Product links → Search Console links.

## 5. Бот (бэкенд), когда будет время

Для честной воронки до регистрации и оплаты: см. `analytics-events.md`, раздел «Воронка». Нужен
GA4 Measurement Protocol API secret (GA4 → Data streams → Measurement Protocol API secrets). Хранить
только в переменных окружения бэкенда, не в этом репозитории.
