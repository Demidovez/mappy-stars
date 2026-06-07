"use client";

import { ArrowLeft } from "lucide-react";
import { Golos_Text } from "next/font/google";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";

import { useAuth } from "@/entities/user";
import { cn, EMAIL_PATTERN } from "@/shared/lib";
import { useLocale } from "@/shared/lib/i18n";
import { Input, Skeleton } from "@/shared/ui";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const CREAM = "#f7f6f4";

const mobileBackClass =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/25";

const primarySubmitClass =
  "relative inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60";

const inputLandingClass =
  "h-[52px] rounded-[20px] border-[#00373e]/18 bg-white/90 px-4 text-[17px] font-normal tracking-[0.3px] text-[#00373e] shadow-none placeholder:text-[#00373e]/45 focus-visible:border-[#00373e] focus-visible:ring-2 focus-visible:ring-[#00373e]/20 md:text-[17px]";

function isSafeInternalRedirect(path: string): boolean {
  const isRootRelative = path.startsWith("/");
  const isProtocolRelative = path.startsWith("//");
  const hasProtocol = path.includes("://");
  const hasNewlines = path.includes("\n") || path.includes("\r");

  return isRootRelative && !isProtocolRelative && !hasProtocol && !hasNewlines;
}

/** Returns the translation key for the first validation failure, or null when valid. */
function validateAuthInput(
  mode: "login" | "register",
  email: string,
  password: string,
  passwordConfirm: string,
): null | string {
  if (!email) return "authEmailRequired";
  if (!EMAIL_PATTERN.test(email)) return "authEmailInvalid";
  if (!password) return "authPasswordRequired";
  if (password.length < 8) return "authPasswordTooShort";

  if (mode === "register") {
    if (!passwordConfirm) return "authPasswordConfirmRequired";
    if (password !== passwordConfirm) return "authPasswordMismatch";
  }

  return null;
}

const AuthBrandHeader = ({
  authLoading,
  isAuthenticated,
  t,
}: {
  authLoading: boolean;
  isAuthenticated: boolean;
  t: (key: string) => string;
}) => (
  <header className="relative z-50 mx-auto max-w-[1240px] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
    <div className="relative flex h-[91px] items-center justify-between gap-4">
      <div className="hidden flex-1 items-center lg:flex">
        <Link aria-label={t("workspaceRailHomeAriaLabel")} className={mobileBackClass} href="/">
          <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
        </Link>
      </div>

      <div className="hidden w-full min-w-0 items-center justify-between max-lg:flex">
        <Link aria-label={t("workspaceRailHomeAriaLabel")} className={mobileBackClass} href="/">
          <ArrowLeft className="size-5 shrink-0" strokeWidth={1.75} />
        </Link>
        <p className="pointer-events-none absolute left-1/2 top-1/2 max-w-[calc(100%-5rem)] -translate-x-1/2 -translate-y-1/2 truncate text-center text-[28px] font-bold tracking-[0.5px] text-[#00373e]">
          Mappy Stars
        </p>
        {!authLoading ? (
          <div className="flex shrink-0 items-center gap-1">
            <HeaderLocaleMenu variant="icon" />
            {isAuthenticated ? <HeaderAuthControl variant="icon" /> : null}
          </div>
        ) : null}
      </div>

      <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
        <p className="text-center text-[40px] font-bold capitalize leading-[91px] tracking-[0.5px] text-[#00373e] lg:text-[50px]">
          Mappy Stars
        </p>
      </div>

      <div className="hidden flex-1 items-center justify-end lg:flex">
        {!authLoading ? (
          <div className="flex items-center gap-3">
            <HeaderLocaleMenu />
            {isAuthenticated ? <HeaderAuthControl /> : null}
          </div>
        ) : null}
      </div>
    </div>
  </header>
);

const AuthPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, login, isAuthenticated, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<null | string>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = useCallback(async () => {
    setError(null);

    const normalizedEmail = email.trim();
    const normalizedDisplayName = displayName.trim();
    const validationKey = validateAuthInput(mode, normalizedEmail, password, passwordConfirm);

    if (validationKey) {
      setError(t(validationKey));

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
      const nextPath = rawRedirect && isSafeInternalRedirect(rawRedirect) ? rawRedirect : "/projects";

      router.push(nextPath);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : t("authFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [email, displayName, password, passwordConfirm, mode, t, login, register, searchParams, router]);

  const handleSelectLogin = useCallback(() => {
    setMode("login");
    setPasswordConfirm("");
    setError(null);
  }, []);

  const handleSelectRegister = useCallback(() => {
    setMode("register");
    setPasswordConfirm("");
    setError(null);
  }, []);

  const handleFormSubmit = useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submit();
    },
    [submit],
  );

  const handleDisplayNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayName(event.target.value);
    setError(null);
  }, []);

  const handleEmailChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setError(null);
  }, []);

  const handlePasswordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
    setError(null);
  }, []);

  const handlePasswordConfirmChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordConfirm(event.target.value);
    setError(null);
  }, []);

  return (
    <div
      className={`${golosText.className} min-h-screen overflow-x-clip text-[#00373e] antialiased`}
      style={{ backgroundColor: CREAM }}
    >
      <AuthBrandHeader authLoading={authLoading} isAuthenticated={isAuthenticated} t={t} />

      <main className="mx-auto max-w-[1240px] px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[30px] sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[480px]">
          <section
            aria-labelledby="auth-form-title"
            className="overflow-hidden rounded-[36px] bg-white px-5 py-10 shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] ring-1 ring-[#00373e]/10 sm:rounded-[50px] sm:px-8 sm:py-12"
          >
            <div className="flex flex-col gap-2 text-center sm:text-left">
              <h1
                className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl"
                id="auth-form-title"
              >
                {mode === "login" ? t("login") : t("register")}
              </h1>
              <p className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
                {isAuthenticated ? (
                  t("openProjects")
                ) : mode === "login" ? (
                  <>
                    <span className="block">{t("authLoginHintLine1")}</span>
                    <span className="block">{t("authLoginHintLine2")}</span>
                  </>
                ) : (
                  <>
                    <span className="block">{t("authRegisterHintLine1")}</span>
                    <span className="block">{t("authRegisterHintLine2")}</span>
                  </>
                )}
              </p>
            </div>

            <div
              aria-label={`${t("login")} / ${t("register")}`}
              className="mt-8 flex rounded-full bg-[#f4f4f2] p-1.5 ring-1 ring-[#00373e]/10"
              role="tablist"
            >
              <button
                aria-selected={mode === "login"}
                className={cn(
                  "relative flex-1 rounded-full py-3 text-center text-[17px] font-semibold tracking-[0.4px] transition-colors duration-200 ease-out",
                  mode === "login" ? "bg-[#00373e] text-white shadow-sm" : "text-[#00373e]/75 hover:text-[#00373e]",
                )}
                onClick={handleSelectLogin}
                role="tab"
                type="button"
              >
                {t("login")}
              </button>
              <button
                aria-selected={mode === "register"}
                className={cn(
                  "relative flex-1 rounded-full py-3 text-center text-[17px] font-semibold tracking-[0.4px] transition-colors duration-200 ease-out",
                  mode === "register" ? "bg-[#00373e] text-white shadow-sm" : "text-[#00373e]/75 hover:text-[#00373e]",
                )}
                onClick={handleSelectRegister}
                role="tab"
                type="button"
              >
                {t("register")}
              </button>
            </div>

            <form className="mt-8 flex flex-col gap-4" onSubmit={handleFormSubmit}>
              {mode === "register" ? (
                <Input
                  autoComplete="name"
                  className={inputLandingClass}
                  onChange={handleDisplayNameChange}
                  placeholder={t("displayName")}
                  value={displayName}
                />
              ) : null}

              <Input
                autoComplete="email"
                className={inputLandingClass}
                onChange={handleEmailChange}
                placeholder={t("email")}
                type="email"
                value={email}
              />

              <Input
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className={inputLandingClass}
                minLength={8}
                name="password"
                onChange={handlePasswordChange}
                placeholder={t("password")}
                type="password"
                value={password}
              />

              {mode === "register" ? (
                <Input
                  autoComplete="new-password"
                  className={inputLandingClass}
                  minLength={8}
                  name="passwordConfirm"
                  onChange={handlePasswordConfirmChange}
                  placeholder={t("authPasswordConfirm")}
                  type="password"
                  value={passwordConfirm}
                />
              ) : null}

              {error ? (
                <div
                  className="rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-[15px] leading-snug tracking-[0.2px] text-red-950/90"
                  role="alert"
                >
                  <span className="whitespace-pre-wrap">{error}</span>
                </div>
              ) : null}

              <button className={primarySubmitClass} disabled={isLoading} type="submit">
                <span className="inline-flex items-center justify-center gap-2 -translate-y-px">
                  {isLoading ? "…" : mode === "login" ? t("login") : t("register")}
                </span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div
          className={`${golosText.className} min-h-screen overflow-x-clip px-4 py-10 text-[#00373e] antialiased sm:px-6`}
          style={{ backgroundColor: CREAM }}
        >
          <div className="mx-auto max-w-[480px] space-y-6">
            <Skeleton className="mx-auto h-[91px] w-full max-w-[1240px] rounded-3xl bg-[#00373e]/8" />
            <Skeleton className="h-[420px] w-full rounded-[50px] bg-white ring-1 ring-[#00373e]/10" />
          </div>
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
