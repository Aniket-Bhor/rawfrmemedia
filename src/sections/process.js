import { esc, hasText } from '../utils/dom.js';
import { animateSectionCards } from '../utils/animate.js';

export function initProcess(data = {}, ctx = {}) {
  const section = document.getElementById('process');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-cream)';
  section.style.color = 'var(--color-black)';

  const steps = Array.isArray(data.steps)
    ? data.steps.filter((s) => hasText(s.title) || hasText(s.description) || hasText(s.number))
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
        steps.length > 0
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
              ${steps
                .map(
                  (step, idx) => `
                <article class="process-card rounded-[12px] bg-white border border-black/10 p-6 shadow-sm hover:-translate-y-1 transition-transform duration-300">
                  <span class="inline-block text-2xl font-black tracking-tight mb-3" style="color: var(--color-gold)">
                    ${esc(step.number || String(idx + 1).padStart(2, '0'))}
                  </span>
                  ${hasText(step.title) ? `<h3 class="text-lg font-bold mb-1.5" style="color: var(--color-black)">${esc(step.title)}</h3>` : ''}
                  ${hasText(step.description) ? `<p class="text-sm leading-relaxed" style="color: var(--color-muted)">${esc(step.description)}</p>` : ''}
                </article>
              `
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  animateSectionCards(section, section.querySelectorAll('.process-card'), ctx.reducedMotion);
}
