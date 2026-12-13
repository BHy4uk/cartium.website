// Every outbound link and every number the page quotes lives here, so the
// copy can be checked against the product in one place (see docs/BRIEF.md).

export const BOT_HANDLE = 'cartium_support_bot';
export const BOT_URL = `https://t.me/${BOT_HANDLE}`;
// Deep link straight into "🚀 Створити магазин" (bot/shop_signup_ui.py: start=connect),
// so a visitor lands on step 1 instead of the bot's start menu.
export const SIGNUP_URL = `${BOT_URL}?start=connect`;

// Support is a person's account, not the bot: the signup bot does not answer free-text questions.
export const SUPPORT_HANDLE = 'cartium_support';
export const SUPPORT_URL = `https://t.me/${SUPPORT_HANDLE}`;

// The Cartium Telegram channel. Empty until it exists: the page then hides the channel links
// (FinalCta shows the support account in its place) instead of linking to a placeholder.
export const CHANNEL_URL = '';

// Cartium's own social accounts (owner, 2026-12-13: Instagram exists, TikTok and the Telegram channel
// not yet). All three badges show in the footer; one with an empty url is drawn but not a link
// until the account is live, then fill the url in here. Telegram uses CHANNEL_URL above.
export const INSTAGRAM_URL = 'https://www.instagram.com/cartium.store/';
export const TIKTOK_URL = '';
export const SOCIALS = [
  { name: 'Instagram', icon: 'instagram-logo', url: INSTAGRAM_URL },
  { name: 'TikTok', icon: 'tiktok-logo', url: TIKTOK_URL },
  { name: 'Telegram', icon: 'telegram-logo', url: CHANNEL_URL },
];

const DOCS = 'https://docs.cartium.store';
export const DOCS_URL = `${DOCS}/`;
export const DOCS_LINKS = {
  guide: `${DOCS}/owner-guide/`,
  launch: `${DOCS}/launch/`,
  payments: `${DOCS}/payments/`,
  novaPoshta: `${DOCS}/nova-poshta/`,
  import: `${DOCS}/import/`,
};

// Served by the product (backend/app/billing/agreement_service.py).
export const LEGAL_LINKS = {
  terms: 'https://cartium.work/terms',
  privacy: 'https://cartium.work/privacy',
};

// Trial: 21 days with everything in Pro (owner, 2026-12-11; the bot gives the same).
export const TRIAL_DAYS = 21;

// Ukrainian agrees the noun with the number: 1 день, 2–4 дні, 5+ днів (11–14 always днів).
// TRIAL is for «21 день безкоштовно», TRIAL_AFTER for «після 21 дня».
function dayForms(n: number) {
  const ten = n % 10;
  const hundred = n % 100;
  const teen = hundred >= 11 && hundred <= 14;
  const nom = !teen && ten === 1 ? 'день' : !teen && ten >= 2 && ten <= 4 ? 'дні' : 'днів';
  const gen = !teen && ten === 1 ? 'дня' : 'днів';
  return { nom, gen };
}
export const TRIAL = `${TRIAL_DAYS} ${dayForms(TRIAL_DAYS).nom}`;
export const TRIAL_AFTER = `${TRIAL_DAYS} ${dayForms(TRIAL_DAYS).gen}`;
export const TRIAL_WORD = dayForms(TRIAL_DAYS).nom;

// «Перші 20 магазинів» (owner, 2026-12-13; was «Магазини-засновники», which read as unclear). The
// first 20 shops get: a launch done together with the team, a price that does not grow while the
// subscription is active, a direct chat answered first, their requests first in the work and new
// features early, and (with consent) a place on the Cartium site. Sign-up goes to the support
// account. FOUNDERS_TAKEN: places already taken, set by hand (owner: 2 taken, 18 free on 2026-12-13);
// above 0 the page shows how many are free, at 0 it only says how many there are.
export const PILOT_SHOPS = 20;
export const FOUNDERS_TAKEN = 2;
export const FOUNDERS_LEFT = Math.max(PILOT_SHOPS - FOUNDERS_TAKEN, 0);
export const YEARLY_DISCOUNT = 20;

export type Plan = {
  id: 'basic' | 'pro' | 'business';
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  badge?: string;
  includes?: string;
  features: string[];
};

// backend/app/billing/plans.py + feature_registry.PLAN_LIMITS / PLAN_ADMIN_LIMITS
export const PLANS: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'Щоб перейти з директу на справжній магазин',
    monthly: 10,
    yearly: 96,
    features: [
      'Каталог, кошик і замовлення в Telegram',
      'LiqPay, plata by mono, Stripe, PayPal, реквізити, посилання, післяплата',
      'Керування в боті та у WebApp',
      'AI-асистент фото: 20 кредитів на місяць',
      '1 шаблон магазину, 1 адміністратор',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Коли замовлення щодня і час повертати покупців',
    monthly: 20,
    yearly: 192,
    badge: 'Популярний',
    includes: 'Усе з Basic, а також',
    features: [
      'Нова пошта: ТТН прямо із замовлення',
      'Аналітика з експортом у CSV та Excel',
      'Промокоди, розсилки, нагадування про кошик',
      'Клієнти, сегменти й кабінет покупця',
      'Імпорт каталогу з CSV або XLSX',
      '100 AI-кредитів, 3 шаблони, до 3 адмінів',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'Коли над магазином працює команда',
    monthly: 40,
    yearly: 384,
    includes: 'Усе з Pro, а також',
    features: [
      'Власні правила сегментів клієнтів',
      'Крос-продажі: що купують разом',
      '300 AI-кредитів, 10 шаблонів',
      'До 10 адміністраторів',
    ],
  },
];

// Launch prices: a quiet card on every page about the yearly discount (Promo.astro). The discount itself
// is YEARLY_DISCOUNT. LAUNCH_PROMO_UNTIL is the last day (YYYY-MM-DD, Kyiv time): the card shows
// «до 12 лютого» and stops showing after that day, also on a page built earlier. Owner, 2026-12-12:
// launch prices for two more months. Empty = no deadline. Turn the card off with LAUNCH_PROMO = false.
export const LAUNCH_PROMO = true;
export const LAUNCH_PROMO_UNTIL = '2027-02-12';

const MONTHS_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
/** «2027-02-12» → «12 лютого». */
export function dayMonthUk(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_GEN[m - 1]}`;
}
/** The promo's last moment: the end of that day in Kyiv, winter time (UTC+2). */
export function promoEndsAt(iso: string) {
  return Date.parse(`${iso}T23:59:59+02:00`);
}
