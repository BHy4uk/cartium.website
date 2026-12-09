// Internal URLs and the pages that exist, in one place: Nav, Footer, breadcrumbs and JSON-LD read
// from here, so a new page is added once. Paths always end with "/" (astro.config trailingSlash).

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** A site path such as "/oplata-v-telegram/" or "/#pricing", prefixed with the deploy base. */
export const href = (path: string) => `${base}${path}`;

export type SitePage = { path: string; label: string; title: string };

// Pages for sellers, in the order they appear in the footer.
export const SELLER_PAGES: SitePage[] = [
  { path: '/telegram-bot-dlya-magazynu/', label: 'Бот для магазину', title: 'Telegram-бот для магазину' },
  { path: '/oplata-v-telegram/', label: 'Оплата в Telegram', title: 'Оплата в Telegram-магазині' },
  { path: '/nova-poshta-dlya-telegram-magazynu/', label: 'Нова пошта', title: 'Нова пошта в Telegram-магазині' },
  { path: '/internet-magazyn-bez-saitu/', label: 'Магазин без сайту', title: 'Інтернет-магазин без сайту' },
  {
    path: '/konstruktor-internet-magazynu/',
    label: 'Конструктор магазину',
    title: 'Конструктор інтернет-магазину в Telegram',
  },
];

export const GUIDES: SitePage[] = [
  {
    path: '/guides/yak-stvoryty-magazyn-u-telegram/',
    label: 'Як створити магазин у Telegram',
    title: 'Як створити магазин у Telegram',
  },
  {
    path: '/guides/yak-prodavaty-v-instagram/',
    label: 'Як продавати в Instagram',
    title: 'Як продавати в Instagram без хаосу в директі',
  },
  {
    path: '/guides/yak-prodavaty-v-telegram/',
    label: 'Як продавати в Telegram',
    title: 'Як продавати в Telegram: канал, чат і магазин',
  },
  {
    path: '/guides/yak-pochaty-prodavaty-onlain/',
    label: 'Як почати продавати онлайн',
    title: 'Як почати продавати онлайн: 5 кроків',
  },
];

export const GUIDES_INDEX: SitePage = { path: '/guides/', label: 'Гайди', title: 'Гайди для продавців' };
