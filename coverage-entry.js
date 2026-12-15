(() => {
  const block = document.getElementById('scale');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!block || reduced.matches || !('IntersectionObserver' in window) ||
      !('ResizeObserver' in window) || block.matches(':focus-within')) return;

  const frame = block.querySelector('.container');
  const grid = block.querySelector('.bento-grid');
  const photo = block.querySelector('.bento-photo-wrap');
  if (frame.getBoundingClientRect().top < innerHeight * .8 && location.hash !== '#scale') return;

  const choice = new URLSearchParams(location.search).get('entry');
  const mode = ['slide','split'].includes(choice) ? choice : 'field';
  const mobile = matchMedia('(max-width: 900px)');
  const startAt = {field: .39, slide: .17, split: .26};
  let resize, trigger;

  // Fit the real photo over the frame, keeping its aspect ratio and final layout.
  function fit() {
    const target = mobile.matches ? photo.parentElement : grid;
    const w = target.clientWidth, h = target.clientHeight;
    const pw = photo.offsetWidth, ph = photo.offsetHeight;
    if (!pw || !ph) return;
    const zoom = Math.max((w + 2) / pw, (h + 2) / ph);
    const dx = (w - pw * zoom) / 2, dy = (h - ph * zoom) / 2;
    photo.style.setProperty('--from-field', `translate(${dx-photo.offsetLeft}px,${dy-photo.offsetTop}px) scale(${zoom})`);
    photo.style.setProperty('--field-crop', `inset(${(-dy-1)/zoom}px ${(-dx-1)/zoom}px round 0px)`);
  }

  // Draw the plots only when the photo itself is visible, even on a slow scroll.
  const plots = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .12) return;
    plots.disconnect();
    block.classList.add('plots-visible');
  }, {threshold: .12});

  function finish(event) {
    if (event?.type === 'animationend' && event.animationName !== 'field-settle' &&
        event.animationName !== 'frame-slide' &&
        !(event.animationName === 'split-open' && event.target.matches('.bento-thesis'))) return;
    trigger.disconnect();
    resize?.disconnect();
    block.removeEventListener('animationend', finish);
    block.removeEventListener('focusin', finish);
    reduced.removeEventListener('change', finish);
    block.removeAttribute('data-entry');
    block.classList.remove('entry-running');
    photo.style.removeProperty('--from-field');
    photo.style.removeProperty('--field-crop');
    if (event?.type === 'animationend') plots.observe(photo);
    else block.classList.remove('plots-ready');
    block.dispatchEvent(new Event('coverage:ready'));
  }

  // Observe the stationary wrapper. A horizontal entrance moves the grid offscreen.
  const threshold = Math.min(1, innerHeight / frame.offsetHeight) * startAt[mode];
  trigger = new IntersectionObserver(([entry]) => {
    if (entry.boundingClientRect.bottom <= 0 ||
        (entry.isIntersecting && entry.boundingClientRect.top < -40)) return finish();
    if (entry.intersectionRatio < threshold) return;
    trigger.disconnect();
    resize?.disconnect();
    block.classList.add('entry-running');
  }, {threshold});
  if (mode === 'field') {
    fit();
    resize = new ResizeObserver(fit);
    resize.observe(grid);
    resize.observe(photo);
  }
  block.dataset.entry = mode;
  block.classList.add('plots-ready');
  block.addEventListener('animationend', finish);
  block.addEventListener('focusin', finish);
  reduced.addEventListener('change', finish);
  trigger.observe(frame);
})();
