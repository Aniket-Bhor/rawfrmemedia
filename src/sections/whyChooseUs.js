import { esc, hasText } from '../utils/dom.js';
import { animateSectionCards } from '../utils/animate.js';

export function initWhyChooseUs(data = {}, ctx = {}) {
  const section = document.getElementById('whyChooseUs');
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
    ? data.items.filter((i) => hasText(i.title) || hasText(i.description))
    : [];
  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);

  section.innerHTML = `
    <div class="container-rawfrmemedia relative z-10">
      <div class="mb-12">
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
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              ${items
                .map(
                  (item, idx) => `
                <article class="why-card rounded-[12px] bg-white border border-black/10 p-6 shadow-sm hover:-translate-y-1 transition-transform duration-300">
                  <div class="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black mb-5" style="background-color: color-mix(in srgb, var(--color-gold) 18%, transparent); color: var(--color-black)">
                    0${idx + 1}
                  </div>
                  ${hasText(item.title) ? `<h3 class="text-lg font-bold mb-2" style="color: var(--color-black)">${esc(item.title)}</h3>` : ''}
                  ${hasText(item.description) ? `<p class="text-sm leading-relaxed" style="color: var(--color-muted)">${esc(item.description)}</p>` : ''}
                </article>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  animateSectionCards(section, section.querySelectorAll('.why-card'), ctx.reducedMotion);
}
