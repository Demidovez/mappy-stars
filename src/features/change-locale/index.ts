import { useTheme } from "next-themes";
import { useLocale } from "@/shared/lib/i18n";

export function useToggleTheme() {
  const { setTheme, resolvedTheme } = useTheme();
  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  return { toggleTheme, isDark: resolvedTheme === "dark" };
}

export function useChangeLocale() {
  const { locale, setLocale } = useLocale();
  const toggleLocale = () => setLocale(locale === "en" ? "ru" : "en");
  return { locale, toggleLocale };
}
