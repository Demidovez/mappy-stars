"use client";

import { Golos_Text } from "next/font/google";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { ApiRequestError, createGuestProject, createProject, submitContactMessage } from "@/shared/api";
import { writeGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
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
import { ResourceExampleLightbox } from "@/widgets/page-home/ui/ResourceExampleLightbox";
import { TariffWaitlistModal } from "@/widgets/page-home/ui/TariffWaitlistModal";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

export default function HomePage() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const { session } = useAuth();
  const [isHeroCreatePending, setIsHeroCreatePending] = useState(false);
  const [resourceLightboxSrc, setResourceLightboxSrc] = useState<null | string>(null);
  const [tariffWaitlistPlan, setTariffWaitlistPlan] = useState<"day_pass" | "plus" | null>(null);
  const [waitlistContact, setWaitlistContact] = useState("");
  const [waitlistNote, setWaitlistNote] = useState("");
  const [waitlistSubmitPending, setWaitlistSubmitPending] = useState(false);

  const closeResourceLightbox = useCallback(() => {
    setResourceLightboxSrc(null);
  }, []);

  const openResourceLightbox = useCallback((src: string) => {
    setResourceLightboxSrc(src);
  }, []);

  const handleHeroCreateProject = useCallback(async () => {
    setIsHeroCreatePending(true);

    try {
      if (session) {
        const project = await createProject();

        try {
          window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
        } catch {
          // ignore quota / private mode
        }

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

      router.push(`/projects/${created.id}`);
    } catch (err) {
      const description = err instanceof ApiRequestError ? err.message : err instanceof Error ? err.message : undefined;

      toast.error(t("createProjectFailed"), { description });
    } finally {
      setIsHeroCreatePending(false);
    }
  }, [router, session, t]);

  const handleHeroCreateProjectClick = useCallback(() => {
    void handleHeroCreateProject();
  }, [handleHeroCreateProject]);

  const dismissTariffWaitlist = useCallback(() => {
    setTariffWaitlistPlan(null);
    setWaitlistContact("");
    setWaitlistNote("");
  }, []);

  const handleSetTariffWaitlistDayPass = useCallback(() => {
    setTariffWaitlistPlan("day_pass");
  }, []);

  const handleSetTariffWaitlistPlus = useCallback(() => {
    setTariffWaitlistPlan("plus");
  }, []);

  const handleTariffWaitlistSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      if (!tariffWaitlistPlan) {
        return;
      }

      const contact = waitlistContact.trim();

      if (!contact) {
        return;
      }

      const planLabel =
        tariffWaitlistPlan === "day_pass"
          ? t("homeSvcGroupsTitle")
          : `${t("homeSvcProgramsPlus")} (${t("homeSvcProgramsBadge")})`;

      const lines = [
        t("homeTariffWaitlistMessageSubject"),
        `${t("homeTariffWaitlistMessagePlanKey")}: ${planLabel}`,
        `${t("homeTariffWaitlistMessageLocaleKey")}: ${locale}`,
      ];

      const note = waitlistNote.trim();

      if (note) {
        lines.push("", `${t("homeTariffWaitlistMessageNoteKey")}:`, note);
      }

      const message = lines.join("\n");

      setWaitlistSubmitPending(true);

      try {
        await submitContactMessage({ contact, message, locale });
        toast.success(t("homeContactSubmitSuccess"));
        setTariffWaitlistPlan(null);
        setWaitlistContact("");
        setWaitlistNote("");
      } catch (err) {
        const description =
          err instanceof ApiRequestError ? err.message : err instanceof Error ? err.message : undefined;

        toast.error(t("homeContactSubmitError"), { description });
      } finally {
        setWaitlistSubmitPending(false);
      }
    },
    [locale, t, tariffWaitlistPlan, waitlistContact, waitlistNote],
  );

  return (
    <div
      className={`${golosText.className} min-h-screen overflow-x-clip text-[#00373e] antialiased`}
      style={{ backgroundColor: CREAM }}
    >
      <SiteHeader />

      <main className="mx-auto max-w-[1240px] space-y-20 px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:space-y-28 lg:px-8">
        <HeroSection createPending={isHeroCreatePending} onCreateProject={handleHeroCreateProjectClick} />
        <AboutSection createPending={isHeroCreatePending} onCreateProject={handleHeroCreateProjectClick} />
        <DigitalNoticeSection />
        <TestimonialsSection />
        <ResourcesSection
          createPending={isHeroCreatePending}
          onCreateProject={handleHeroCreateProjectClick}
          onOpenExample={openResourceLightbox}
        />
        <CommunitySection />
        <ServicesSection onChooseDayPass={handleSetTariffWaitlistDayPass} onChoosePlus={handleSetTariffWaitlistPlus} />
        <FaqSection />
        <ContactSection />
        <SiteFooter createPending={isHeroCreatePending} onCreateProject={handleHeroCreateProjectClick} />

        <p className="text-center text-lg text-[#b8b8b8]">
          {t("homeCopyright").replace("{{year}}", String(new Date().getFullYear()))}
        </p>
      </main>

      <TariffWaitlistModal
        closeLabel={t("homeAriaCloseLightbox")}
        onDismiss={dismissTariffWaitlist}
        onSubmit={handleTariffWaitlistSubmit}
        plan={tariffWaitlistPlan}
        setWaitlistContact={setWaitlistContact}
        setWaitlistNote={setWaitlistNote}
        submitPending={waitlistSubmitPending}
        waitlistContact={waitlistContact}
        waitlistNote={waitlistNote}
      />
      <ResourceExampleLightbox
        closeLabel={t("homeAriaCloseLightbox")}
        onClose={closeResourceLightbox}
        src={resourceLightboxSrc}
      />
    </div>
  );
}
