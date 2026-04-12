/**
 * Inline script for <head> to reduce flash before next-themes hydrates.
 * Storage key and values match next-themes defaults (see dark mode docs).
 */
export const themeInitScript = `
  (function() {
    try {
      var d = document.documentElement;
      var stored = localStorage.getItem('theme');
      var dark = false;
      if (stored === 'dark') dark = true;
      else if (stored === 'light') dark = false;
      else {
        dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      d.classList.toggle('dark', dark);
    } catch (e) {}
  })();
`;
