import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { initDemo } from './demo';
import { initPointer } from './pointer';
import { NBU_USD_URL, billedText, uah } from '../lib/uah';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = 'expo.out';
// One calm reveal for the whole page: a fade and a short rise, no blur, no scale, no word-by-word.
// Text and cards settle quietly; only the product screens are allowed to move with intent.
const RISE = 12;
const RISE_EASE = 'power3.out';
const RISE_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';

const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = document) =>
  scope.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<T>(sel));

/* ---------- Smooth scroll ---------- */
let lenis: Lenis | null = null;
if (!reduceMotion) {
  // A slightly heavier glide than the default: the page coasts to a stop instead of halting.
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Anchor jumps: a long, quiet deceleration (expo out), never a linear slide.
const glide = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
function scrollToHash(hash: string) {
  const target = hash === '#top' ? document.body : $(hash);
  if (!target) return;
  if (lenis) lenis.scrollTo(target as HTMLElement, { offset: hash === '#top' ? 0 : -24, duration: 1.6, easing: glide });
  else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}

document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute('href')!;
  if (hash.length < 2) return;
  e.preventDefault();
  closeMenu();
  // The address bar keeps no hash, so a reload starts from the top again.
  scrollToHash(hash);
});

/* ---------- Navigation ---------- */
const navWrap = $('[data-nav]');
const menu = $('[data-menu]');
const menuToggle = $<HTMLButtonElement>('[data-menu-toggle]');
let menuOpen = false;

function openMenu() {
  if (!menu || !menuToggle) return;
  menuOpen = true;
  menu.hidden = false;
  menuToggle.setAttribute('aria-expanded', 'true');
  navWrap?.classList.remove('is-hidden');
  lenis?.stop();
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    menu.classList.add('is-open');
    $<HTMLAnchorElement>('[data-menu-link]', menu)?.focus();
  });
}
function closeMenu() {
  if (!menuOpen || !menu || !menuToggle) return;
  menuOpen = false;
  menu.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menu.hidden = true;
  lenis?.start();
  document.body.style.overflow = '';
}
menuToggle?.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) {
    closeMenu();
    menuToggle?.focus();
  }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && closeMenu());

const navProgress = $('[data-nav-progress]');
const setProgress = navProgress ? gsap.quickSetter(navProgress, 'scaleX') : null;
// The left line follows the same progress with a little lag, so it glides rather than ticks.
const scrollLine = $('[data-scroll-line]');
const line = { p: 0 };
const lineTo = scrollLine
  ? gsap.quickTo(line, 'p', {
      duration: reduceMotion ? 0 : 0.7,
      ease: 'power3.out',
      onUpdate: () => scrollLine.style.setProperty('--p', line.p.toFixed(4)),
    })
  : null;
let lineIdle = 0;
if (navWrap) {
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const hide = self.direction === 1 && self.scroll() > 480 && !menuOpen;
      navWrap.classList.toggle('is-hidden', hide);
      navWrap.classList.toggle('is-scrolled', self.scroll() > 40);
      setProgress?.(self.progress);
      lineTo?.(self.progress);
      if (scrollLine) {
        scrollLine.classList.add('is-moving');
        window.clearTimeout(lineIdle);
        lineIdle = window.setTimeout(() => scrollLine.classList.remove('is-moving'), 260);
      }
    },
  });
}

/* ---------- Theme ---------- */
// Base.astro sets data-theme before paint; here the toggle flips it and remembers the choice.
// Without a stored choice the page is light.
const themeToggle = $<HTMLButtonElement>('[data-theme-toggle]');
function applyTheme(theme: 'light' | 'dark') {
  root.dataset.theme = theme;
  $<HTMLMetaElement>('meta[name="theme-color"]')!.content = theme === 'dark' ? '#111113' : '#f4f4f5';
  themeToggle?.setAttribute('aria-pressed', String(theme === 'dark'));
}
applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
// The new theme grows out of the toggle: a circle with a feathered edge, slow to start and slow to
// land, while the old page sinks back a touch underneath it.
const softReveal = 'CSSPropertyRule' in window;
let switching = false;
themeToggle?.addEventListener('click', () => {
  if (switching) return;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('cartium-theme-v2', next);
  } catch {}
  if (reduceMotion) {
    applyTheme(next);
    return;
  }
  if (typeof document.startViewTransition !== 'function') {
    root.classList.add('theme-fade');
    applyTheme(next);
    window.setTimeout(() => root.classList.remove('theme-fade'), 650);
    return;
  }
  const r = themeToggle.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const soft = 120;
  const timing = { duration: 1150, easing: 'cubic-bezier(0.65, 0, 0.25, 1)', fill: 'both' as const };
  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.classList.toggle('vt-hard', !softReveal);
  switching = true;
  const t = document.startViewTransition(() => applyTheme(next));
  t.ready.then(() => {
    root.animate(
      softReveal
        ? { '--vt-r': ['0px', `${radius + soft}px`] }
        : { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { ...timing, pseudoElement: '::view-transition-new(root)' },
    );
    root.animate(
      { transform: ['scale(1)', 'scale(0.985)'], filter: ['brightness(1)', 'brightness(0.8)'] },
      { ...timing, pseudoElement: '::view-transition-old(root)' },
    );
  });
  // A transition the browser skips (a hidden tab, say) still switches the theme; nothing to report.
  t.ready.catch(() => {});
  t.finished
    .catch(() => {})
    .finally(() => {
      switching = false;
      root.classList.remove('vt-hard');
    });
});

/* ---------- Accessible radio groups built from buttons ---------- */
function radioGroup(group: HTMLElement, onSelect: (btn: HTMLButtonElement) => void) {
  const radios = $$<HTMLButtonElement>('[role="radio"]', group);
  const select = (btn: HTMLButtonElement, focus = false) => {
    radios.forEach((r) => {
      const on = r === btn;
      r.setAttribute('aria-checked', String(on));
      r.tabIndex = on ? 0 : -1;
    });
    if (focus) btn.focus();
    onSelect(btn);
  };
  radios.forEach((r, i) => {
    r.tabIndex = r.getAttribute('aria-checked') === 'true' ? 0 : -1;
    r.addEventListener('click', () => select(r));
    r.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      select(radios[(i + step + radios.length) % radios.length], true);
    });
  });
}

/* ---------- Hero ---------- */
function startNotifCycle() {
  const items = $$('[data-notif-item]');
  const notif = $('[data-notif]');
  if (items.length < 2 || !notif || reduceMotion) return;
  // A stack like iOS: data-pos 0 is the newest on top, 1 and 2 below it, 3 is out of sight. Each
  // beat the oldest hidden one comes back as the newest order, dropping in from above while the
  // others slide down a place; the times under the app name move with them.
  const ago = ['щойно', '2 хв тому', '6 хв тому'];
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(notif);
  // Newest first; the first three are on show.
  const order = [...items];
  let lastOrder = Number(/#(\d+)/.exec(order[0].textContent ?? '')?.[1] ?? 0);
  const place = () =>
    order.forEach((el, k) => {
      el.dataset.pos = String(Math.min(k, 3));
      const time = $('[data-notif-ago]', el);
      if (time && k < 3) time.textContent = ago[k];
    });
  window.setInterval(() => {
    if (!visible || document.hidden) return;
    // The oldest comes back as the newest order: parked just above the stack, then let go.
    const incoming = order.pop()!;
    order.unshift(incoming);
    // Each arrival is the next order number after the newest one shown.
    const title = $('.ios-title', incoming);
    if (title) title.textContent = title.textContent!.replace(/#\d+/, `#${++lastOrder}`);
    incoming.dataset.pos = '-1';
    void incoming.offsetWidth;
    window.setTimeout(() => {
      place();
      orderLanded(notif);
    }, 30);
  }, 4200);
}

// Each paid order: a ring leaves the notification.
function orderLanded(notif: HTMLElement) {
  notif.classList.remove('is-ping');
  void notif.offsetWidth;
  notif.classList.add('is-ping');
  // The island on the centre phone swells once, the way a Live Activity announces itself.
  $('.hero-slot--center .iphone-island')?.animate([{ scale: '1' }, { scale: '1.4 1.12', offset: 0.3 }, { scale: '1' }], {
    duration: 1100,
    easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
  });
}

function heroMotion() {
  const hero = $('[data-hero]');
  const stage = $('[data-hero-stage]');
  const tilt = $('[data-tilt]');
  const notif = $('[data-notif]');
  if (!hero || !stage || !tilt || reduceMotion) return;

  // Scroll: the two headline lines part like a curtain and the phones rise to meet you.
  const scrub = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('[data-hl="1"]', { xPercent: -7, ease: 'none', scrollTrigger: scrub });
  gsap.to('[data-hl="2"]', { xPercent: 9, ease: 'none', scrollTrigger: scrub });
  gsap.to(stage, { y: -80, ease: 'none', scrollTrigger: scrub });
  // The fan of phones closes into one (Hero.astro, --merge).
  gsap.fromTo(stage, { '--merge': 0 }, { '--merge': 1, ease: 'none', scrollTrigger: { ...scrub, end: '70% top' } });

  // The first order grows out of the centre phone's Dynamic Island, like a Live Activity. The CSS
  // keeps the card hidden; at 1.2s, once the phone has risen, both are measured first and only then
  // the card opens out, moving nothing but translate, scale and opacity so it stays on the GPU.
  const island = $('.hero-slot--center .iphone-island');
  if (notif && island)
    window.setTimeout(() => {
      const hold = notif.getAnimations().find((a) => (a as CSSAnimation).animationName?.includes('hero-notif'));
      // Too late (a busy start): the CSS fade has begun, so leave it alone.
      if (!hold || Number(hold.currentTime) >= 2500) return;
      const n = notif.getBoundingClientRect();
      const i = island.getBoundingClientRect();
      // If the phone is still finishing its rise, aim at where the island will settle.
      const phone = island.closest<HTMLElement>('.hero-phone');
      const t = phone ? getComputedStyle(phone).transform : 'none';
      const rise = t === 'none' ? 0 : new DOMMatrix(t).m42;
      const dx = i.left + i.width / 2 - (n.left + n.width / 2);
      const dy = i.top + i.height / 2 - rise - (n.top + n.height / 2);
      hold.cancel();
      notif.animate(
        [
          { opacity: 0, translate: `${dx}px ${dy}px`, scale: '0.16 0.12' },
          { opacity: 1, offset: 0.22 },
          { opacity: 1, translate: '0 0', scale: '1 1' },
        ],
        { duration: 1000, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }, 1200);

  // Pointer: the fan of phones leans toward the cursor; the notification floats against it.
  if (!finePointer) return;
  const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
  const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
  const nx = notif ? gsap.quickTo(notif, 'x', { duration: 1.1, ease: 'power3.out' }) : null;
  const ny = notif ? gsap.quickTo(notif, 'y', { duration: 1.1, ease: 'power3.out' }) : null;
  hero.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const px = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / r.width);
    const py = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / r.height);
    ry(px * 10);
    rx(py * -7);
    nx?.(px * 18);
    ny?.(py * 12);
  });
  hero.addEventListener('pointerleave', () => {
    rx(0);
    ry(0);
    nx?.(0);
    ny?.(0);
  });
}

/* ---------- Chat to order story ---------- */
// Everything is on screen from the start; nothing waits for a timeline. As the screen arrives the
// copy fades in, the two phones settle into place and the Direct messages follow in a quick cascade.
function storyReveal(onShown: () => void) {
  const section = $('[data-story]');
  if (!section) return;
  const grid = $('[data-story-grid]', section)!;
  // Without motion it is simply there; a screen already scrolled past stays as it is.
  if (reduceMotion || grid.getBoundingClientRect().bottom < 0) return onShown();
  const claim = $$('[data-claim]', section);
  const ig = $('[data-ig]', section)!;
  const bubbles = $$('[data-bubble]', ig);
  const tg = $('[data-tg]', section)!;
  const [igLabel, tgLabel] = $$('[data-story-label]', section);
  // The two phones settle into place a little further than text does: they are the product.
  gsap.set([...claim, igLabel, tgLabel], { autoAlpha: 0, y: RISE });
  gsap.set([ig, tg], { autoAlpha: 0, y: 28 });
  gsap.set(bubbles, { autoAlpha: 0, y: 6 });
  const into = { autoAlpha: 1, y: 0, ease: RISE_EASE, clearProps: 'transform' };
  ScrollTrigger.create({
    trigger: grid,
    start: 'top 85%',
    once: true,
    onEnter: () =>
      gsap
        .timeline({ onComplete: onShown })
        .to([...claim, igLabel, tgLabel], { ...into, duration: 0.6 }, 0)
        .to([ig, tg], { ...into, duration: 0.9, stagger: 0.08 }, 0.05)
        .to(bubbles, { ...into, duration: 0.4, stagger: 0.03 }, 0.35),
  });
}

// The Cartium phone buys the same T-shirt on a loop: tap "+", the cart rises, "Оформити
// замовлення", the Apple Pay sheet, a double press of the side button, paid. It only runs while the
// phone is on screen; without motion it rests on the Apple Pay sheet.
function storyShop() {
  const tg = $('[data-tg]');
  if (!tg) return;
  const add = $('[data-tg-add]', tg)!;
  const badge = $('[data-tg-badge]', tg)!;
  const dim = $('[data-tg-dim]', tg)!;
  const cart = $('[data-tg-cart]', tg)!;
  const pay = $('[data-tg-pay]', tg)!;
  const press = $('[data-tg-press]', tg)!;
  const done = $('[data-tg-done]', tg)!;
  const [tapAdd, tapCheckout] = $$('[data-tg-tap]', tg);
  const steps = $$('.tg-step-text', tg);
  const clock = $('[data-tg-time]', tg)!;
  // The status-bar clock walks the same three minutes as the claim beside it.
  const times = ['10:02', '10:03', '10:04', '10:04'];
  const step = (i: number) => {
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    clock.textContent = times[i];
  };
  if (reduceMotion) {
    add.classList.add('is-added');
    gsap.set(badge, { opacity: 1, scale: 1 });
    gsap.set(dim, { opacity: 1 });
    gsap.set(pay, { yPercent: 0, y: 0 });
    step(2);
    return;
  }
  const tap = (el: HTMLElement) =>
    gsap.timeline().fromTo(el, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out' }).to(el, { scale: 1.5, opacity: 0, duration: 0.45, ease: 'power2.out' });
  // The sheets start below the screen (CSS); GSAP takes their transform over from here.
  gsap.set([cart, pay], { y: 0, yPercent: 105 });
  const sheetUp = { yPercent: 0, duration: 0.75, ease: EASE };
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 });
  tl.call(() => {
    step(0);
    add.classList.remove('is-added');
    pay.classList.remove('is-paid');
  })
    .set(badge, { opacity: 0, scale: 0.3 })
    .set([cart, pay], { yPercent: 105 })
    .set([dim, done], { opacity: 0 })
    .set(cart, { opacity: 1 })
    .add(tap(tapAdd), 0.7)
    .call(() => add.classList.add('is-added'), [], 0.85)
    .to(badge, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.95)
    .call(() => step(1), [], 1.5)
    .to(dim, { opacity: 1, duration: 0.5 }, 1.5)
    .to(cart, sheetUp, 1.5)
    .add(tap(tapCheckout), 2.6)
    .to(cart.querySelector('.tg-cta'), { scale: 0.97, duration: 0.12, yoyo: true, repeat: 1 }, 2.7)
    .call(() => step(2), [], 3.1)
    .to(pay, sheetUp, 3.1)
    // Apple Pay takes the screen: the cart sinks away under it.
    .to(cart, { opacity: 0, duration: 0.35 }, 3.3)
    .to(press, { opacity: 1, duration: 0.12, yoyo: true, repeat: 3 }, 4.1)
    .call(() => pay.classList.add('is-paid'), [], 4.7)
    .call(() => step(3), [], 5.4)
    .to(done, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 5.4)
    .fromTo(done.querySelector('.tg-done-mark'), { scale: 0.5 }, { scale: 1, duration: 0.8, ease: 'back.out(2.2)' }, 5.45)
    .to({}, { duration: 1.8 });
  // Off screen it rests; back on screen it carries on.
  new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.35 }).observe(tg);
}

/* ---------- Launch steps ---------- */
function launch(mm: gsap.MatchMedia) {
  const section = $('[data-launch]');
  if (!section) return;
  const fill = $('[data-steps-fill]', section);
  const steps = $$('[data-step]', section);
  if (!fill) return;
  if (reduceMotion) {
    steps.forEach((s) => s.classList.add('is-active'));
    return;
  }
  const line = fill.parentElement!;
  const build = (prop: 'scaleX' | 'scaleY') => {
    const horizontal = prop === 'scaleX';
    // Where each step's circle sits along the line, as a 0..1 fraction.
    const marks = () => {
      const l = line.getBoundingClientRect();
      return steps.map((s) => {
        const c = s.querySelector('.step-num')!.getBoundingClientRect();
        return horizontal ? (c.left + c.width / 2 - l.left) / l.width : (c.top + c.height / 2 - l.top) / l.height;
      });
    };
    let at = marks();
    gsap.set(fill, { scaleX: 1, scaleY: 1 });
    gsap.fromTo(
      fill,
      { [prop]: 0 },
      {
        [prop]: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section.querySelector('.steps'),
          start: horizontal ? 'top 72%' : 'top 65%',
          end: horizontal ? 'bottom 45%' : 'bottom 60%',
          scrub: 0.5,
          onRefresh: () => (at = marks()),
          onUpdate: (self) => steps.forEach((s, i) => s.classList.toggle('is-active', self.progress >= at[i] - 0.02)),
        },
      },
    );
  };
  mm.add('(min-width: 961px)', () => build('scaleX'));
  mm.add('(max-width: 960px)', () => build('scaleY'));
}

/* ---------- Showcase ---------- */
// A feature switcher: tabs on the left, the phone on the right. It advances by itself while
// in view and untouched; a click, a key or hovering it hands control to the visitor.
function showcase() {
  const section = $('[data-showcase]');
  if (!section) return;
  const list = $('[data-sc-tabs]', section)!;
  const tabs = $$<HTMLButtonElement>('[data-sc-tab]', section);
  const shots = $$('[data-sc-shot]', section);
  const panel = $('[data-sc-panel]', section)!;
  const caption = $('[data-sc-caption]', section);
  const texts = tabs.map((t) => t.querySelector('.sc-text')?.textContent ?? '');
  const TIME = 5000;
  let current = 0;
  let timer = 0;
  let inView = false;
  let auto = !reduceMotion;

  const select = (n: number, focus = false) => {
    if (n === current) return;
    shots[current].classList.add('is-leaving');
    const prev = current;
    window.setTimeout(() => shots[prev].classList.remove('is-leaving'), 700);
    current = n;
    tabs.forEach((t, i) => {
      const on = i === n;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    shots.forEach((el, i) => {
      el.classList.toggle('is-on', i === n);
      el.setAttribute('aria-hidden', String(i !== n));
    });
    panel.setAttribute('aria-labelledby', tabs[n].id);
    if (caption) caption.textContent = texts[n];
    if (focus) tabs[n].focus();
    // Keep the chip in view on the mobile row without scrolling the page.
    if (list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: tabs[n].offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    restart();
  };
  const restart = () => {
    window.clearTimeout(timer);
    // Restart the CSS progress animation for the new active tab.
    list.classList.remove('is-auto');
    if (!auto || !inView) return;
    void list.offsetWidth;
    list.classList.add('is-auto');
    timer = window.setTimeout(() => select((current + 1) % tabs.length), TIME);
  };
  const stopAuto = () => {
    auto = false;
    window.clearTimeout(timer);
    list.classList.remove('is-auto');
  };

  list.style.setProperty('--sc-time', `${TIME}ms`);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      stopAuto();
      select(i);
    });
    t.addEventListener('keydown', (e) => {
      const step = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      stopAuto();
      select((i + step + tabs.length) % tabs.length, true);
    });
  });
  // Hover pauses (the line stops where it is); leaving resumes the remaining time.
  section.querySelector('.sc-grid')?.addEventListener('pointerenter', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse' || !auto) return;
    window.clearTimeout(timer);
    list.classList.add('is-paused');
  });
  section.querySelector('.sc-grid')?.addEventListener('pointerleave', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse' || !auto) return;
    list.classList.remove('is-paused');
    restart();
  });
  new IntersectionObserver(
    ([e]) => {
      inView = e.isIntersecting;
      if (inView) restart();
      else window.clearTimeout(timer);
    },
    { threshold: 0.4 },
  ).observe(panel);
}

/* ---------- Black stages ---------- */
// A stage arrives as an inset card and opens to full bleed by the time it reaches the top.
function stages() {
  if (reduceMotion) return;
  $$('[data-stage]').forEach((el) => {
    // ...and its violet light comes up as it opens, as if the stage were switched on.
    gsap.fromTo(
      el,
      { '--stage-x': () => `${Math.min(48, window.innerWidth * 0.03)}px`, '--stage-r': '40px', '--stage-glow': 0 },
      {
        '--stage-x': '0px',
        '--stage-r': '0px',
        '--stage-glow': 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 10%', scrub: true, invalidateOnRefresh: true },
      },
    );
  });
}

/* ---------- Growth demos ---------- */
// AI photo: operation, a before/after split and the accept step.
function aiPhoto() {
  const tile = $('[data-ai]');
  if (!tile) return;
  const after = $('[data-ai-after]', tile)!;
  const compare = $('[data-ai-compare]', tile)!;
  const range = $<HTMLInputElement>('[data-ai-range]', tile)!;
  const status = $('[data-ai-status]', tile)!;
  let busy = 0;
  const regenerate = () => {
    status.textContent = '';
    if (reduceMotion) return;
    after.classList.remove('is-busy');
    void after.offsetWidth;
    after.classList.add('is-busy');
    window.clearTimeout(busy);
    busy = window.setTimeout(() => after.classList.remove('is-busy'), 650);
  };
  const setSplit = (v: number) => {
    range.value = String(v);
    compare.style.setProperty('--split', `${v}%`);
  };
  range.addEventListener('input', () => setSplit(Number(range.value)));

  const imgs = Array.from(after.querySelectorAll<HTMLImageElement>('[data-ai-img]'));
  const bgs = $('[data-ai-bgs]', tile)!;
  let op = 'replace_background';
  let bg = 'violet';
  const show = () => {
    const key = op === 'replace_background' ? `${op}:${bg}` : op;
    for (const img of imgs) {
      const on = img.dataset.aiImg === key;
      img.classList.toggle('is-on', on);
      img.toggleAttribute('aria-hidden', !on);
    }
    bgs.hidden = op !== 'replace_background';
    // Show more of the result once the visitor starts choosing.
    if (Number(range.value) > 30) setSplit(30);
    regenerate();
  };
  radioGroup($('.ops', tile)!, (btn) => {
    op = btn.dataset.aiOp!;
    show();
  });
  radioGroup(bgs, (btn) => {
    bg = btn.dataset.aiBg!;
    show();
  });
  $('[data-ai-accept]', tile)!.addEventListener('click', () => {
    setSplit(0);
    status.textContent = 'Фото додано в товар «Футболка»';
  });
}

function growth() {
  aiPhoto();

  const sw = $<HTMLButtonElement>('[data-pause-switch]');
  const shop = $('[data-pause-shop]');
  sw?.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    shop?.classList.toggle('is-paused', on);
  });
}

/* ---------- Hryvnia at today's NBU rate ---------- */
// The build puts the day's rate into the HTML; here the figures follow the NBU rate for today, so a
// page built last week still shows the current price. Cached for the session; no cookies, no referrer.
async function uahLive() {
  const billed = $$('[data-billed]');
  const spans = $$('[data-uah]');
  if (!billed.length && !spans.length) return;
  let rate = 0;
  try {
    const cached = JSON.parse(sessionStorage.getItem('cartium-nbu-usd') || 'null');
    if (cached && Date.now() - cached.t < 6 * 36e5) rate = cached.rate;
  } catch {}
  if (!rate) {
    try {
      const r = await fetch(NBU_USD_URL, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      rate = Number((await r.json())?.[0]?.rate) || 0;
      if (rate) sessionStorage.setItem('cartium-nbu-usd', JSON.stringify({ rate, t: Date.now() }));
    } catch {
      return;
    }
  }
  if (!rate) return;
  const yearly = $('[data-pricing] [data-period="yearly"]')?.getAttribute('aria-checked') === 'true';
  billed.forEach((el) => {
    const m = Number(el.dataset.usdMonthly);
    const y = Number(el.dataset.usdYearly);
    if (!m || !y) return;
    el.dataset.monthlyText = billedText('monthly', m, y, rate);
    el.dataset.yearlyText = billedText('yearly', m, y, rate);
    el.textContent = yearly ? el.dataset.yearlyText : el.dataset.monthlyText;
  });
  spans.forEach((el) => {
    const usd = Number(el.dataset.usd);
    if (usd) el.textContent = `≈ ${uah(usd, rate)}`;
  });
}

/* ---------- Pricing ---------- */
function pricing() {
  const section = $('[data-pricing]');
  const group = section?.querySelector<HTMLElement>('[role="radiogroup"]');
  if (!section || !group) return;
  const prices = $$('[data-price]', section);
  const billed = $$('[data-billed]', section);
  radioGroup(group, (btn) => {
    const period = btn.dataset.period === 'yearly' ? 'yearly' : 'monthly';
    prices.forEach((el) => {
      const to = Number(el.dataset[period]);
      const from = Number(el.textContent);
      if (reduceMotion) {
        el.textContent = String(to);
        return;
      }
      const o = { v: from };
      gsap.to(o, { v: to, duration: 0.6, ease: 'power3.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) });
      gsap.fromTo(el, { y: period === 'yearly' ? 10 : -10 }, { y: 0, duration: 0.6, ease: EASE });
    });
    billed.forEach((el) => (el.textContent = el.dataset[`${period}Text`] ?? ''));
  });
  // Arrived from the launch-prices card on another page: open the prices on the yearly tab.
  try {
    if (sessionStorage.getItem('cartium-period') === 'yearly') {
      sessionStorage.removeItem('cartium-period');
      group.querySelector<HTMLElement>('[data-period="yearly"]')?.click();
    }
  } catch {}

  // One lit card at a time: the one under the pointer or focus, back to Pro when you leave.
  const cards = $$('[data-plan]', section);
  const home = cards.find((c) => c.classList.contains('plan--featured')) ?? cards[0];
  const light = (card: HTMLElement) => cards.forEach((c) => c.classList.toggle('is-on', c === card));
  if (finePointer) {
    cards.forEach((c) => c.addEventListener('pointerenter', () => light(c)));
    $('[data-plans]', section)?.addEventListener('pointerleave', () => home && light(home));
  }
  section.addEventListener('focusin', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('[data-plan]');
    if (card) light(card);
  });
}

/* ---------- Grid reveals ---------- */
function reveals() {
  if (reduceMotion) return;
  const groups = ['.tools .tool', '.ways-grid .way', '.plans .plan', '.faq-list .qa', '.verdicts .verdict-card', '.own-grid .own-card'];
  groups.forEach((sel) => {
    const items = $$(sel);
    if (!items.length) return;
    // A row of cards settles almost together: a fade and a short rise, 40 ms apart. Cards on
    // screen at load come in straight away; only those already scrolled past are left alone.
    const below = items.filter((el) => el.getBoundingClientRect().bottom > 0);
    if (!below.length) return;
    below.forEach((el) => el.setAttribute('data-rv', ''));
    gsap.set(below, { autoAlpha: 0, y: RISE });
    ScrollTrigger.batch(below, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.04,
          ease: RISE_EASE,
          overwrite: true,
          clearProps: 'transform',
        }),
    });
  });

  // The closing panel opens up as it arrives.
  const final = $('[data-final]');
  if (final) {
    gsap.fromTo(
      final,
      { clipPath: 'inset(8% 6% 8% 6% round 48px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 40px)', ease: 'none', scrollTrigger: { trigger: final, start: 'top 95%', end: 'top 45%', scrub: true } },
    );
    // The closing line arrives small and grows to full size as the panel opens.
    gsap.fromTo(
      '.final-copy .h2',
      { scale: 0.74, autoAlpha: 0.35 },
      { scale: 1, autoAlpha: 1, transformOrigin: '0% 100%', ease: 'none', scrollTrigger: { trigger: final, start: 'top bottom', end: 'top 25%', scrub: 0.6 } },
    );
    gsap.fromTo('.final-mark', { rotation: -8, yPercent: 10 }, { rotation: 0, yPercent: -6, ease: 'none', scrollTrigger: { trigger: final, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
}

/* ---------- Comparison table ---------- */
function compare() {
  const section = $('[data-compare]');
  if (!section) return;
  const table = $('[data-compare-table]', section)!;
  const group = $('[role="radiogroup"]', section)!;
  // On phones Cartium faces one rival at a time; the rival column slides in on each switch.
  radioGroup(group, (btn) => {
    table.dataset.show = btn.dataset.rival;
    if (reduceMotion) return;
    table.classList.remove('is-swapping');
    void table.offsetWidth;
    table.classList.add('is-swapping');
  });
  if (reduceMotion || table.getBoundingClientRect().bottom < 0) return;
  // Rows fill in one after another, Cartium's cell first in each.
  root.classList.add('compare-ready');
  table.setAttribute('data-rv', '');
  ScrollTrigger.batch($$('[data-compare-row]', table), {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => batch.forEach((row, i) => window.setTimeout(() => row.classList.add('is-in'), i * 110)),
  });
}

/* ---------- Headlines ---------- */
// A section head opens as one block: the heading, its lead and buttons fade in and rise 12px
// together, with only a breath between them. Big panels marked data-rise settle with the scroll.
function headlines() {
  if (reduceMotion) return;
  $$('main section:not([data-hero]) .h2').forEach((h) => {
    if (h.getBoundingClientRect().bottom < 0) return;
    const followers = [...(h.parentElement?.children ?? [])].filter((el) => el !== h) as HTMLElement[];
    const head = [h, ...followers];
    head.forEach((el) => el.setAttribute('data-rv', ''));
    gsap.set(head, { autoAlpha: 0, y: RISE });
    ScrollTrigger.create({
      trigger: h,
      start: 'top 88%',
      once: true,
      onEnter: () => gsap.to(head, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06, ease: RISE_EASE, clearProps: 'transform' }),
    });
  });

  $$('[data-rise]').forEach((el) =>
    gsap.fromTo(
      el,
      { y: 24, autoAlpha: 0.4 },
      { y: 0, autoAlpha: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 70%', scrub: 0.6 } },
    ),
  );
}

/* ---------- Facts count up ---------- */
// Each figure counts up once from zero as the row arrives; tabular digits keep the width still.
function factCount() {
  if (reduceMotion) return;
  const nums = $$('.hero-fact-num > span');
  if (!nums.length) return;
  nums.forEach((el) => {
    const to = Number(el.textContent);
    if (!to) return;
    el.textContent = '0';
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(o, { v: to, duration: 1.6, delay: 0.25, ease: 'power3.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) }),
    });
  });
}

/* ---------- Ticks that draw themselves ---------- */
// Plan ticks are wiped in left to right, one after another, as each card's list comes into view.
function drawTicks() {
  if (reduceMotion) return;
  const plans = $$('[data-plan]');
  if (!plans.length) return;
  root.classList.add('ticks-ready');
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.closest('[data-plan]')?.classList.add('is-drawn');
      }),
    { rootMargin: '0px 0px -12% 0px' },
  );
  plans.forEach((p) => io.observe($('.plan-features', p) ?? p));
}

/* ---------- Card spotlight ---------- */
// One delegated listener writes the pointer position into the hovered .spot card.
function spotlight() {
  if (!finePointer || reduceMotion) return;
  let raf = 0;
  let last: PointerEvent | null = null;
  document.addEventListener(
    'pointermove',
    (e) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = (last?.target as Element | null)?.closest?.<HTMLElement>('.spot');
        if (!el || !last) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${last.clientX - r.left}px`);
        el.style.setProperty('--my', `${last.clientY - r.top}px`);
      });
    },
    { passive: true },
  );
}

/* ---------- Sticky phone CTA ---------- */
function stickyCta() {
  const bar = $('[data-sticky-cta]');
  const hero = $('[data-hero]');
  const final = $('[data-final]');
  if (!bar || !hero) return;
  let heroVisible = true;
  let finalVisible = false;
  const link = bar.querySelector('a');
  const sync = () => {
    const show = !heroVisible && !finalVisible && !menuOpen;
    bar.classList.toggle('is-visible', show);
    bar.setAttribute('aria-hidden', String(!show));
    link?.setAttribute('tabindex', show ? '0' : '-1');
  };
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    sync();
  }).observe(hero);
  if (final)
    new IntersectionObserver(([e]) => {
      finalVisible = e.isIntersecting;
      sync();
    }).observe(final);
}

/* ---------- Everything else ---------- */
// Every other block on the page (a paragraph, a list item, a button, a card, a phone) fades in with
// a 12px rise as it scrolls in; phones and pictures settle from a little further, since they are
// the product. Neighbours are 40 ms apart, so a group reads as one. It runs as a Web Animation that
// is cancelled once it ends, so it never leaves styles behind on the element.
function autoReveal() {
  if (reduceMotion || !('animate' in Element.prototype)) return;
  const blocks = 'h2, h3, h4, p, li, .btn, figure, article, table, picture, img, dl, blockquote, [role="tablist"], [role="radiogroup"], .iphone, .dchat';
  const skip = '[data-hero], [data-story], [data-rise], [data-rv], [hidden], .sr-only';
  const found = new Set($$(blocks, document.querySelector('main') ?? document).concat($$(blocks, $('footer') ?? document.body)));
  const items = [...found].filter((el) => {
    if (el.closest(skip) || el.querySelector('[data-rv]')) return false;
    // Only the outermost block moves; whatever sits inside it rides along.
    for (let up = el.parentElement; up; up = up.parentElement) if (found.has(up)) return false;
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0;
  });
  const anims = new Map<Element, Animation>();
  const media = 'figure, picture, img, .iphone';
  items.forEach((el) => {
    const isMedia = el.matches(media);
    const a = el.animate([{ opacity: 0, translate: `0 ${isMedia ? 28 : RISE}px` }, {}], {
      duration: isMedia ? 900 : 600,
      easing: RISE_CSS,
      fill: 'both',
    });
    a.pause();
    anims.set(el, a);
  });
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e, i) => {
          io.unobserve(e.target);
          const a = anims.get(e.target)!;
          a.onfinish = () => a.cancel();
          window.setTimeout(() => a.play(), Math.min(i * 40, 160));
        });
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  items.forEach((el) => io.observe(el));
}

/* ---------- Boot ---------- */
// The hero intro is pure CSS. The interactive blocks are wired once the browser is idle, which
// keeps the first render and input free of their measurement work.
const idle = (fn: () => void) => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fn, { timeout: 700 });
  else setTimeout(fn, 200);
};

heroMotion();
spotlight();
window.setTimeout(startNotifCycle, 2200);

// Entrances are wired straight away rather than on idle: whatever is on screen at load is hidden
// before it is painted and then comes in, instead of flashing up and vanishing first.
storyReveal(storyShop);
compare();
headlines();
reveals();
factCount();
drawTicks();
autoReveal();

idle(() => {
  initDemo();
  stickyCta();
  growth();
  pricing();
  uahLive();
  const mm = gsap.matchMedia();
  launch(mm);
  showcase();
  stages();
  initPointer();
  ScrollTrigger.refresh();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  if (location.hash.length > 1) window.setTimeout(() => scrollToHash(location.hash), 300);
});
