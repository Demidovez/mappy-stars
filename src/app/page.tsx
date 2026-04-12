"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LocaleSwitcher,
  ThemeToggle,
} from "@/shared/ui";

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
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4 lg:mb-14">
          <h1 className="text-2xl font-bold tracking-tight">{t("appTitle")}</h1>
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
            {isAuthenticated ? (
              <>
                <Button onClick={() => router.push("/projects")}>
                  {t("openProjects")}
                </Button>
                <Button variant="outline" onClick={logout}>
                  {t("signOut")}
                </Button>
              </>
            ) : (
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
            )}
          </div>
        </header>

        <main className="flex flex-col gap-12 lg:gap-20">
          <section className="flex flex-col items-stretch gap-8 xl:flex-row xl:gap-10">
            <div className="flex flex-1 flex-col justify-center gap-6">
              <Badge
                className="w-fit rounded-full px-3 py-1"
                variant="secondary"
              >
                {t("landingHeroEyebrow")}
              </Badge>

              <div className="flex flex-col gap-4">
                <h2 className="max-w-4xl text-4xl font-extrabold leading-tight tracking-tighter md:text-5xl xl:text-6xl">
                  {t("heroTitle")}
                </h2>
                <p className="max-w-3xl text-lg text-muted-foreground md:text-xl">
                  {t("heroSubtitle")}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  size="lg"
                  className="px-8"
                  onClick={handlePrimaryAction}
                >
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="px-8"
                  onClick={handleSecondaryAction}
                >
                  {t("landingSecondaryCta")}
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

            <Card className="flex flex-1 flex-col rounded-2xl shadow-lg transition-shadow dark:shadow-none">
              <CardHeader className="pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge className="rounded-full px-3 py-1" variant="outline">
                    {t("landingHeroCardBadge")}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {session
                      ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                      : t("landingHeroEyebrow")}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-5 pt-0">
                <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-xl border bg-muted/40 p-5 dark:bg-muted/20 md:p-8">
                  <div className="relative h-56 w-56 overflow-hidden rounded-full border bg-muted md:h-72 md:w-72">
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
                    <div className="absolute inset-[12%] rounded-full border border-neutral-300 dark:border-white/10" />
                  </div>

                  <p className="text-xl font-bold tracking-tight md:text-2xl">
                    {t("landingHeroCardDate")}
                  </p>

                  <div className="h-px w-44 bg-border" />

                  <p className="max-w-sm text-center text-sm text-muted-foreground md:text-base">
                    {t("landingHeroCardText")}
                  </p>
                </div>

                <p className="text-sm font-medium text-muted-foreground">
                  {t("landingHeroCardTitle")}
                </p>
              </CardContent>
            </Card>
          </section>

          <section id="landing-features" className="flex flex-col gap-6">
            <div className="flex max-w-3xl flex-col gap-3">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingFeaturesTitle")}
              </h2>
              <p className="text-lg text-muted-foreground">
                {t("landingFeaturesSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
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
            <div className="flex max-w-3xl flex-col gap-3">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingStepsTitle")}
              </h2>
              <p className="text-lg text-muted-foreground">
                {t("landingStepsSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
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
            <div className="flex max-w-3xl flex-col gap-3">
              <h2 className="text-3xl font-bold tracking-tight">
                {t("landingArchitectureTitle")}
              </h2>
              <p className="text-lg text-muted-foreground">
                {t("landingArchitectureSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {architecture.map((item) => (
                <LandingInfoCard
                  key={item.title}
                  title={item.title}
                  description={item.description}
                />
              ))}
            </div>
          </section>

          <Card className="rounded-2xl shadow-lg transition-shadow dark:shadow-none">
            <CardHeader className="max-w-3xl space-y-2">
              <CardTitle className="text-3xl font-extrabold tracking-tight md:text-4xl">
                {t("landingFooterTitle")}
              </CardTitle>
              <CardDescription className="text-lg">
                {t("landingFooterSubtitle")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex max-w-3xl flex-col gap-6">
              <div className="flex flex-wrap gap-3">
                <Button
                  size="lg"
                  className="px-8"
                  onClick={handlePrimaryAction}
                >
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                {!isAuthenticated && (
                  <Button
                    size="lg"
                    variant="outline"
                    className="px-8"
                    onClick={() => router.push("/auth")}
                  >
                    {t("auth")}
                  </Button>
                )}
              </div>

              <Card className="w-fit border-dashed bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">
                    {session
                      ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                      : t("authHint")}
                  </p>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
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
    <Card className="h-full transition-colors hover:bg-accent/5">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
