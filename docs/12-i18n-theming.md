# Theming

The UI supports **light/dark** themes (plus system). **Localization is not implemented** — copy is English-only (`lang="en"` on `<html>`, static strings in components, legal text in `widgets/legal/legal-content.ts`).

Key files:

- Theming: `next-themes`, `src/shared/ui/ThemeProvider.tsx`, `src/shared/ui/ThemeToggle.tsx`
- Global styles: `src/app/globals.css`
- Provider stack: `src/shared/ui/Providers.tsx` (wired in `src/app/layout.tsx`)

## Theming

- Managed by **`next-themes`** via `ThemeProvider` (`attribute="class"`, `defaultTheme="light"`, `enableSystem`,
  `disableTransitionOnChange`). The injected inline script prevents a flash of unstyled content.
- Tailwind dark variants (`dark:`) provide the styling. `useTheme().resolvedTheme` reflects
  the system preference when in "system" mode.
- `ThemeToggle` flips light/dark with a Sun/Moon button and is disabled until mounted
  (`useSyncExternalStore` mount guard) to avoid hydration mismatches. Used in `AppSideRail` and the account menu.
- The logo swaps between `/logo.svg` and `/logo-light.svg` based on `resolvedTheme`.
- Freemius checkout iframe uses a separate light palette (`shared/styles/hide-freemius-loader.css`) decoupled from site theme.

## Future i18n (not implemented)

If localization is added later, a typical approach would be:

- Locales: `"en" | "ru"` with a cookie + `LocaleProvider`
- Flat key→string dictionaries grouped by prefix (`app*`, `editor*`, `landing*`, …)
- `useLocale()` hook and a `<LocaleSwitcher>` in the workspace rail

No `src/shared/lib/i18n/` module exists in the current codebase.
