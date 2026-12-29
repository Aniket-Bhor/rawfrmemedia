import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initNavbar } from './sections/navbar.js';
import { initHero } from './sections/hero.js';
import { initAbout } from './sections/about.js';
import { initServices } from './sections/services.js';
import { initWhyChooseUs } from './sections/whyChooseUs.js';
import { initPortfolio } from './sections/portfolio.js';
import { initProcess } from './sections/process.js';
import { initReviews } from './sections/reviews.js';
import { initStats } from './sections/stats.js';
import { initFAQ } from './sections/faq.js';
import { initCTA } from './sections/cta.js';
import { initFooter } from './sections/footer.js';
import { initPopupsAndWhatsApp, openContactModal } from './sections/popups.js';

gsap.registerPlugin(ScrollTrigger);

const REORDERABLE_SECTIONS = [
  'hero', 'about', 'services', 'whyChooseUs', 'portfolio', 'process', 'reviews', 'stats', 'faq', 'cta',
];

function applyTheme(theme = {}) {
  const root = document.documentElement;
  if (theme.gold) root.style.setProperty('--color-gold', theme.gold);
  if (theme.black) root.style.setProperty('--color-black', theme.black);
  if (theme.cream) root.style.setProperty('--color-cream', theme.cream);
  if (theme.white) root.style.setProperty('--color-white', theme.white);
  if (theme.muted) root.style.setProperty('--color-muted', theme.muted);
  if (theme.headingFont) {
    root.style.setProperty('--font-heading', `"${theme.headingFont}", system-ui, -apple-system, sans-serif`);
  }
  if (theme.bodyFont) {
    root.style.setProperty('--font-body', `"${theme.bodyFont}", system-ui, -apple-system, sans-serif`);
  }
}

function setMeta(id, val) {
  const el = document.getElementById(id);
  if (el && typeof val === 'string') el.setAttribute('content', val);
}

function applySiteSettings(settings = {}) {
  if (settings.pageTitle) {
    document.title = settings.pageTitle;
    setMeta('og-title', settings.pageTitle);
    setMeta('tw-title', settings.pageTitle);
  }
  if (typeof settings.metaDescription === 'string') {
    setMeta('site-description', settings.metaDescription);
    setMeta('og-description', settings.metaDescription);
    setMeta('tw-description', settings.metaDescription);
  }
  if (settings.shareImage) {
    setMeta('og-image', settings.shareImage);
    setMeta('tw-image', settings.shareImage);
  }
  if (settings.siteUrl) {
    setMeta('og-url', settings.siteUrl);
  }
  const favicon = document.getElementById('site-favicon');
  if (favicon && settings.favicon) {
    favicon.setAttribute('href', settings.favicon);
  }
}

function reorderSections(order = []) {
  const main = document.getElementById('main-sections');
  if (!main || !Array.isArray(order)) return;
  const finalOrder = [...order.filter((id) => REORDERABLE_SECTIONS.includes(id))];
  REORDERABLE_SECTIONS.forEach((id) => {
    if (!finalOrder.includes(id)) finalOrder.push(id);
  });
  finalOrder.forEach((id) => {
    const el = document.getElementById(id);
    if (el) main.appendChild(el);
  });
}

async function bootstrap() {
  const res = await fetch('/api/content', { cache: 'no-store' });
  const content = await res.json();
  const loadedVersion = String(content._version || res.headers.get('X-Content-Version') || '');

  applyTheme(content.theme);
  applySiteSettings(content.settings);
  reorderSections(content.sectionOrder);

  const systemReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = content.effects || {};
  const animationsEnabled = !systemReduced && fx.allAnimations !== false;

  const sectionVisible = {};
  REORDERABLE_SECTIONS.forEach((id) => {
    sectionVisible[id] = content[id]?.visible !== false;
  });

  const ctx = {
    reducedMotion: !animationsEnabled,
    effects: {
      lightSweep: animationsEnabled && fx.lightSweep !== false,
      parallax: animationsEnabled && fx.parallax !== false,
      particles: animationsEnabled && fx.particles !== false,
      stars: animationsEnabled && fx.stars !== false,
      smokeSteam: animationsEnabled && fx.smokeSteam !== false,
      clouds: animationsEnabled && fx.clouds !== false,
      sparkleTrail: animationsEnabled && fx.sparkleTrail !== false,
    },
    theme: content.theme || {},
    settings: content.settings || {},
    sectionVisible,
  };

  let lenis = null;
  if (!ctx.reducedMotion) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  initNavbar(content.navbar, ctx);
  initHero(content.hero, ctx);
  initAbout(content.about, ctx);
  initServices(content.services, ctx);
  initWhyChooseUs(content.whyChooseUs, ctx);
  initPortfolio(content.portfolio, ctx);
  initProcess(content.process, ctx);
  initReviews(content.reviews, ctx);
  initStats(content.stats, ctx);
  initFAQ(content.faq, ctx);
  initCTA(content.cta, ctx);
  initFooter(content.footer, ctx, content.cta?.socials);
  initPopupsAndWhatsApp(content.settings, content.services?.items);

  const main = document.getElementById('main-sections');
  if (main) main.classList.remove('opacity-0');

  document.querySelectorAll('a[href^="#"], a[href^="mailto:"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId) return;
      if (targetId === '#contact' || anchor.hasAttribute('data-open-contact')) {
        e.preventDefault();
        openContactModal();
        return;
      }
      if (targetId === '#' || !targetId.startsWith('#')) return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl || targetEl.classList.contains('hidden')) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl, { offset: 0 });
      } else {
        targetEl.scrollIntoView({ behavior: 'auto' });
      }
    });
  });

  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
  document.querySelectorAll('img').forEach((img) => {
    if (!img.complete) {
      img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    }
  });

  if (!window.location.pathname.startsWith('/admin')) {
    let reloading = false;
    const triggerReloadIfNewer = (nextVersion) => {
      if (reloading || !nextVersion || String(nextVersion) === loadedVersion) return;
      reloading = true;
      window.location.reload();
    };

    if ('EventSource' in window) {
      const es = new EventSource('/api/events');
      es.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'reload') triggerReloadIfNewer(msg.version);
        } catch {
          // ignore
        }
      };
      es.onerror = () => es.close();
    }

    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel('rawfrmemedia_reload');
      bc.onmessage = (event) => {
        if (event.data?.type === 'reload') triggerReloadIfNewer(event.data.version);
      };
    }
  }
}

bootstrap();
