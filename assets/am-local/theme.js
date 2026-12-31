// Read the preference before first paint. No chat or form data is stored.
(() => {
  const key = 'autominds-local-theme';
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');
  let button;
  function apply(value) {
    const light = value === 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    if (color) color.content = light ? '#ffffff' : '#050505';
    if (button) {
      button.title = light ? 'Switch to dark mode' : 'Switch to light mode';
      button.setAttribute('aria-label', button.title);
    }
  }
  function restore() {
    try { apply(localStorage.getItem(key)); }
    catch { apply(root.dataset.theme); }
  }
  restore();
  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('[data-theme-toggle]');
    if (!button) return;
    apply(root.dataset.theme);
    button.hidden = false;
    button.addEventListener('click', () => {
      apply(root.dataset.theme === 'light' ? 'dark' : 'light');
      try { localStorage.setItem(key, root.dataset.theme); }
      catch { /* The control still works for this visit if storage is blocked. */ }
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
})();
