(() => {
  const section = document.querySelector('#scale .footprint-data');
  if (!section) return;
  const block = section.closest('#scale');
  const stats = section.querySelector('.footprint-stats');
  const slides = [...stats.children];
  const tracks = [...section.querySelectorAll('.fp-track')];
  const labels = tracks.map(button => button.getAttribute('aria-label'));
  // Archived previews still use a separate button.
  const toggle = section.querySelector('.fp-play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let visible = false;
  let index = 0;
  let timer;

  function playback() {
    const action = paused ? 'Продолжить смену показателей' : 'Приостановить смену показателей';
    if (toggle) {
      toggle.classList.toggle('paused', paused);
      toggle.setAttribute('aria-label', action);
    } else {
      tracks.forEach((button, i) => {
        button.title = i === index ? action : labels[i];
        button.setAttribute('aria-label', i === index ? labels[i] + '. ' + action : labels[i]);
      });
    }
    if (!timer) return;
    if (paused || !visible || document.hidden || block.hasAttribute('data-entry')) timer.pause();
    else timer.play();
  }
  function show(n, manual = false) {
    if (timer) timer.cancel();
    index = (n + slides.length) % slides.length;
    stats.setAttribute('aria-live', manual ? 'polite' : 'off');
    slides.forEach((s, i) => {
      const current = i === index;
      s.classList.toggle('current', current);
      s.setAttribute('aria-hidden', !current);
      tracks[i].setAttribute('aria-pressed', current);
    });
    timer = tracks[index].firstElementChild.animate(
      [{transform:'scaleX(0)'}, {transform:'scaleX(1)'}],
      {duration:5000, fill:'forwards'}
    );
    timer.onfinish = e => { if (timer === e.target && !paused) show(index+1); };
    playback();
  }
  section.querySelector('.fp-prev').onclick = () => show(index-1, true);
  section.querySelector('.fp-next').onclick = () => show(index+1, true);
  function togglePlayback() {
    paused = !paused;
    playback();
  }
  tracks.forEach((button, i) => button.onclick = () => {
    if (i === index && !toggle) togglePlayback();
    else show(i, true);
  });
  if (toggle) toggle.onclick = togglePlayback;
  motion.addEventListener('change', () => { paused = motion.matches; playback(); });
  section.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1), true);
  });
  let origin;
  section.addEventListener('touchstart', e => {
    origin = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  section.addEventListener('touchend', e => {
    if (!origin) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1), true);
    origin = null;
  }, {passive:true});
  document.addEventListener('visibilitychange', playback);
  block.addEventListener('coverage:ready', playback);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .32;
    playback();
  }, {threshold:[.32]}).observe(section);
  show(0);
})();
