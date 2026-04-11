"use client";

import {
  useTheme,
  LocaleSwitcher,
  ThemeToggle,
  Button,
  Input,
} from "@mappy-stars/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/entities/user";
import { cn, EMAIL_PATTERN } from "@/shared/lib";
import { useLocale } from "@/shared/lib/i18n";

export default function AuthPage() {
  const router = useRouter();
  const { register, login, isAuthenticated } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { isDark } = useTheme();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    setError(null);
    const normalizedEmail = email.trim();
    const normalizedDisplayName = displayName.trim();

    if (!normalizedEmail) {
      setError(t("authEmailRequired"));
      return;
    }

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError(t("authEmailInvalid"));
      return;
    }

    if (!password) {
      setError(t("authPasswordRequired"));
      return;
    }

    if (password.length < 8) {
      setError(t("authPasswordTooShort"));
      return;
    }

    setIsLoading(true);

    try {
      if (mode === "login") {
        await login({ email: normalizedEmail, password });
      } else {
        await register({
          email: normalizedEmail,
          password,
          displayName: normalizedDisplayName || undefined,
        });
      }

      router.push("/projects");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Auth failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "min-h-screen transition-colors duration-200",
        isDark ? "bg-slate-950 text-slate-50" : "bg-slate-50 text-slate-950",
      )}
    >
      <div className="max-w-lg mx-auto px-4 py-10">
        <div className="flex flex-col gap-6">
          <header className="flex justify-between items-center">
            <h1 className="text-3xl font-bold tracking-tight">{t("auth")}</h1>
            <div className="flex items-center gap-2">
              <LocaleSwitcher
                currentLocale={locale}
                onLocaleChange={setLocale}
              />
              <ThemeToggle
                switchToLightThemeLabel={t("switchToLightTheme")}
                switchToDarkThemeLabel={t("switchToDarkTheme")}
              />
            </div>
          </header>

          <div
            className={cn(
              "border rounded-2xl p-6 transition-colors",
              isDark
                ? "bg-slate-900 border-slate-800"
                : "bg-white border-slate-200 shadow-sm",
            )}
          >
            <div className="flex flex-col gap-4">
              {isAuthenticated && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t("openProjects")}
                </p>
              )}

              <div className="flex gap-3">
                <Button
                  className="flex-1"
                  variant={mode === "login" ? "default" : "outline"}
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                >
                  {t("login")}
                </Button>
                <Button
                  className="flex-1"
                  variant={mode === "register" ? "default" : "outline"}
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                >
                  {t("register")}
                </Button>
              </div>

              {mode === "register" && (
                <Input
                  autoComplete="name"
                  placeholder={t("displayName")}
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    setError(null);
                  }}
                />
              )}

              <Input
                type="email"
                autoComplete="email"
                placeholder={t("email")}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
              />
              <Input
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={8}
                placeholder={t("password")}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
              />

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400 font-medium whitespace-pre-wrap">
                  {error}
                </p>
              )}

              <Button
                className="w-full mt-2"
                onClick={submit}
                disabled={isLoading}
              >
                {isLoading
                  ? "..."
                  : mode === "login"
                    ? t("login")
                    : t("register")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
