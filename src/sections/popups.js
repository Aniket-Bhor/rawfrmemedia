import { esc, hasText } from '../utils/dom.js';
import { getEmbedUrl } from '../utils/video.js';

let contactOpenedAt = 0;

export function openContactModal() {
  const modal = document.getElementById('contact-modal');
  if (!modal) return;
  contactOpenedAt = Date.now();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  modal.querySelector('input[name="name"]')?.focus();
}

export function closeContactModal() {
  const modal = document.getElementById('contact-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

export function openPortfolioModal(project = {}) {
  const modal = document.getElementById('portfolio-modal');
  if (!modal) return;

  const embedUrl = getEmbedUrl(project.videoUrl);
  const hasImg = hasText(project.image);
  const hasCat = hasText(project.category);
  const hasTitle = hasText(project.title);
  const hasDesc = hasText(project.description);

  modal.innerHTML = `
    <div class="relative w-full max-w-3xl rounded-[12px] p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto" style="background-color: color-mix(in srgb, var(--color-black) 95%, white 5%); border: 1px solid color-mix(in srgb, var(--color-gold) 40%, transparent);">
      <button id="close-portfolio-modal" type="button" aria-label="Close project" class="absolute top-4 right-4 z-10 w-9 h-9 rounded-full border border-white/20 bg-black/60 flex items-center justify-center text-white hover:border-[var(--color-gold)] transition-colors cursor-pointer">
        ✕
      </button>

      ${
        embedUrl
          ? `<div class="aspect-video w-full rounded-[12px] overflow-hidden bg-black border border-white/10 mb-5">
              <iframe src="${esc(embedUrl)}" title="${esc(project.title || 'Project video')}" class="w-full h-full" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>
            </div>`
          : hasImg
            ? `<div class="w-full max-h-[55vh] rounded-[12px] overflow-hidden bg-black border border-white/10 mb-5">
                <img src="${esc(project.image)}" alt="${esc(project.title || '')}" class="w-full h-full object-cover max-h-[55vh]" />
              </div>`
            : ''
      }

      ${
        hasCat
          ? `<div class="section-label mb-2" style="color: var(--color-gold)"><span class="section-label-line"></span><span>${esc(project.category)}</span></div>`
          : ''
      }
      ${
        hasTitle
          ? `<h3 class="heading-tight text-2xl sm:text-3xl mb-3" style="color: var(--color-white)">${esc(project.title)}</h3>`
          : ''
      }
      ${
        hasDesc
          ? `<p class="text-sm sm:text-base leading-relaxed mb-5" style="color: color-mix(in srgb, var(--color-white) 78%, transparent)">${esc(project.description)}</p>`
          : ''
      }

      <button type="button" id="portfolio-enquire-btn" class="btn-pill btn-gold px-6 py-2.5 text-sm cursor-pointer">
        <span>Start a Similar Project</span>
        <span class="arrow-icon" aria-hidden="true">→</span>
      </button>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');

  document.getElementById('close-portfolio-modal')?.addEventListener('click', closePortfolioModal);
  document.getElementById('portfolio-enquire-btn')?.addEventListener('click', () => {
    closePortfolioModal();
    openContactModal();
  });
}

export function closePortfolioModal() {
  const modal = document.getElementById('portfolio-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  modal.innerHTML = '';
}

export function initPopupsAndWhatsApp(settings = {}, serviceItems = []) {
  const servicesList = Array.isArray(serviceItems)
    ? serviceItems.map((s) => s.title).filter((t) => hasText(t))
    : [];

  const contactModal = document.getElementById('contact-modal');
  if (contactModal) {
    contactModal.innerHTML = `
      <div class="relative w-full max-w-2xl rounded-[12px] p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto" style="background-color: color-mix(in srgb, var(--color-black) 95%, white 5%); border: 1px solid color-mix(in srgb, var(--color-gold) 40%, transparent);">
        <button id="close-contact-modal" type="button" aria-label="Close contact form" class="absolute top-4 right-4 w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:border-[var(--color-gold)] transition-colors cursor-pointer">
          ✕
        </button>

        <div class="section-label mb-3" style="color: var(--color-gold)">
          <span class="section-label-line"></span>
          <span>START A PROJECT</span>
        </div>
        <h3 class="heading-tight text-2xl sm:text-3xl mb-2" style="color: var(--color-white)">
          Tell Us About <span style="color: var(--color-gold)">Your Project.</span>
        </h3>
        <p class="text-sm mb-6" style="color: color-mix(in srgb, var(--color-white) 70%, transparent)">
          Share a little about your brand and goals, and our team will get back to you.
        </p>

        <div id="contact-feedback" class="hidden mb-4 rounded-lg px-4 py-3 text-sm font-medium"></div>

        <form id="contact-popup-form" class="space-y-4" novalidate>
          <!-- Honeypot spam trap -->
          <input type="text" name="website" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-name">Name *</label>
              <input id="cf-name" name="name" type="text" required minlength="2" placeholder="Your full name"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-company">Company / Brand</label>
              <input id="cf-company" name="company" type="text" placeholder="Your brand name"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-email">Work Email *</label>
              <input id="cf-email" name="email" type="email" required placeholder="you@company.com"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-phone">Phone / WhatsApp *</label>
              <input id="cf-phone" name="phone" type="tel" required minlength="6" placeholder="+91 98765 43210"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-website">Website or Social Link</label>
              <input id="cf-website" name="websiteLink" type="url" placeholder="https://instagram.com/yourbrand"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-service">Service Required *</label>
              <select id="cf-service" name="service" required
                class="w-full rounded-lg bg-[var(--color-black)] border border-white/15 px-3.5 py-2.5 text-sm text-[var(--color-white)] focus:outline-none focus:border-[var(--color-gold)]">
                <option value="">Select a service...</option>
                ${servicesList.map((title) => `<option value="${esc(title)}">${esc(title)}</option>`).join('')}
                <option value="Multiple / Full Campaign">Multiple / Full Campaign</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-message">Project Brief *</label>
            <textarea id="cf-message" name="message" rows="3" required minlength="5" placeholder="Tell us about your concept, goals, and deliverables..."
              class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]"></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-budget">Budget Range (Optional)</label>
              <select id="cf-budget" name="budget"
                class="w-full rounded-lg bg-[var(--color-black)] border border-white/15 px-3.5 py-2.5 text-sm text-[var(--color-white)] focus:outline-none focus:border-[var(--color-gold)]">
                <option value="">Prefer not to say</option>
                <option value="Under ₹50,000">Under ₹50,000</option>
                <option value="₹50,000 – ₹1,50,000">₹50,000 – ₹1,50,000</option>
                <option value="₹1,50,000 – ₹5,00,000">₹1,50,000 – ₹5,00,000</option>
                <option value="₹5,00,000+">₹5,00,000+</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-date">Expected Shoot / Delivery Date</label>
              <input id="cf-date" name="deliveryDate" type="date"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-location">Location / City</label>
              <input id="cf-location" name="location" type="text" placeholder="e.g. Mumbai, Delhi, Remote"
                class="w-full rounded-lg bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--color-gold)]" />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-white/75 mb-1.5" for="cf-referral">How did you hear about us?</label>
              <select id="cf-referral" name="referral"
                class="w-full rounded-lg bg-[var(--color-black)] border border-white/15 px-3.5 py-2.5 text-sm text-[var(--color-white)] focus:outline-none focus:border-[var(--color-gold)]">
                <option value="">Select an option...</option>
                <option value="Instagram">Instagram</option>
                <option value="YouTube">YouTube</option>
                <option value="Google Search">Google Search</option>
                <option value="Referral / Word of Mouth">Referral / Word of Mouth</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <label class="flex items-start gap-3 pt-1 cursor-pointer text-xs text-white/80">
            <input id="cf-consent" name="consent" type="checkbox" required class="mt-0.5 w-4 h-4 accent-[var(--color-gold)] cursor-pointer shrink-0" />
            <span>I agree to be contacted about my enquiry. *</span>
          </label>

          <button id="cf-submit-btn" type="submit" class="btn-pill btn-gold w-full justify-center py-3.5 text-sm font-bold cursor-pointer">
            <span>Send Enquiry</span>
            <span class="arrow-icon" aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    `;

    document.getElementById('close-contact-modal')?.addEventListener('click', closeContactModal);
    contactModal.addEventListener('click', (e) => {
      if (e.target === contactModal) closeContactModal();
    });

    const form = document.getElementById('contact-popup-form');
    const feedback = document.getElementById('contact-feedback');
    const submitBtn = document.getElementById('cf-submit-btn');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        websiteLink: String(fd.get('websiteLink') || '').trim(),
        service: String(fd.get('service') || '').trim(),
        message: String(fd.get('message') || '').trim(),
        budget: String(fd.get('budget') || '').trim(),
        deliveryDate: String(fd.get('deliveryDate') || '').trim(),
        location: String(fd.get('location') || '').trim(),
        referral: String(fd.get('referral') || '').trim(),
        consent: Boolean(fd.get('consent')),
        website: String(fd.get('website') || ''),
        elapsedMs: Date.now() - contactOpenedAt,
      };

      const showFeedback = (ok, text) => {
        if (!feedback) return;
        feedback.textContent = text;
        feedback.className = `mb-4 rounded-lg px-4 py-3 text-sm font-medium ${
          ok
            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
            : 'bg-red-500/15 border border-red-500/40 text-red-200'
        }`;
      };

      if (payload.name.length < 2) return showFeedback(false, 'Please enter your name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return showFeedback(false, 'Please enter a valid work email.');
      if (payload.phone.length < 6) return showFeedback(false, 'Please enter a valid phone / WhatsApp number.');
      if (!payload.service) return showFeedback(false, 'Please select a service.');
      if (payload.message.length < 5) return showFeedback(false, 'Please enter a short project brief.');
      if (!payload.consent) return showFeedback(false, 'Please agree to be contacted about your enquiry.');

      submitBtn.disabled = true;
      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not send enquiry.');
        showFeedback(true, 'Thank you! Your enquiry has been received.');
        form.reset();
        setTimeout(() => {
          closeContactModal();
          if (feedback) feedback.className = 'hidden';
        }, 1800);
      } catch (err) {
        showFeedback(false, err.message);
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  const portfolioModal = document.getElementById('portfolio-modal');
  portfolioModal?.addEventListener('click', (e) => {
    if (e.target === portfolioModal) closePortfolioModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeContactModal();
      closePortfolioModal();
    }
  });

  const waContainer = document.getElementById('whatsapp-float');
  if (waContainer) {
    const digits = String(settings.whatsappNumber || '').replace(/\D/g, '');
    if (settings.whatsappEnabled && digits.length >= 6) {
      waContainer.innerHTML = `
        <a
          href="https://wa.me/${esc(digits)}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          class="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#25D366] text-white shadow-xl shadow-black/40 flex items-center justify-center hover:scale-105 transition-transform duration-300"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12.03 2a10 10 0 0 0-8.6 15.1L2 22l5.05-1.32A10 10 0 1 0 12.03 2zm5.82 14.18c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.38-5.15-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.17 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.69-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41z" />
          </svg>
        </a>
      `;
    } else {
      waContainer.innerHTML = '';
    }
  }
}
