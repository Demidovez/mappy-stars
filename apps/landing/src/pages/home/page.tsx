"use client";

import { LocaleSwitcher, ThemeToggle, Badge, Button } from "@mappy-stars/ui";
import { useRouter } from "next/navigation";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, logout, session } = useAuth();
  const { t, locale, setLocale } = useLocale();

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
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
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
                />
              </div>
            </div>

            <div className="flex-1 rounded-[2.5rem] border border-border bg-card p-5 shadow-xl transition-all dark:shadow-none md:p-6">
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

                <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl border border-slate-200 bg-linear-to-br from-blue-50 to-purple-100 p-5 dark:border-slate-800 dark:from-blue-900/20 dark:to-purple-900/20 md:p-8">
                  <div className="relative h-56 w-56 overflow-hidden rounded-full border border-slate-200 bg-slate-100 transition-colors dark:border-slate-800 dark:bg-slate-950 md:h-72 md:w-72">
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
                    <div className="absolute inset-[12%] rounded-full border border-slate-300 dark:border-white/10" />
                  </div>

                  <p className="text-xl md:text-2xl font-bold tracking-tight">
                    {t("landingHeroCardDate")}
                  </p>

                  <div className="h-px w-44 bg-slate-300 dark:bg-white/10" />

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
                />
              ))}
            </div>
          </section>

          <section className="rounded-[2.5rem] border border-border bg-card p-6 shadow-xl transition-all dark:shadow-none lg:p-10">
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

              <div className="w-fit rounded-2xl border border-border bg-muted p-4 transition-colors">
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
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="h-full rounded-2xl border border-border bg-card p-6 transition-colors">
      <div className="flex flex-col gap-3">
        <h3 className="font-bold text-lg tracking-tight">{title}</h3>
        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
