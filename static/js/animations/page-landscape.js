function fade(from, to, position) {
  const fraction = Math.max(0, Math.min(1, (position - from) / (to - from)));
  return fraction * fraction * (3 - 2 * fraction);
}

export function initPageLandscape(landscape) {
  if (!landscape || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let frame = 0;

  function draw() {
    frame = 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const range = Math.max(window.innerHeight * .55, scrollable);
    const progress = Math.max(0, Math.min(1, window.scrollY / range));
    landscape.style.setProperty('--fountain-opacity', fade(.12, .48, progress));
    landscape.style.setProperty('--grove-opacity', fade(.57, .96, progress));
    landscape.style.setProperty('--landscape-offset', (-18 * progress) + 'px');
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(document.body);
  draw();
}
