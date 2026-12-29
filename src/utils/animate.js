import gsap from 'gsap';

export function animateSectionCards(section, elements, reducedMotion, opts = {}) {
  const els = Array.from(elements || []);
  if (!section || els.length === 0) return;

  if (reducedMotion) {
    gsap.set(els, { clearProps: 'transform,opacity' });
    return;
  }

  els.forEach((el) => el.classList.add('is-animating'));

  gsap.fromTo(
    els,
    { y: opts.y ?? 28, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: opts.duration ?? 0.65,
      stagger: opts.stagger ?? 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      onComplete: () => {
        els.forEach((el) => el.classList.remove('is-animating'));
        gsap.set(els, { clearProps: 'transform,opacity' });
      },
      scrollTrigger: {
        trigger: section,
        start: 'top 88%',
        once: true,
      },
    }
  );
}
