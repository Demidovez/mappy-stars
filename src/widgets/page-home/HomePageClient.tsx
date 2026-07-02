"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { createGuestProject, createProject } from "@/shared/api";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { writeGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { useSyncProjectsBackToEditorNavigation } from "@/shared/lib/projects-back-to-editor.hooks";
import { isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { SectionViewTracker } from "@/shared/ui/SectionViewTracker";
import { useAuthModal } from "@/widgets/auth-modal";
import { BuyCreditsModal } from "@/widgets/editor/ui/BuyCreditsModal";
import { MARKETING_HEADER_SCROLL_PT } from "@/widgets/header/marketing-layout";
import { MARKETING_LIGHT_CLASS } from "@/widgets/header/marketing-light-class";
import { CREAM } from "@/widgets/page-home/constants";
import { AboutSection } from "@/widgets/page-home/sections/AboutSection";
import { CommunitySection } from "@/widgets/page-home/sections/CommunitySection";
import { ContactSection } from "@/widgets/page-home/sections/ContactSection";
import { DigitalNoticeSection } from "@/widgets/page-home/sections/DigitalNoticeSection";
import { FaqSection } from "@/widgets/page-home/sections/FaqSection";
import { HeroSection } from "@/widgets/page-home/sections/HeroSection";
import { ResourcesSection } from "@/widgets/page-home/sections/ResourcesSection";
import { ServicesSection } from "@/widgets/page-home/sections/ServicesSection";
import { SiteFooter } from "@/widgets/page-home/sections/SiteFooter";
import { SiteHeader } from "@/widgets/page-home/sections/SiteHeader";
import { TestimonialsSection } from "@/widgets/page-home/sections/TestimonialsSection";
import { PlusPlanAlreadyActiveDialog } from "@/widgets/page-home/ui/PlusPlanAlreadyActiveDialog";
import { ResourceExampleLightbox } from "@/widgets/page-home/ui/ResourceExampleLightbox";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

export const HomePageClient = () => {
  const { locale, t } = useLocale();
  const router = useRouter();

  useSyncProjectsBackToEditorNavigation();

  const { session, getSessionSync } = useAuth();
  const { openAuthModal } = useAuthModal();
  const [isHeroCreatePending, setIsHeroCreatePending] = useState(false);
  const [resourceLightboxSrc, setResourceLightboxSrc] = useState<null | string>(null);
  const [plusAlreadyActiveOpen, setPlusAlreadyActiveOpen] = useState(false);
  const [projectsPlusUpgradeOpen, setProjectsPlusUpgradeOpen] = useState(false);
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);

  const { proceedPlusPurchase, plusCheckoutInProgress } = usePlusCheckout({
    onAlreadyActive: () => setPlusAlreadyActiveOpen(true),
    registerPendingAction: true,
    source: "pricing",
  });

  const hasPlusPlan = userHasPlusPlan(session?.user.subscriptionTier);

  const closeResourceLightbox = useCallback(() => {
    setResourceLightboxSrc(null);
  }, []);

  const openResourceLightbox = useCallback((src: string) => {
    trackUmamiEvent("example_preview_open", { example: src });
    setResourceLightboxSrc(src);
  }, []);

  const handleHeroCreateProject = useCallback(async () => {
    const mode = session ? "auth" : "guest";

    setIsHeroCreatePending(true);

    try {
      if (session) {
        const project = await createProject();

        try {
          window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
        } catch {
          // ignore quota / private mode
        }

        trackUmamiEvent("project_created", { mode });
        router.push(`/projects/${project.id}`);

        return;
      }

      const created = await createGuestProject();

      writeGuestProjectToken(created.id, created.guestToken);

      try {
        window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, created.id);
      } catch {
        // ignore quota / private mode
      }

      trackUmamiEvent("project_created", { mode });
      router.push(`/projects/${created.id}`);
    } catch (err) {
      trackUmamiEvent("project_create_failed", { mode });

      if (session && !hasPlusPlan && isProjectQuotaExceededError(err)) {
        setProjectsPlusUpgradeOpen(true);

        return;
      }

      toast.error(resolveApiErrorMessage(err, { locale, t }, "createProjectFailed"), {
        description: resolveApiErrorDescription(err, { locale, t }, "createProjectFailed"),
      });
    } finally {
      setIsHeroCreatePending(false);
    }
  }, [hasPlusPlan, locale, router, session, t]);

  const handleCreateProjectClick = useCallback(
    (source: string) => {
      trackUmamiEvent("create_project_click", { source });
      void handleHeroCreateProject();
    },
    [handleHeroCreateProject],
  );

  const handleChoosePlus = useCallback(async () => {
    if (!getSessionSync()) {
      openAuthModal({
        pendingAction: "plus_checkout",
      });

      return;
    }

    await proceedPlusPurchase();
  }, [getSessionSync, openAuthModal, proceedPlusPurchase]);

  const handleOpenBuyCredits = useCallback(() => {
    if (!userHasPlusPlan(getSessionSync()?.user.subscriptionTier)) {
      return;
    }

    setBuyCreditsOpen(true);
  }, [getSessionSync]);

  const handleChoosePlusClick = useCallback(() => {
    trackUmamiEvent("pricing_plus_click");
    void handleChoosePlus();
  }, [handleChoosePlus]);

  const onCreateFromHero = useCallback(() => handleCreateProjectClick("hero"), [handleCreateProjectClick]);
  const onCreateFromAbout = useCallback(() => handleCreateProjectClick("about"), [handleCreateProjectClick]);

  const onCreateFromResources = useCallback(
    () => handleCreateProjectClick("resources_coaching"),
    [handleCreateProjectClick],
  );

  const onCreateFromPricingFree = useCallback(
    () => handleCreateProjectClick("pricing_free"),
    [handleCreateProjectClick],
  );

  const onCreateFromFooter = useCallback(() => handleCreateProjectClick("footer"), [handleCreateProjectClick]);
  const onCreateFromPrintReady = useCallback(() => handleCreateProjectClick("print_ready"), [handleCreateProjectClick]);

  return (
    <div
      className={cn(
        MARKETING_LIGHT_CLASS,
        "min-h-screen overflow-x-clip text-[#00373e] antialiased",
        MARKETING_HEADER_SCROLL_PT,
      )}
      data-marketing-light-page=""
      style={{ backgroundColor: CREAM }}
    >
      <SiteHeader />

      <main className="mx-auto max-w-[1240px] space-y-20 px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:space-y-28 lg:px-8">
        <SectionViewTracker section="hero">
          <HeroSection createPending={isHeroCreatePending} onCreateProject={onCreateFromHero} />
        </SectionViewTracker>
        <SectionViewTracker section="about">
          <AboutSection createPending={isHeroCreatePending} onCreateProject={onCreateFromAbout} />
        </SectionViewTracker>
        <DigitalNoticeSection />
        <TestimonialsSection />
        <SectionViewTracker section="resources">
          <ResourcesSection
            createPending={isHeroCreatePending}
            onCreateProject={onCreateFromResources}
            onOpenExample={openResourceLightbox}
          />
        </SectionViewTracker>
        <CommunitySection createPending={isHeroCreatePending} onCreateProject={onCreateFromPrintReady} />
        <SectionViewTracker section="services">
          <ServicesSection
            freePending={isHeroCreatePending}
            onChooseFree={onCreateFromPricingFree}
            onChoosePlus={handleChoosePlusClick}
            plusPending={plusCheckoutInProgress}
          />
        </SectionViewTracker>
        <SectionViewTracker section="faq">
          <FaqSection />
        </SectionViewTracker>
        <SectionViewTracker section="contact">
          <ContactSection />
        </SectionViewTracker>
        <SiteFooter createPending={isHeroCreatePending} onCreateProject={onCreateFromFooter} />

        <p className="text-center text-lg text-[#b8b8b8]">
          {t("homeCopyright").replace("{{year}}", String(new Date().getFullYear()))}
        </p>
      </main>

      <ResourceExampleLightbox
        closeLabel={t("homeAriaCloseLightbox")}
        onClose={closeResourceLightbox}
        src={resourceLightboxSrc}
      />

      <PlusPlanAlreadyActiveDialog
        onBuyCredits={handleOpenBuyCredits}
        onOpenChange={setPlusAlreadyActiveOpen}
        open={plusAlreadyActiveOpen}
      />

      <ProjectsPlusUpgradeDialog onOpenChange={setProjectsPlusUpgradeOpen} open={projectsPlusUpgradeOpen} />

      {hasPlusPlan ? <BuyCreditsModal onOpenChange={setBuyCreditsOpen} open={buyCreditsOpen} /> : null}
    </div>
  );
};
