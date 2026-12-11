// Inner pages (guides, payments, Nova Poshta, 404): the nav, the mobile menu and the theme toggle,
// without the home page's scroll scenes. Kept small: no GSAP, no Lenis.

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);

/* Menu */
const navWrap = $('[data-nav]');
const menu = $('[data-menu]');
const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
let menuOpen = false;
function setMenu(next: boolean) {
  if (!menu || !toggle) return;
  menuOpen = next;
  menu.hidden = !next;
  toggle.setAttribute('aria-expanded', String(next));
  document.body.style.overflow = next ? 'hidden' : '';
  if (next) requestAnimationFrame(() => menu.classList.add('is-open'));
  else menu.classList.remove('is-open');
}
toggle?.addEventListener('click', () => setMenu(!menuOpen));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) {
    setMenu(false);
    toggle?.focus();
  }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && setMenu(false));

/* The bar frosts once the page moves and steps aside while reading down. */
let last = 0;
addEventListener(
  'scroll',
  () => {
    const y = scrollY;
    navWrap?.classList.toggle('is-scrolled', y > 40);
    navWrap?.classList.toggle('is-hidden', y > last && y > 480 && !menuOpen);
    last = y;
  },
  { passive: true },
);

/* Theme: Base.astro sets it before paint; the toggle flips it and remembers the choice. */
const themeToggle = $<HTMLButtonElement>('[data-theme-toggle]');
function applyTheme(theme: 'light' | 'dark') {
  root.dataset.theme = theme;
  $<HTMLMetaElement>('meta[name="theme-color"]')!.content = theme === 'dark' ? '#111113' : '#f4f4f5';
  themeToggle?.setAttribute('aria-pressed', String(theme === 'dark'));
}
applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
themeToggle?.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('cartium-theme-v2', next);
  } catch {}
  applyTheme(next);
});
