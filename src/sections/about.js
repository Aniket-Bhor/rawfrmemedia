import { esc, hasText } from '../utils/dom.js';
import { animateSectionCards } from '../utils/animate.js';

export function initAbout(data = {}, ctx = {}) {
  const section = document.getElementById('about');
  if (!section) return;

  if (data.visible === false) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  section.style.backgroundColor = 'var(--color-black)';
  section.style.color = 'var(--color-white)';

  const hasLabel = hasText(data.label);
  const hasHeading = hasText(data.heading) || hasText(data.goldWord);
  const hasDesc = hasText(data.description);
  const hasImg = hasText(data.image);
  const hasVision = hasText(data.visionTitle) || hasText(data.visionText);
  const hasMission = hasText(data.missionTitle) || hasText(data.missionText);

  section.innerHTML = `
    <div class="container-rawfrmemedia relative z-10">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div class="${hasImg ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-6">
          ${
            hasLabel
              ? `<div class="about-anim section-label" style="color: var(--color-gold)">
                  <span class="section-label-line"></span>
                  <span>${esc(data.label)}</span>
                </div>`
              : ''
          }
          ${
            hasHeading
              ? `<h2 class="about-anim heading-tight text-4xl sm:text-5xl md:text-[52px]" style="color: var(--color-white)">
                  ${esc(data.heading)} <span style="color: var(--color-gold)">${esc(data.goldWord)}</span>
                </h2>`
              : ''
          }
          ${
            hasDesc
              ? `<p class="about-anim text-base sm:text-lg leading-relaxed max-w-2xl" style="color: color-mix(in srgb, var(--color-white) 78%, transparent)">
                  ${esc(data.description)}
                </p>`
              : ''
          }

          ${
            hasVision || hasMission
              ? `<div class="about-anim grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  ${
                    hasVision
                      ? `<div class="rounded-[12px] border border-white/10 bg-white/[0.03] p-5">
                          ${hasText(data.visionTitle) ? `<h3 class="text-sm font-bold uppercase tracking-wider mb-2" style="color: var(--color-gold)">${esc(data.visionTitle)}</h3>` : ''}
                          ${hasText(data.visionText) ? `<p class="text-sm leading-relaxed" style="color: color-mix(in srgb, var(--color-white) 75%, transparent)">${esc(data.visionText)}</p>` : ''}
                        </div>`
                      : ''
                  }
                  ${
                    hasMission
                      ? `<div class="rounded-[12px] border border-white/10 bg-white/[0.03] p-5">
                          ${hasText(data.missionTitle) ? `<h3 class="text-sm font-bold uppercase tracking-wider mb-2" style="color: var(--color-gold)">${esc(data.missionTitle)}</h3>` : ''}
                          ${hasText(data.missionText) ? `<p class="text-sm leading-relaxed" style="color: color-mix(in srgb, var(--color-white) 75%, transparent)">${esc(data.missionText)}</p>` : ''}
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>

        ${
          hasImg
            ? `<div class="lg:col-span-5 about-anim">
                <div class="relative rounded-[12px] overflow-hidden border border-white/10 aspect-[4/3] lg:aspect-[4/5] shadow-2xl">
                  <img
                    src="${esc(data.image)}"
                    alt="${esc(data.imageAlt || '')}"
                    loading="lazy"
                    class="w-full h-full object-cover"
                  />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none"></div>
                </div>
              </div>`
            : ''
        }
      </div>
    </div>
  `;

  animateSectionCards(section, section.querySelectorAll('.about-anim'), ctx.reducedMotion);
}
