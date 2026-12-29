import { esc, hasText } from '../utils/dom.js';

async function initLegal() {
  const root = document.getElementById('legal-root');
  if (!root) return;

  const res = await fetch('/api/content', { cache: 'no-store' });
  const content = await res.json();

  const isTerms = window.location.pathname.startsWith('/terms');
  const legal = content.legal || {};
  const settings = content.settings || {};
  const contactEmail = settings.business?.email || '';

  const title = isTerms ? legal.termsTitle || 'Terms & Conditions' : legal.privacyTitle || 'Privacy Policy';
  const draftNote = isTerms ? legal.termsDraftNote : legal.privacyDraftNote;
  const sections = isTerms ? legal.termsSections || [] : legal.privacySections || [];

  document.title = `${title} | RAWFRMEMEDIA`;

  root.innerHTML = `
    <header class="border-b border-white/10 bg-[#0D0B09]">
      <div class="container-rawfrmemedia h-20 flex items-center justify-between">
        <a href="/" class="flex items-center gap-3">
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 3L33 30H3L18 3Z" stroke="#FDB913" stroke-width="2.5" stroke-linejoin="round" />
            <path d="M18 11L25 25H11L18 11Z" fill="#FDB913" />
          </svg>
          <span class="text-lg font-extrabold tracking-tight text-white">RAWFRME<span class="text-[#FDB913]">MEDIA</span></span>
        </a>
        <a href="/" class="btn-pill btn-outline-gold px-5 py-2 text-xs sm:text-sm">← Back to Website</a>
      </div>
    </header>

    <main class="container-rawfrmemedia py-16 md:py-24 max-w-3xl">
      ${
        hasText(draftNote)
          ? `<div class="mb-8 rounded-lg border border-[#FDB913]/40 bg-[#FDB913]/10 px-4 py-3 text-sm font-medium text-[#FDB913]">
              ${esc(draftNote)}
            </div>`
          : ''
      }

      <h1 class="heading-tight text-4xl sm:text-5xl text-white mb-10">${esc(title)}</h1>

      <div class="space-y-8">
        ${sections
          .map(
            (sec) => `
          <section class="space-y-2">
            ${hasText(sec.heading) ? `<h2 class="text-xl font-bold text-[#FDB913]">${esc(sec.heading)}</h2>` : ''}
            ${hasText(sec.body) ? `<p class="text-sm sm:text-base text-white/80 leading-relaxed">${esc(sec.body)}</p>` : ''}
          </section>
        `
          )
          .join('')}
      </div>

      ${
        !isTerms && hasText(contactEmail)
          ? `<div class="mt-10 pt-6 border-t border-white/10 text-sm text-white/75">
              For privacy or data deletion requests, contact us at
              <a href="mailto:${esc(contactEmail)}" class="text-[#FDB913] underline">${esc(contactEmail)}</a>.
            </div>`
          : ''
      }
    </main>

    <footer class="border-t border-white/10 py-8 text-center text-xs text-white/50">
      ${esc(content.footer?.copyright || '© 2026 RAWFRMEMEDIA. All rights reserved.')}
    </footer>
  `;
}

initLegal();
