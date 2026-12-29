import { esc, hasText } from '../utils/dom.js';
import { applyThemeToDocument } from '../utils/theme.js';

async function initLegal() {
  const root = document.getElementById('legal-root');
  if (!root) return;

  const res = await fetch('/api/content', { cache: 'no-store' });
  const content = await res.json();

  applyThemeToDocument(content.theme);

  const isTerms = window.location.pathname.startsWith('/terms');
  const legal = content.legal || {};
  const settings = content.settings || {};
  const contactEmail = settings.business?.email || '';

  const title = isTerms ? legal.termsTitle || 'Terms & Conditions' : legal.privacyTitle || 'Privacy Policy';
  const draftNote = isTerms ? legal.termsDraftNote : legal.privacyDraftNote;
  const sections = isTerms ? legal.termsSections || [] : legal.privacySections || [];

  document.title = `${title} | RAWFRMEMEDIA`;

  root.innerHTML = `
    <header class="border-b border-white/10" style="background-color: var(--color-black)">
      <div class="container-rawfrmemedia h-20 flex items-center justify-between">
        <a href="/" class="flex items-center gap-3">
          ${
            hasText(settings.logo)
              ? `<img src="${esc(settings.logo)}" alt="${esc(settings.logoAlt || 'RAWFRMEMEDIA')}" class="h-8 w-auto object-contain" />`
              : `<svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <path d="M18 3L33 30H3L18 3Z" stroke="var(--color-gold)" stroke-width="2.5" stroke-linejoin="round" />
                  <path d="M18 11L25 25H11L18 11Z" fill="var(--color-gold)" />
                </svg>`
          }
          <span class="text-lg font-extrabold tracking-tight" style="color: var(--color-white)">RAWFRME<span style="color: var(--color-gold)">MEDIA</span></span>
        </a>
        <a href="/" class="btn-pill btn-outline-gold px-5 py-2 text-xs sm:text-sm">← Back to Website</a>
      </div>
    </header>

    <main class="container-rawfrmemedia py-16 md:py-24 max-w-3xl">
      ${
        hasText(draftNote)
          ? `<div class="mb-8 rounded-lg px-4 py-3 text-sm font-medium" style="border: 1px solid rgba(var(--color-gold-rgb), 0.4); background-color: rgba(var(--color-gold-rgb), 0.1); color: var(--color-gold)">
              ${esc(draftNote)}
            </div>`
          : ''
      }

      <h1 class="heading-tight text-4xl sm:text-5xl mb-10" style="color: var(--color-white)">${esc(title)}</h1>

      <div class="space-y-8">
        ${sections
          .map(
            (sec) => `
          <section class="space-y-2">
            ${hasText(sec.heading) ? `<h2 class="text-xl font-bold" style="color: var(--color-gold)">${esc(sec.heading)}</h2>` : ''}
            ${hasText(sec.body) ? `<p class="text-sm sm:text-base leading-relaxed" style="color: color-mix(in srgb, var(--color-white) 80%, transparent)">${esc(sec.body)}</p>` : ''}
          </section>
        `
          )
          .join('')}
      </div>

      ${
        !isTerms && hasText(contactEmail)
          ? `<div class="mt-10 pt-6 border-t border-white/10 text-sm" style="color: color-mix(in srgb, var(--color-white) 75%, transparent)">
              For privacy or data deletion requests, contact us at
              <a href="mailto:${esc(contactEmail)}" class="underline" style="color: var(--color-gold)">${esc(contactEmail)}</a>.
            </div>`
          : ''
      }
    </main>

    <footer class="border-t border-white/10 py-8 text-center text-xs" style="color: color-mix(in srgb, var(--color-white) 50%, transparent)">
      ${esc(content.footer?.copyright || '© 2026 RAWFRMEMEDIA. All rights reserved.')}
    </footer>
  `;
}

initLegal();
