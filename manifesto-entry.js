// The former scroll-only treatment is available with ?motion=classic.
(() => {
  const section = document.querySelector('#manifesto');
  const stage = section?.querySelector('#manifestoStage');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!stage || new URLSearchParams(location.search).get('motion') === 'classic' ||
      !motion.matches || document.documentElement.classList.contains('role-return')) return;

  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = x => x * x * (3 - 2 * x);
  const vars = section.style;
  let frame, lastTime, lastY, elapsed, speed, state;
  function paint(progress, sweep) {
    // The leading ends of the words start just beyond the viewport.
    const arrival = t => Math.pow(1 - clamp(t), 2.46);
    const top = arrival(progress / .655);
    const bottom = arrival((progress - .05) / .655);
    const ink = ease(clamp((progress - .26) / .39));
    const accent = ease(sweep);
    vars.setProperty('--first',top.toFixed(5));
    vars.setProperty('--second',bottom.toFixed(5));
    vars.setProperty('--ink-in',ink.toFixed(4));
    vars.setProperty('--notes',ease(clamp((progress - .4) / .28)).toFixed(4));
    vars.setProperty('--sweep',(90 - accent * 80).toFixed(2) + '%');
  }
  function finish() {
    cancelAnimationFrame(frame);
    paint(1, 1);
    state = 'done';
  }
  function step(now) {
    const dt = Math.min(65, Math.max(0, now - lastTime));
    lastTime = now;
    const dy = Math.max(0, scrollY - lastY);
    lastY = scrollY;
    speed = Math.min(3.2, speed * Math.exp(-dt / 245) + dy / innerHeight * 4.5);
    const desktop = innerWidth > 900;
    const duration = desktop ? 3400 : 2400;
    const settledAt = duration * (.05 + .655);
    // Scroll accelerates the titles only. Give the highlight its own reading time.
    if (elapsed < settledAt) elapsed = Math.min(settledAt, elapsed + dt * (1 + speed));
    else elapsed += dt;
    const pauseMs = 350;
    const sweepMs = desktop ? 1800 : 1400;
    const sweep = Math.max(0, elapsed - settledAt - pauseMs) / sweepMs;
    if (sweep >= 1) return finish();
    paint(elapsed / duration, sweep);
    frame = requestAnimationFrame(step);
  }
  function check() {
    const r = section.getBoundingClientRect();
    if (r.top >= innerHeight * .95) {
      if (state !== 'ready') {
        cancelAnimationFrame(frame);
        state = 'ready';
        paint(0, 0);
      }
    } else if (r.bottom < 0) {
      if (state !== 'done') finish();
    } else if (r.top <= innerHeight * .42 && state === 'ready') {
      state = 'playing';
      lastTime = performance.now();
      lastY = scrollY;
      elapsed = speed = 0;
      frame = requestAnimationFrame(step);
    }
  }
  section.classList.add('wide-entry');
  state = 'ready';
  paint(0, 0);
  section.addEventListener('focusin',finish);
  window.addEventListener('scroll',check,{passive:true});
  window.addEventListener('resize',check);
  motion.addEventListener('change',finish);
  check();
})();