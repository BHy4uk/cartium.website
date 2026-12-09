# Аналитика: архитектура и события

Статус: **реализовано в ветке** (2026-12-09, `src/scripts/analytics.ts`), выключено, пока в Vercel не
задан `PUBLIC_GTM_ID`. Проверено с тестовым ID в Chrome: до согласия ни одного запроса к Google, после
«Прийняти» грузится только `gtm.js`; при «Лише необхідні» баннер не возвращается и запросов нет.
В dataLayer пришли: `cta_click`, `telegram_create_store_click` (с UTM), `scroll_depth`,
`feature_section_view`, `pricing_view`, `pricing_plan_select` (toggle и cta), `faq_expand`, `demo_open`.
`demo_interaction` / `demo_completed` привязаны к шагам демо (`flag()` в `demo.ts`), в DebugView
проверить после подключения GTM.

Подключено 2026-12-09: GA4 `G-G01ZY78ZYT`, GTM `GTM-K3H5PZS6` (версия 2 опубликована),
`PUBLIC_GTM_ID` задан в Vercel (Production). Содержимое контейнера лежит в `docs/seo/gtm-container.json`:
Google tag на All Pages, тег GA4 Event `{{Event}}` по триггеру-регулярке со всеми событиями выше и
23 переменных уровня данных. Его можно импортировать заново (Admin → Import Container → Merge).
Остаётся: бэкенд-события регистрации и оплаты.

## Архитектура

- **GA4 через Google Tag Manager.** GTM даёт добавлять теги (Google Ads, Meta) без деплоя сайта.
  Код сайта пишет события только в `window.dataLayer`; в GA4 их отправляет GTM.
- **Ничего не грузится до согласия.** Свой лёгкий баннер на украинском: «Прийняти» / «Лише необхідні».
  GTM вставляется в страницу только после «Прийняти». Используем Consent Mode v2 в базовом режиме:
  без согласия запросов в Google нет вообще. Выбор хранится в `localStorage` (`cartium-consent`),
  в подвале ссылка «Налаштування cookie» открывает баннер снова.
- **ID не в коде.** `PUBLIC_GTM_ID` задаётся переменной окружения в Vercel. Нет переменной, нет GTM
  (локально и в PR-превью аналитика выключена). GTM ID публичный по природе, но в Git его не держим,
  чтобы превью и форки не слали данные в боевой контейнер.
- **Без личных данных.** В события не попадают имена, телефоны, токены, тексты из полей демо, адреса.
  Только идентификаторы кнопок, секций, тарифов. В GA4 выключить Google Signals и сбор данных о
  местоположении на уровне города не нужен; хранение данных 14 месяцев.
- **Политика конфиденциальности** (`cartium.work/privacy`, бэкенд) до включения должна получить
  пункт про аналитику сайта: GA4, цель, срок, отказ. Текст подготовлю, вносит владелец бэкенда.

## Воронка и что она честно умеет мерить

| Шаг | Событие | Где фиксируется | Надёжность |
|---|---|---|---|
| Пришёл из поиска | `page_view` + источник | GA4 | да |
| Понял продукт | `demo_open`, `demo_interaction`, `demo_completed` | сайт | да |
| Посмотрел цены | `pricing_view`, `pricing_plan_select` | сайт | да |
| Ушёл в Telegram | `telegram_create_store_click` | сайт | да, но это **клик**, не регистрация |
| Начал создание магазина | `store_creation_started` | **бот**, `/start connect…` | нужен бэкенд |
| Создал магазин / триал | `registration_completed`, `trial_started` | **бэкенд** | нужен бэкенд |
| Оплатил | `subscription_started` | **бэкенд** (биллинг) | нужен бэкенд |

Три последних шага сайт увидеть не может: человек уходит в Telegram. Чтобы связать их с источником,
нужен бэкенд Cartium (отдельный репозиторий): бот принимает `start`-параметр вида `connect_<код>` и
шлёт событие в GA4 через Measurement Protocol (API secret хранится только на сервере). Код в ссылке:
короткий идентификатор кнопки и канала (`connect_hero_g`, `connect_pricing_ig`), без личных данных,
до 64 символов `[A-Za-z0-9_-]`. **Пока бот не умеет `connect_*`, ссылка остаётся `?start=connect`**,
чтобы не сломать регистрацию.

## События

Общие параметры каждого события (GTM добавляет сам или из dataLayer): `page_path`, `page_referrer`,
`language` (`uk`), `device_category` (GA4 сам), UTM текущей сессии (раздел «Атрибуция»).

### Трафик и навигация
| Событие | Когда | Параметры |
|---|---|---|
| `page_view` | загрузка страницы (GA4 сам) | стандартные |
| `scroll_depth` | 25 / 50 / 75 / 90 % один раз за просмотр | `percent` |
| `navigation_click` | клик по пункту меню, подвала, внутренней ссылке | `link_id`, `link_text`, `location` (`nav`, `menu`, `footer`, `faq`, `page`) |
| `outbound_click` | ссылка на другой домен (docs, оферта, Telegram-канал) | `link_domain`, `link_url`, `location` |
| `language_change` | не используется: язык один. Появится вместе с другой версией | — |

### Вовлечённость в продукт
| Событие | Когда | Параметры |
|---|---|---|
| `demo_open` | первое действие посетителя в «Студії вітрини» | `entry` (`hero_button`, `scroll`) |
| `demo_interaction` | смена шаблона, шрифта, цвета, фона; «Зберегти»; добавление в кошик; оплата; один раз на тип за просмотр | `step` (`template`, `font`, `color`, `background`, `save`, `add_to_cart`, `checkout`, `pay`) |
| `demo_completed` | создана ТТН в демо (финал сценария) | `duration_sec` (секундомер демо) |
| `feature_section_view` | секция возможностей видна ≥ 50 % один раз | `section_id` (`rails`, `chat_story`, `launch`, `showcase`, `growth`, `ownership`, `compare`) |
| `pricing_view` | секция тарифов видна ≥ 50 % один раз | — |
| `pricing_plan_select` | переключение месяц/год; клик по кнопке тарифа | `plan` (`basic`/`pro`/`business`), `period` (`monthly`/`yearly`), `action` (`toggle`/`cta`) |
| `faq_expand` | открытие вопроса | `question_id` (порядковый slug, не текст ответа) |

### Конверсия
| Событие | Когда | Параметры |
|---|---|---|
| `cta_click` | любая главная кнопка (вместе с одним из двух ниже) | `cta_id`, `cta_location` (`nav`, `menu`, `hero`, `compare`, `pricing`, `final`, `sticky`, `page`), `cta_text` |
| `telegram_create_store_click` | ссылка на бота `?start=connect` | `cta_location`, `plan?` | 
| `telegram_support_click` | ссылка на `@cartium_support` | `cta_location` |
| `store_creation_started` | бот получил `/start connect*` | бэкенд, `source_code` |
| `registration_completed` | магазин создан | бэкенд |
| `trial_started` | старт 14 дней Pro | бэкенд |
| `subscription_started` | первая оплата тарифа | бэкенд, `plan`, `value`, `currency` |

В GA4 ключевыми событиями (конверсиями) отмечаем `telegram_create_store_click` (микро) и, когда будет
бэкенд, `registration_completed` (макро). Клик никогда не называется регистрацией.

Реализация на сайте: атрибут `data-track="cta"` + `data-cta-id`/`data-cta-location` на кнопках, один
делегированный обработчик в `src/scripts/analytics.ts`; демо и тарифы зовут `track()` из своих
обработчиков. `prefers-reduced-motion` не влияет на трекинг.

## Атрибуция (UTM)

- При заходе с `utm_source|medium|campaign|content|term` или `gclid` сохраняем их в `sessionStorage`
  (last touch) и один раз в `localStorage` (first touch, 90 дней). Только после согласия.
- Сайт сейчас одностраничный, но с новыми страницами UTM из адреса пропадает при переходе. GA4
  держит источник сессии сам; наши сохранённые UTM добавляются в параметры событий конверсии.
- Внутренние ссылки **никогда** не размечаем UTM (это ломает сессии GA4).
- Для своих размещений (шапка Instagram, канал, реклама) готовые ссылки:
  `https://cartium.store/?utm_source=instagram&utm_medium=social&utm_campaign=bio`.

## Проверка

GTM Preview + GA4 DebugView: каждое событие из таблицы, отказ от согласия (ни одного запроса к
`googletagmanager.com` / `google-analytics.com`), повторный визит с сохранённым выбором.
