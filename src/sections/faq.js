import { esc, hasText } from '../utils/dom.js';
import { animateSectionCards } from '../utils/animate.js';

export function initFAQ(data = {}, ctx = {}) {
  const section = document.getElementById('faq');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-cream)';
  section.style.color = 'var(--color-black)';

  const items = Array.isArray(data.items)
    ? data.items.filter((i) => hasText(i.question) || hasText(i.answer))
    : [];
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);

  section.innerHTML = `
    <div class="container-rawfrmemedia relative z-10">
      <div class="max-w-3xl mb-12">
        ${
          hasLabel
            ? `<div class="section-label mb-4" style="color: var(--color-gold)">
                <span class="section-label-line"></span>
                <span>${esc(data.label)}</span>
              </div>`
            : ''
        }
        ${
          hasHeading
            ? `<h2 class="heading-tight text-4xl sm:text-5xl md:text-[52px]" style="color: var(--color-black)">
                ${esc(data.heading)} <span style="color: var(--color-gold)">${esc(data.goldWord)}</span>
              </h2>`
            : ''
        }
      </div>

      ${
        items.length > 0
          ? `<div class="max-w-4xl space-y-3">
              ${items
                .map(
                  (item, idx) => `
                <div class="faq-item rounded-[12px] bg-white border border-black/10 overflow-hidden shadow-sm">
                  <button
                    type="button"
                    data-faq-btn="${idx}"
                    aria-expanded="false"
                    class="w-full flex items-center justify-between gap-4 text-left px-6 py-4.5 font-bold text-base sm:text-lg cursor-pointer hover:bg-black/[0.02] transition-colors"
                    style="color: var(--color-black)"
                  >
                    <span>${esc(item.question)}</span>
                    <span class="faq-plus text-xl font-bold shrink-0 transition-transform duration-300" style="color: var(--color-gold)" aria-hidden="true">+</span>
                  </button>
                  <div data-faq-panel="${idx}" class="hidden px-6 pb-5 text-sm sm:text-base leading-relaxed" style="color: var(--color-muted)">
                    ${esc(item.answer)}
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  section.querySelectorAll('[data-faq-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = btn.getAttribute('data-faq-btn');
      const panel = section.querySelector(`[data-faq-panel="${idx}"]`);
      const plus = btn.querySelector('.faq-plus');
      if (!panel) return;
      const isOpen = !panel.classList.contains('hidden');
      panel.classList.toggle('hidden', isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
      if (plus) plus.style.transform = !isOpen ? 'rotate(45deg)' : '';
    });
  });

  animateSectionCards(section, section.querySelectorAll('.faq-item'), ctx.reducedMotion, { y: 22, stagger: 0.05 });
}
