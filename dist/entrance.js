if (window.gsap) {
  const motion = window.gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const copy = document.querySelector('[data-intro-copy]');
    const chart = document.querySelector('[data-intro-chart]');
    if (!copy || !chart) return;
    window.gsap.timeline({ defaults: { ease: 'power2.out', clearProps: 'transform,opacity' } })
      .from(copy, { y: 14, opacity: 0.3, duration: 0.52 })
      .from(chart, { y: 10, opacity: 0.4, duration: 0.52 }, '<0.12');
  });
}
