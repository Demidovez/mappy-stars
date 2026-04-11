import { useState, useEffect } from "react";

export function useToggleTheme() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("mappy-stars-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);

    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("mappy-stars-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("mappy-stars-theme", "light");
    }
  };

  return { isDark, toggleTheme };
}
