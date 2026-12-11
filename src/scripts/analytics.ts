// Site analytics: Google Tag Manager (GA4 inside it) loaded only after the visitor agrees.
// Event names and parameters: docs/seo/analytics-events.md. Nothing personal is ever sent: no names,
// phones, tokens or text typed into the demo, only ids of buttons, sections and plans.
//
// Without PUBLIC_GTM_ID (local builds, PR previews) there is no banner, nothing is stored and
// track() does nothing.

type Params = Record<string, string | number | boolean | undefined>;
type Consent = 'granted' | 'denied';

const GTM_ID: string = import.meta.env.PUBLIC_GTM_ID ?? '';
const CONSENT_KEY = 'cartium-consent-v1';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'] as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    cartiumTrack?: (event: string, params?: Params) => void;
  }
}

const enabled = Boolean(GTM_ID);
let granted = false;

function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

/* ---------- Attribution ---------- */
// Last touch for this visit in sessionStorage, first touch for 90 days in localStorage. Only after
// consent: before that the parameters stay in the address bar and nowhere else.
function captureUtm() {
  const params = new URLSearchParams(location.search);
  const found: Record<string, string> = {};
  UTM_KEYS.forEach((k) => {
    const v = params.get(k);
    if (v) found[k] = v.slice(0, 100);
  });
  try {
    if (Object.keys(found).length) sessionStorage.setItem('cartium-utm-last', JSON.stringify(found));
    const first = localStorage.getItem('cartium-utm-first');
    const fresh = first && Date.now() - (JSON.parse(first).t ?? 0) < 90 * 864e5;
    if (Object.keys(found).length && !fresh) localStorage.setItem('cartium-utm-first', JSON.stringify({ ...found, t: Date.now() }));
  } catch {}
}
function storedUtm(): Params {
  try {
    const last = JSON.parse(sessionStorage.getItem('cartium-utm-last') || '{}');
    const first = JSON.parse(localStorage.getItem('cartium-utm-first') || '{}');
    return {
      ...Object.fromEntries(Object.entries(last).map(([k, v]) => [k, String(v)])),
      first_source: first.utm_source,
      first_medium: first.utm_medium,
      first_campaign: first.utm_campaign,
    };
  } catch {
    return {};
  }
}

/* ---------- Core ---------- */
export function track(event: string, params: Params = {}) {
  if (!enabled || !granted) return;
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));
  window.dataLayer!.push({ event, page_path: location.pathname, language: 'uk', ...clean });
}

// Consent commands must reach GTM as an Arguments object, exactly like gtag() pushes them.
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer!.push(arguments);
}

function loadGtm() {
  if (document.getElementById('gtm-script')) return;
  window.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.id = 'gtm-script';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.append(s);
}

function grant() {
  granted = true;
  // Consent Mode v2 in its basic form: tags load only now, and ads storage stays off.
  gtag('consent', 'update', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  captureUtm();
  loadGtm();
}

function setConsent(value: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {}
  if (value === 'granted') grant();
  else if (granted) {
    // Withdrawn: stop sending now and drop what we kept; a reload unloads GTM entirely.
    granted = false;
    try {
      localStorage.removeItem('cartium-utm-first');
      sessionStorage.removeItem('cartium-utm-last');
    } catch {}
    location.reload();
  }
}

/* ---------- Banner ---------- */
function initBanner() {
  const banner = document.querySelector<HTMLElement>('[data-consent]');
  if (!banner) return;
  const open = () => {
    banner.hidden = false;
    requestAnimationFrame(() => banner.classList.add('is-open'));
  };
  const close = () => {
    banner.classList.remove('is-open');
    banner.hidden = true;
  };
  banner.querySelector('[data-consent-accept]')?.addEventListener('click', () => {
    setConsent('granted');
    close();
  });
  banner.querySelector('[data-consent-deny]')?.addEventListener('click', () => {
    setConsent('denied');
    close();
  });
  document.querySelectorAll('[data-consent-open]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      open();
    }),
  );
  if (!readConsent()) open();
}

/* ---------- Automatic events ---------- */
// Where on the page an element sits, as a short id for cta_location / location.
function placeOf(el: Element): string {
  if (el.closest('[data-cta-location]')) return (el.closest('[data-cta-location]') as HTMLElement).dataset.ctaLocation!;
  if (el.closest('[data-sticky-cta]')) return 'sticky';
  if (el.closest('[data-menu]')) return 'menu';
  if (el.closest('[data-nav]')) return 'nav';
  if (el.closest('footer')) return 'footer';
  const section = el.closest<HTMLElement>('section[id]');
  if (section) return section.id === 'top' ? 'hero' : section.id === 'start' ? 'final' : section.id;
  return 'page';
}

function onClick(e: MouseEvent) {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  const where = placeOf(a);
  const text = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (url.hostname === 't.me') {
    const handle = url.pathname.slice(1).toLowerCase();
    const plan = a.closest<HTMLElement>('[data-plan-id]')?.dataset.planId;
    if (url.searchParams.get('start')?.startsWith('connect')) {
      track('cta_click', { cta_id: 'create_store', cta_location: where, cta_text: text, plan });
      // A click into Telegram, not a registration: the bot confirms that (analytics-events.md).
      track('telegram_create_store_click', { cta_location: where, plan, ...storedUtm() });
      if (plan) track('pricing_plan_select', { plan, action: 'cta', period: currentPeriod() });
    } else if (handle === 'cartium_support') {
      track('cta_click', { cta_id: 'support', cta_location: where, cta_text: text });
      track('telegram_support_click', { cta_location: where });
    } else {
      track('outbound_click', { link_domain: url.hostname, link_url: url.href, location: where });
    }
    return;
  }
  if (url.origin !== location.origin) {
    track('outbound_click', { link_domain: url.hostname, link_url: url.origin + url.pathname, location: where });
    return;
  }
  track('navigation_click', { link_url: url.pathname + url.hash, link_text: text, location: where });
  if (url.hash === '#demo') track('cta_click', { cta_id: 'try_demo', cta_location: where, cta_text: text });
}

function currentPeriod() {
  return document.querySelector<HTMLElement>('[data-period][aria-checked="true"]')?.dataset.period;
}

function scrollDepth() {
  const marks = [25, 50, 75, 90];
  const sent = new Set<number>();
  const check = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    const pct = (scrollY / max) * 100;
    marks.forEach((m) => {
      if (pct >= m && !sent.has(m)) {
        sent.add(m);
        track('scroll_depth', { percent: m });
      }
    });
    if (sent.size === marks.length) removeEventListener('scroll', check);
  };
  addEventListener('scroll', check, { passive: true });
}

// Feature sections and pricing: once each, when half of it (or half the screen) is in view.
const FEATURE_SECTIONS = ['story', 'how', 'features', 'growth', 'own', 'compare'];
function sectionViews() {
  const seen = new Set<string>();
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const id = (e.target as HTMLElement).id;
        if (!e.isIntersecting || seen.has(id)) return;
        seen.add(id);
        io.unobserve(e.target);
        if (id === 'pricing') track('pricing_view');
        else track('feature_section_view', { section_id: id });
      }),
    { threshold: [0, 0.5], rootMargin: '0px 0px -40% 0px' },
  );
  [...FEATURE_SECTIONS, 'pricing'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

function faq() {
  document.querySelectorAll<HTMLDetailsElement>('details.qa').forEach((d, i) =>
    d.addEventListener('toggle', () => {
      if (d.open) track('faq_expand', { question_id: `q${i + 1}` });
    }),
  );
}

function pricingToggle() {
  document.querySelectorAll<HTMLElement>('[data-period]').forEach((b) =>
    b.addEventListener('click', () => track('pricing_plan_select', { action: 'toggle', period: b.dataset.period })),
  );
}

/* ---------- Boot ---------- */
if (enabled) {
  window.dataLayer = window.dataLayer || [];
  // Default: nothing is stored until the visitor chooses.
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  window.cartiumTrack = track;
  if (readConsent() === 'granted') grant();
  initBanner();
  document.addEventListener('click', onClick, { capture: true });
  scrollDepth();
  sectionViews();
  faq();
  pricingToggle();
}
