"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { useAuth } from "@/entities/user";
import { cn, EMAIL_PATTERN } from "@/shared/lib";
import { useLocale } from "@/shared/lib/i18n";
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  LocaleSwitcher,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ThemeToggle,
} from "@/shared/ui";

function isSafeInternalRedirect(path: string): boolean {
  return (
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("://") &&
    !path.includes("\n") &&
    !path.includes("\r")
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, login, isAuthenticated } = useAuth();
  const { t, locale, setLocale } = useLocale();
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

      const rawRedirect = searchParams.get("redirect");
      const nextPath =
        rawRedirect && isSafeInternalRedirect(rawRedirect)
          ? rawRedirect
          : "/projects";
      router.push(nextPath);
    } catch (authError) {
      setError(
        authError instanceof Error ? authError.message : t("authFailed"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "min-h-screen bg-background text-foreground transition-colors duration-200",
      )}
    >
      <div className="mx-auto max-w-lg px-4 py-10">
        <div className="flex flex-col gap-6">
          <header className="flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight">{t("auth")}</h1>
            <div className="flex items-center gap-2">
              <ThemeToggle
                switchToLightThemeLabel={t("switchToLightTheme")}
                switchToDarkThemeLabel={t("switchToDarkTheme")}
              />
              <LocaleSwitcher
                currentLocale={locale}
                onLocaleChange={setLocale}
                triggerAriaLabel={t("localeSwitcherAriaLabel")}
              />
            </div>
          </header>

          <Card>
            <CardHeader>
              <CardTitle>{t("auth")}</CardTitle>
              <CardDescription>
                {isAuthenticated ? t("openProjects") : t("authHint")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs
                value={mode}
                onValueChange={(value) => {
                  setMode(value as "login" | "register");
                  setError(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">{t("login")}</TabsTrigger>
                  <TabsTrigger value="register">{t("register")}</TabsTrigger>
                </TabsList>
                <TabsContent value="login" className="mt-0 outline-none" />
                <TabsContent value="register" className="mt-0 outline-none" />
              </Tabs>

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

              {error ? (
                <Alert variant="destructive">
                  <AlertDescription className="whitespace-pre-wrap">
                    {error}
                  </AlertDescription>
                </Alert>
              ) : null}

              <Button className="w-full" onClick={submit} disabled={isLoading}>
                {isLoading
                  ? "..."
                  : mode === "login"
                    ? t("login")
                    : t("register")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background px-4 py-10 text-foreground">
          <div className="mx-auto max-w-lg space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
