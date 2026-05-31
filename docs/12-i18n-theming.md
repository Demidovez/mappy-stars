# Internationalization & theming

The UI ships in **English and Russian** and supports **light/dark** (plus system) themes.

Key files:
- i18n: `src/shared/lib/i18n/{locale-context,dictionaries}.ts` (+ `wellness-landing`,
  `terms-legal`, `privacy-legal` dictionaries)
- Theming: `next-themes`, `src/shared/ui/theme-toggle.tsx`, `src/shared/ui/locale-switcher.tsx`

## i18n

- **Locales**: `"en" | "ru"` (`SUPPORTED_LOCALES`). Server default falls back to `"ru"`.
- **Persistence**: a cookie `mappy-stars-locale` (1-year, SameSite=Lax) plus `localStorage`
  as a mirror. The root layout reads the cookie server-side and passes `initialLocale` into
  the providers; the `LocaleProvider` reconciles cookie/localStorage on first paint and sets
  `document.documentElement.lang`.
- **API**: `useLocale()` returns `{ locale, setLocale, t }`. `t(key)` looks the key up across
  the dictionaries (`dictionaries` → `wellnessLanding` → `termsLegal` → `privacyLegal`) and
  returns the key itself if not found (safe fallback).
- **Dictionaries**: flat key→string maps per locale, grouped by prefix (`app*`, `landing*`,
  `inspector*`, `editor*`, `auth*`, `image*`, `project*`, `changelog*`, `workspace*`,
  `poster*`), ~300+ entries each.
- **Switching**: `<LocaleSwitcher>` is a dropdown that calls `setLocale`, re-rendering all
  `useLocale()` consumers and rewriting the cookie.

## Theming

- Managed by **`next-themes`** (`defaultTheme="system"`, `enableSystem`,
  `disableTransitionOnChange`). The injected inline script prevents a flash of unstyled
  content.
- Tailwind dark variants (`dark:`) provide the styling. `useTheme().resolvedTheme` reflects
  the system preference when in "system" mode.
- `ThemeToggle` flips light/dark with a Sun/Moon button and is disabled until mounted
  (`useSyncExternalStore` mount guard) to avoid hydration mismatches.
- The logo swaps between `/logo.svg` and `/logo-light.svg` based on `resolvedTheme`.
