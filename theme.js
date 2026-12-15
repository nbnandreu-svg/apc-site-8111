// Set the page palette before first paint. Section data-theme controls the
// header on mixed light/dark pages and is independent of the visitor's choice.
(() => {
  const key = 'apc-theme';
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const originalColor = meta?.content;
  let toggle;

  function readTheme() {
    try { return localStorage.getItem(key); }
    catch { return root.dataset.appearance; }
  }

  function apply(value) {
    const light = value === 'light';
    root.dataset.appearance = light ? 'light' : 'dark';
    if (meta) meta.content = light ? '#f8fbfa' : originalColor;
    if (!toggle) return;
    toggle.setAttribute('aria-checked', String(light));
    toggle.title = light ? 'Включить темную тему' : 'Включить светлую тему';
  }

  apply(readTheme() || 'light');
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-toggle');
    if (!toggle) return;
    toggle.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g class="sun"><circle cx="12" cy="12" r="4.25"/>
        <path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8m0-14.8-1.8 1.8M6.4 17.6l-1.8 1.8"/>
      </g>
      <path class="moon" d="M20.9 14.1A9.25 9.25 0 0 1 9.9 3.1a9.1 9.1 0 1 0 11 11Z"/>
    </svg>`;
    apply(root.dataset.appearance);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      apply(root.dataset.appearance === 'light' ? 'dark' : 'light');
      try { localStorage.setItem(key, root.dataset.appearance); }
      catch { /* Storage can be disabled. Keep the current page usable. */ }
    });
  });
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) apply(readTheme() || 'light'); });
})();
