"use client";

import {
  useTheme,
  LocaleSwitcher,
  ThemeToggle,
  Badge,
  Button,
} from "@mappy-stars/ui";
import { useRouter } from "next/navigation";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, logout, session } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { isDark } = useTheme();

  const previewStars = [
    { top: "14%", left: "24%", size: "8px", opacity: 0.85 },
    { top: "24%", left: "68%", size: "10px", opacity: 0.95 },
    { top: "35%", left: "42%", size: "6px", opacity: 0.8 },
    { top: "48%", left: "77%", size: "7px", opacity: 0.7 },
    { top: "63%", left: "28%", size: "9px", opacity: 0.9 },
    { top: "74%", left: "59%", size: "6px", opacity: 0.8 },
    { top: "58%", left: "50%", size: "11px", opacity: 1 },
  ];

  const features = [
    {
      title: t("landingFeatureEditorTitle"),
      description: t("landingFeatureEditorDesc"),
    },
    {
      title: t("landingFeatureStarMapTitle"),
      description: t("landingFeatureStarMapDesc"),
    },
    {
      title: t("landingFeatureExportTitle"),
      description: t("landingFeatureExportDesc"),
    },
    {
      title: t("landingFeatureExperienceTitle"),
      description: t("landingFeatureExperienceDesc"),
    },
  ];

  const steps = [
    {
      title: t("landingStep1Title"),
      description: t("landingStep1Desc"),
    },
    {
      title: t("landingStep2Title"),
      description: t("landingStep2Desc"),
    },
    {
      title: t("landingStep3Title"),
      description: t("landingStep3Desc"),
    },
  ];

  const architecture = [
    {
      title: t("landingArchitectureFrontendTitle"),
      description: t("landingArchitectureFrontendDesc"),
    },
    {
      title: t("landingArchitectureBackendTitle"),
      description: t("landingArchitectureBackendDesc"),
    },
    {
      title: t("landingArchitectureStarMapTitle"),
      description: t("landingArchitectureStarMapDesc"),
    },
    {
      title: t("landingArchitectureConfigTitle"),
      description: t("landingArchitectureConfigDesc"),
    },
  ];

  const handlePrimaryAction = () => {
    router.push(isAuthenticated ? "/projects" : "/auth");
  };

  const handleSecondaryAction = () => {
    document.getElementById("landing-features")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div
      className={cn(
        "min-h-screen transition-colors duration-200",
        isDark ? "bg-slate-950 text-slate-50" : "bg-slate-50 text-slate-950",
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <header className="flex justify-between items-center mb-10 lg:mb-14 flex-wrap gap-4">
          <h1 className="text-2xl font-bold tracking-tight">{t("appTitle")}</h1>
          <div className="flex items-center gap-2">
            <LocaleSwitcher currentLocale={locale} onLocaleChange={setLocale} />
            <ThemeToggle
              switchToLightThemeLabel={t("switchToLightTheme")}
              switchToDarkThemeLabel={t("switchToDarkTheme")}
            />
            {isAuthenticated ? (
              <>
                <Button onClick={() => router.push("/projects")}>
                  {t("openProjects")}
                </Button>
                <Button variant={"outline"} onClick={logout}>
                  {t("signOut")}
                </Button>
              </>
            ) : (
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
            )}
          </div>
        </header>

        <main className="flex flex-col gap-12 lg:gap-20">
          <section className="flex flex-col xl:flex-row gap-8 xl:gap-10 items-stretch">
            <div className="flex-1 flex flex-col gap-6 justify-center">
              <Badge
                className="w-fit px-3 py-1 rounded-full"
                variant={"secondary"}
              >
                {t("landingHeroEyebrow")}
              </Badge>

              <div className="flex flex-col gap-4">
                <h2 className="text-4xl md:text-5xl xl:text-6xl font-extrabold leading-tight tracking-tighter max-w-4xl">
                  {t("heroTitle")}
                </h2>
                <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-3xl">
                  {t("heroSubtitle")}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  size={"lg"}
                  className="px-8"
                  onClick={handlePrimaryAction}
                >
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                <Button
                  size={"lg"}
                  variant={"outline"}
                  className="px-8"
                  onClick={handleSecondaryAction}
                >
                  {t("landingSecondaryCta")}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LandingInfoCard
                  title={t("landingFeatureEditorTitle")}
                  description={t("landingFeatureEditorDesc")}
                  isDark={isDark}
                />
                <LandingInfoCard
                  title={
                    session
                      ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                      : t("landingFeatureExportTitle")
                  }
                  description={
                    session ? t("landingFeatureExperienceDesc") : t("authHint")
                  }
                  isDark={isDark}
                />
              </div>
            </div>

            <div
              className={cn(
                "flex-1 border rounded-[2.5rem] p-5 md:p-6 transition-all",
                isDark
                  ? "bg-slate-900 border-slate-800 shadow-none"
                  : "bg-white border-slate-200 shadow-xl",
              )}
            >
              <div className="flex flex-col gap-5 h-full">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <Badge className="px-3 py-1 rounded-full" variant={"outline"}>
                    {t("landingHeroCardBadge")}
                  </Badge>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {session
                      ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                      : t("landingHeroEyebrow")}
                  </span>
                </div>

                <div
                  className={cn(
                    "flex-1 rounded-3xl border p-5 md:p-8 flex flex-col items-center justify-center gap-5",
                    isDark
                      ? "bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-slate-800"
                      : "bg-gradient-to-br from-blue-50 to-purple-100 border-slate-200",
                  )}
                >
                  <div
                    className={cn(
                      "relative w-56 h-56 md:w-72 md:h-72 rounded-full border overflow-hidden transition-colors",
                      isDark
                        ? "bg-slate-950 border-slate-800"
                        : "bg-slate-100 border-slate-200",
                    )}
                  >
                    {previewStars.map((star, i) => (
                      <div
                        key={i}
                        className="absolute rounded-full bg-white"
                        style={{
                          top: star.top,
                          left: star.left,
                          width: star.size,
                          height: star.size,
                          opacity: star.opacity,
                        }}
                      />
                    ))}
                    <div
                      className={cn(
                        "absolute inset-[12%] border rounded-full",
                        isDark ? "border-white/10" : "border-slate-300",
                      )}
                    />
                  </div>

                  <p className="text-xl md:text-2xl font-bold tracking-tight">
                    {t("landingHeroCardDate")}
                  </p>

                  <div
                    className={cn(
                      "w-44 h-px",
                      isDark ? "bg-white/10" : "bg-slate-300",
                    )}
                  />

                  <p className="text-center text-slate-500 dark:text-slate-400 max-w-sm text-sm md:text-base">
                    {t("landingHeroCardText")}
                  </p>
                </div>

                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                  {t("landingHeroCardTitle")}
                </p>
              </div>
            </div>
          </section>

          <section id="landing-features" className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 max-w-3xl">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingFeaturesTitle")}
              </h2>
              <p className="text-lg text-slate-500 dark:text-slate-400">
                {t("landingFeaturesSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {features.map((feature) => (
                <LandingInfoCard
                  key={feature.title}
                  title={feature.title}
                  description={feature.description}
                  isDark={isDark}
                />
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 max-w-3xl">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingStepsTitle")}
              </h2>
              <p className="text-lg text-slate-500 dark:text-slate-400">
                {t("landingStepsSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {steps.map((step) => (
                <LandingInfoCard
                  key={step.title}
                  title={step.title}
                  description={step.description}
                  isDark={isDark}
                />
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 max-w-3xl">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingArchitectureTitle")}
              </h2>
              <p className="text-lg text-slate-500 dark:text-slate-400">
                {t("landingArchitectureSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {architecture.map((item) => (
                <LandingInfoCard
                  key={item.title}
                  title={item.title}
                  description={item.description}
                  isDark={isDark}
                />
              ))}
            </div>
          </section>

          <section
            className={cn(
              "border rounded-[2.5rem] p-6 lg:p-10 transition-all",
              isDark
                ? "bg-slate-900 border-slate-800 shadow-none"
                : "bg-white border-slate-200 shadow-xl",
            )}
          >
            <div className="flex flex-col gap-6 max-w-3xl">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                {t("landingFooterTitle")}
              </h2>
              <p className="text-lg text-slate-500 dark:text-slate-400">
                {t("landingFooterSubtitle")}
              </p>

              <div className="flex flex-wrap gap-3">
                <Button
                  size={"lg"}
                  className="px-8"
                  onClick={handlePrimaryAction}
                >
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                {!isAuthenticated && (
                  <Button
                    size={"lg"}
                    variant={"outline"}
                    className="px-8"
                    onClick={() => router.push("/auth")}
                  >
                    {t("auth")}
                  </Button>
                )}
              </div>

              <div
                className={cn(
                  "border rounded-2xl p-4 transition-colors w-fit",
                  isDark
                    ? "bg-slate-950 border-slate-800"
                    : "bg-slate-50 border-slate-200",
                )}
              >
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {session
                    ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                    : t("authHint")}
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

function LandingInfoCard({
  title,
  description,
  isDark,
}: {
  title: string;
  description: string;
  isDark: boolean;
}) {
  return (
    <div
      className={cn(
        "border rounded-2xl p-6 h-full transition-colors",
        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200",
      )}
    >
      <div className="flex flex-col gap-3">
        <h3 className="font-bold text-lg tracking-tight">{title}</h3>
        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
