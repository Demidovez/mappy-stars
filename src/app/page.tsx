"use client";
/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { Golos_Text } from "next/font/google";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import {
  ApiRequestError,
  createGuestProject,
  createProject,
} from "@/shared/api";
import { writeGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";

import { HeaderAuthControl } from "./header-auth-control";
import { HeaderLocaleMenu } from "./header-locale-menu";
import { ThemeToggleButton } from "./theme-toggle-button";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

/** Asset URLs from Figma MCP export (node 2003:425); expire after ~7 days on Figma CDN. */
const ASSETS = {
  vector:
    "https://www.figma.com/api/mcp/asset/23943eca-5e00-46d0-80d2-b6f061109b2b",
  vector1:
    "https://www.figma.com/api/mcp/asset/e79f4d44-8b2c-4c11-85aa-fe20b221886d",
  vector2:
    "https://www.figma.com/api/mcp/asset/ec2cc3c8-0850-4b44-b667-44eb4af8acfa",
  vector3:
    "https://www.figma.com/api/mcp/asset/90089087-2f8a-405b-a7c8-26d7ba552c5a",
  vector4:
    "https://www.figma.com/api/mcp/asset/62cad050-45b2-4576-8460-9267a8e0e040",
  illustration7:
    "https://www.figma.com/api/mcp/asset/7e2385ab-146b-4006-b659-b87c18bcb6b0",
  illustration4:
    "https://www.figma.com/api/mcp/asset/40392719-152b-46d8-8249-bff6047a184e",
  illustration11:
    "https://www.figma.com/api/mcp/asset/96e04d9b-75d5-4d13-93cc-b4fc349b147d",
  illustration10:
    "https://www.figma.com/api/mcp/asset/9cc7e660-881d-45e0-9a4b-4f92d300d487",
  illustration6:
    "https://www.figma.com/api/mcp/asset/248c3be6-2f4f-40da-bfd6-3dfc29b060b9",
  illustration3:
    "https://www.figma.com/api/mcp/asset/cbfc073b-b14b-426e-89f9-88e46c7ca1cf",
  vector5:
    "https://www.figma.com/api/mcp/asset/85f56426-886e-42b5-a607-034a3042f713",
  vector6:
    "https://www.figma.com/api/mcp/asset/600b90c3-a1dd-416c-988b-d2914125b476",
  vector7:
    "https://www.figma.com/api/mcp/asset/c807bc0e-2bf1-4a1d-9e32-a334f0cd0004",
  vector8:
    "https://www.figma.com/api/mcp/asset/6124b8fd-171c-46f5-a55e-093432f3a29d",
  line1:
    "https://www.figma.com/api/mcp/asset/ce9f0ef8-e78a-4dd4-b621-6b96bc900016",
  group1:
    "https://www.figma.com/api/mcp/asset/9ceca36e-6238-430a-91de-05ea307e5965",
  arrowRight:
    "https://www.figma.com/api/mcp/asset/f5d894f8-518f-4f20-9ac6-ff8552277602",
  arrowLeft:
    "https://www.figma.com/api/mcp/asset/35e63bbe-ac94-4b43-ae44-89a3ad1e46ae",
} as const;

const CREAM = "#f7f6f4";
const FORM_BG = "#fdf7f1";

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]"
    >
      {children}
    </a>
  );
}

/** Loose marker-style stroke under the emphasized last word of the hero title. */
function HeroHandUnderline({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block overflow-visible pb-[0.4em]">
      {children}
      <svg
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/2 h-[0.42em] w-[calc(100%+0.4em)] min-w-[2.85em] -translate-x-1/2 overflow-visible"
        fill="none"
        preserveAspectRatio="none"
        viewBox="-10 -6 180 36"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="hero-hand-underline-path"
          d="M5 16c18-9 36 9 58 2s42-10 62 5 28-7 35-10"
          opacity={0.92}
          pathLength={1}
          stroke="#e6c419"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="5"
          vectorEffect="nonScalingStroke"
        />
      </svg>
    </span>
  );
}

function PrimaryButton({
  children,
  className = "",
  disabled = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex h-[54px] min-w-[160px] cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <span className="inline-block -translate-y-px">{children}</span>
    </button>
  );
}

function OutlineButton({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-[54px] min-w-[160px] cursor-pointer items-center justify-center rounded-[100px] border border-[#00373e] bg-transparent px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.08] ${className}`}
    >
      {children}
    </button>
  );
}

function AccentButton({
  children,
  bg,
  className = "",
}: {
  children: React.ReactNode;
  bg: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-[54px] min-w-[120px] cursor-pointer items-center justify-center rounded-[100px] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-[filter] duration-200 ease-out hover:brightness-[0.97] ${className}`}
      style={{ backgroundColor: bg }}
    >
      {children}
    </button>
  );
}

function PartnerLogo({
  company,
  className,
}: {
  company: "braze" | "medium" | "notion" | "sonos" | "wealthsimple";
  className?: string;
}) {
  const src =
    company === "wealthsimple"
      ? ASSETS.vector4
      : company === "sonos"
        ? ASSETS.vector3
        : company === "notion"
          ? ASSETS.vector2
          : company === "medium"
            ? ASSETS.vector1
            : ASSETS.vector;
  const w =
    company === "wealthsimple"
      ? "w-[180px]"
      : company === "sonos"
        ? "w-[115px]"
        : company === "notion"
          ? "w-[129px]"
          : company === "medium"
            ? "w-[145px]"
            : "w-[92px]";
  return (
    <div className={`relative h-12 ${w} overflow-hidden ${className ?? ""}`}>
      <img
        alt=""
        className="h-full w-full object-contain object-left"
        src={src}
      />
    </div>
  );
}

export default function HomePage() {
  const { t } = useLocale();
  const router = useRouter();
  const { session } = useAuth();
  const [isHeroCreatePending, setIsHeroCreatePending] = useState(false);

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
      const description =
        err instanceof ApiRequestError
          ? err.message
          : err instanceof Error
            ? err.message
            : undefined;
      toast.error(t("createProjectFailed"), { description });
    } finally {
      setIsHeroCreatePending(false);
    }
  }, [router, session, t]);

  return (
    <div
      className={`${golosText.className} min-h-screen text-[#00373e] antialiased`}
      style={{ backgroundColor: CREAM }}
    >
      {/* Navigation */}
      <header className="relative z-50 mx-auto max-w-[1240px] px-4 pt-6 sm:px-6 lg:px-0">
        <div className="relative flex h-[91px] items-center justify-between gap-4">
          <nav className="hidden flex-1 items-center gap-8 md:flex lg:gap-10">
            <NavLink href="#home">{t("homeNavHome")}</NavLink>
            <NavLink href="#about">{t("homeNavAbout")}</NavLink>
            <NavLink href="#services">{t("homeNavServices")}</NavLink>
          </nav>
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
            <p className="text-center text-[40px] font-bold capitalize leading-[91px] tracking-[0.5px] text-[#00373e] lg:text-[50px]">
              Mappy Stars
            </p>
          </div>
          <p className="text-[28px] font-bold tracking-[0.5px] text-[#00373e] md:hidden">
            Mappy Stars
          </p>
          <div className="hidden flex-1 items-center justify-end md:flex">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-5">
                <ThemeToggleButton />
                <HeaderLocaleMenu />
              </div>
              <HeaderAuthControl />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] space-y-20 px-4 pb-24 pt-4 sm:px-6 lg:space-y-28 lg:px-0 lg:pb-32">
        {/* Hero */}
        <section
          id="home"
          className="relative overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[70px]"
        >
          <div className="relative z-10 grid min-h-[520px] grid-cols-1 items-center gap-10 px-6 py-14 sm:px-8 lg:min-h-[668px] lg:grid-cols-2 lg:gap-12 lg:px-14 xl:px-16">
            <div
              aria-hidden
              className="pointer-events-none absolute left-4 top-6 z-20 h-14 w-14 sm:left-6 sm:top-4 lg:left-8 lg:h-20 lg:w-20 xl:left-16 xl:h-[88px] xl:w-[88px]"
            >
              <div className="hero-constellation-float-y h-full w-full">
                <div className="hero-constellation-pop-tl block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]" />
              </div>
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute left-[calc(50%-50px)] top-[calc(58%+175px)] z-20 hidden h-16 w-16 -translate-x-1/2 -translate-y-1/2 lg:block lg:h-20 lg:w-20 xl:h-[88px] xl:w-[88px]"
            >
              <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                <div className="hero-constellation-pop-plain hero-constellation-pop-plain--late block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]" />
              </div>
            </div>
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <h1 className="max-w-[640px] overflow-visible whitespace-pre-line text-balance text-4xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-5xl lg:max-w-none lg:text-[56px] lg:leading-[1.08] xl:text-[64px]">
                <>
                  {t("homeHeroTitleLead")}
                  <HeroHandUnderline>
                    {t("homeHeroTitleEmphasis")}
                  </HeroHandUnderline>
                </>
              </h1>
              <p className="mt-6 max-w-[564px] text-pretty text-lg leading-normal tracking-[0.5px] text-[#00373e] lg:mt-8 lg:text-xl xl:text-2xl">
                {t("homeHeroSubtitle")}
              </p>
              <div className="mt-8 lg:mt-10">
                <PrimaryButton
                  disabled={isHeroCreatePending}
                  onClick={() => {
                    void handleHeroCreateProject();
                  }}
                >
                  {t("homeHeroCta")}
                </PrimaryButton>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <img
                alt={t("homeHeroPosterAlt")}
                className="hero-poster-pop block h-auto w-full max-w-[280px] object-contain sm:max-w-[320px] lg:max-w-[min(420px,100%)]"
                src="/poster.png"
                width={420}
                height={630}
                decoding="async"
              />
            </div>
          </div>
        </section>

        {/* About */}
        <section
          id="about"
          className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16"
        >
          <div id="therapists" className="max-w-xl scroll-mt-24 space-y-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeAboutEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeAboutTitle")}
            </h2>
            <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeAboutBody")}
            </p>
            <PrimaryButton className="mt-2">{t("homeAboutCta")}</PrimaryButton>
          </div>
          <div className="relative mx-auto aspect-[550/564] w-full max-w-[550px] overflow-hidden rounded-[50px] bg-[#00373e] lg:rounded-[60px]">
            <img
              alt=""
              className="absolute bottom-0 left-1/2 h-[87.5%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
              src={ASSETS.illustration3}
            />
          </div>
        </section>

        {/* Services */}
        <section id="services" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeServicesEyebrow")}
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              {t("homeServicesTitle")}
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeServicesIntro")}
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <article className="relative flex min-h-[455px] flex-col overflow-hidden rounded-[50px] bg-[#f9e6d0] p-8 pb-24 lg:rounded-[60px] lg:p-10">
              <h3 className="max-w-[360px] text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                {t("homeSvcMindTitle")}
              </h3>
              <p className="mt-6 max-w-[295px] text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                {t("homeSvcMindDesc")}
              </p>
              <div className="pointer-events-none absolute bottom-24 right-4 h-[280px] w-[200px] sm:right-8 lg:bottom-28 lg:h-[322px] lg:w-[229px]">
                <div className="h-full w-full rotate-180 scale-y-[-1]">
                  <img
                    alt=""
                    className="h-full w-full object-cover"
                    src={ASSETS.illustration10}
                  />
                </div>
              </div>
              <div className="mt-auto pt-8">
                <OutlineButton>{t("homeBtnLearnMore")}</OutlineButton>
              </div>
            </article>

            <article className="relative flex min-h-[455px] flex-col justify-between rounded-[50px] bg-white p-8 lg:rounded-[60px] lg:p-10">
              <div>
                <h3 className="max-w-[300px] text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                  {t("homeSvcTherapyTitle")}
                </h3>
                <p className="mt-6 max-w-[312px] text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcTherapyDesc")}
                </p>
              </div>
              <div>
                <OutlineButton>{t("homeBtnLearnMore")}</OutlineButton>
              </div>
            </article>
          </div>

          <article className="overflow-hidden rounded-[50px] bg-white lg:flex lg:min-h-[455px] lg:rounded-[60px]">
            <div className="flex flex-1 flex-col justify-center gap-6 p-8 lg:p-12">
              <h3 className="text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                {t("homeSvcCoachingTitle")}
              </h3>
              <div className="max-w-[617px] space-y-4 text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                <p>{t("homeSvcCoachingP1")}</p>
                <p>{t("homeSvcCoachingP2")}</p>
              </div>
              <PrimaryButton className="mt-2 w-fit">
                {t("homeBtnLearnMore")}
              </PrimaryButton>
            </div>
            <div className="relative min-h-[280px] flex-1 lg:min-h-[455px] lg:max-w-[510px]">
              <img
                alt=""
                className="h-full w-full object-cover object-[70%_30%] lg:absolute lg:inset-0 lg:object-[45%_35%]"
                src={ASSETS.illustration6}
              />
            </div>
          </article>
        </section>

        {/* Testimonials */}
        <section className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex max-w-xl flex-col gap-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeTestimonialsEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeTestimonialsTitle")}
            </h2>
            <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeTestimonialsIntro")}
            </p>
            <div className="mt-auto flex gap-4 pt-8">
              <button
                type="button"
                className="flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.08]"
                aria-label={t("homeAriaCarouselPrev")}
              >
                <div className="h-[54px] w-[54px] rotate-180 scale-y-[-1]">
                  <img
                    alt=""
                    className="h-full w-full"
                    src={ASSETS.arrowLeft}
                  />
                </div>
              </button>
              <button
                type="button"
                className="flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.08]"
                aria-label={t("homeAriaCarouselNext")}
              >
                <img alt="" className="h-full w-full" src={ASSETS.arrowRight} />
              </button>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex min-h-[393px] flex-col justify-between rounded-[50px] bg-[#f9e6d0] p-8 lg:rounded-[60px]">
              <p className="text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                {t("homeTestimonial1")}
              </p>
              <p className="text-xl tracking-[0.5px] text-[#00373e]">
                {t("homeTestimonial1Author")}
              </p>
            </div>
            <div className="flex min-h-[393px] flex-col justify-between rounded-[50px] bg-[#00373e] p-8 text-white lg:rounded-[60px]">
              <p className="text-xl leading-[26px] tracking-[0.5px]">
                {t("homeTestimonial2")}
              </p>
              <p className="text-xl tracking-[0.5px]">
                {t("homeTestimonial2Author")}
              </p>
            </div>
          </div>
        </section>

        {/* Partners */}
        <section className="rounded-[50px] bg-white px-6 py-10 lg:rounded-[60px] lg:px-12">
          <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-[22px] font-medium tracking-[0.5px] text-[#00373e]">
              {t("homePartnersTitle")}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-12">
              <PartnerLogo company="wealthsimple" />
              <PartnerLogo company="notion" />
              <PartnerLogo company="medium" />
              <PartnerLogo company="braze" />
              <PartnerLogo company="sonos" />
            </div>
          </div>
        </section>

        {/* Resources */}
        <section id="resources" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeResourcesEyebrow")}
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              {t("homeResourcesTitle")}
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeResourcesIntro")}
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                {t("homeResArticlesTitle")}
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                {t("homeResArticlesDesc")}
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#efc01d">{t("homeBtnExplore")}</AccentButton>
              </div>
            </article>
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                {t("homeResMeditationTitle")}
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                {t("homeResMeditationDesc")}
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#4ccbbb">{t("homeBtnExplore")}</AccentButton>
              </div>
            </article>
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                {t("homeResWebinarsTitle")}
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                {t("homeResWebinarsDesc")}
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#f39cac">{t("homeBtnExplore")}</AccentButton>
              </div>
            </article>
          </div>
        </section>

        {/* Community */}
        <section className="overflow-hidden rounded-[50px] bg-white lg:grid lg:min-h-[587px] lg:grid-cols-2 lg:rounded-[59px]">
          <div className="flex flex-col justify-center gap-6 p-8 lg:p-12 xl:p-16">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeCommunityEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeCommunityTitle")}
            </h2>
            <p className="max-w-[476px] text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeCommunityBody")}
            </p>
            <PrimaryButton className="mt-2 w-fit">
              {t("homeBtnJoinCommunity")}
            </PrimaryButton>
          </div>
          <div className="relative min-h-[280px] lg:min-h-0">
            <img
              alt=""
              className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              src={ASSETS.illustration11}
            />
          </div>
        </section>

        {/* FAQ */}
        <section className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeFaqEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeFaqTitle")}
            </h2>
            <p className="max-w-[476px] text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeFaqIntro")}
            </p>
            <div className="relative mt-8 overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[60px]">
              <div className="absolute bottom-0 left-0 right-0 h-[65%] rounded-[60px] bg-[#f9e6d0]" />
              <div className="relative px-8 pb-0 pt-8">
                <img
                  alt=""
                  className="mx-auto max-h-[480px] w-full max-w-[380px] object-contain object-bottom"
                  src={ASSETS.illustration4}
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {(
              [
                "homeFaqQ1",
                "homeFaqQ2",
                "homeFaqQ3",
                "homeFaqQ4",
                "homeFaqQ5",
                "homeFaqQ6",
              ] as const
            ).map((faqKey) => (
              <details
                key={faqKey}
                className="group rounded-[30px] bg-white px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl text-lg font-medium tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.05]">
                  <span>{t(faqKey)}</span>
                  <img
                    alt=""
                    className="h-[42px] w-[42px] shrink-0"
                    src={ASSETS.group1}
                  />
                </summary>
                <p className="mt-3 text-base leading-relaxed text-[#00373e]/80">
                  {t("homeFaqPlaceholder")}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeContactEyebrow")}
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              {t("homeContactTitle")}
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeContactIntro")}
            </p>
          </div>

          <div className="grid gap-10 rounded-[50px] bg-white p-8 lg:grid-cols-2 lg:gap-16 lg:rounded-[50px] lg:p-12">
            <div className="space-y-8">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                {t("homeContactDetailsHeading")}
              </h3>
              <div className="space-y-4 text-xl tracking-[0.5px] text-[#00373e]">
                <p>
                  <span className="font-bold">{t("homeLabelEmail")}</span>
                  {": "}
                  {t("homeContactEmailValue")}
                </p>
                <p>
                  <span className="font-bold">{t("homeLabelPhone")}</span>
                  {": "}
                  {t("homeContactPhoneValue")}
                </p>
                <p>
                  <span className="font-bold">{t("homeLabelAddress")}</span>
                  {": "}
                  {t("homeContactAddressValue")}
                </p>
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                <img alt="" className="h-9 w-9" src={ASSETS.vector5} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector6} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector7} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector8} />
              </div>
              <p className="text-xl tracking-[0.5px] text-[#00373e]">
                {t("homeContactHours")}
              </p>
            </div>

            <div
              className="rounded-[50px] px-2 py-4 lg:px-4"
              style={{ backgroundColor: FORM_BG }}
            >
              <h3 className="mb-8 text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                {t("homeFormHeading")}
              </h3>
              <form className="space-y-6" action="#" method="post">
                <div>
                  <label
                    className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]"
                    htmlFor="contact-email"
                  >
                    {t("homeFormEmailLabel")}
                  </label>
                  <div className="relative">
                    <input
                      id="contact-email"
                      type="email"
                      placeholder={t("homePlaceholderEmail")}
                      className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none"
                    />
                    <img
                      alt=""
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px w-full"
                      src={ASSETS.line1}
                    />
                  </div>
                </div>
                <div>
                  <label
                    className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]"
                    htmlFor="contact-message"
                  >
                    {t("homeFormMessageLabel")}
                  </label>
                  <div className="relative">
                    <textarea
                      id="contact-message"
                      rows={4}
                      placeholder={t("homePlaceholderMessage")}
                      className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none"
                    />
                    <img
                      alt=""
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px w-full"
                      src={ASSETS.line1}
                    />
                  </div>
                </div>
                <div className="pt-2">
                  <PrimaryButton className="w-full max-w-none lg:w-full">
                    {t("homeBtnSend")}
                  </PrimaryButton>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col gap-8 lg:flex-row lg:items-stretch lg:gap-6">
          <div className="flex flex-1 flex-col justify-between rounded-[50px] bg-white p-10 lg:max-w-[570px]">
            <div>
              <p className="text-[40px] font-bold capitalize tracking-[0.5px] text-[#00373e]">
                Mappy Stars
              </p>
              <div className="mt-10 grid grid-cols-2 gap-x-12 gap-y-3 text-lg tracking-[0.5px] text-[#00373e]">
                <a className="hover:underline" href="#about">
                  {t("homeFooterAbout")}
                </a>
                <a className="hover:underline" href="#">
                  Instagram
                </a>
                <a className="hover:underline" href="#services">
                  {t("homeFooterServices")}
                </a>
                <a className="hover:underline" href="#">
                  Facebook
                </a>
                <a className="hover:underline" href="#therapists">
                  {t("homeFooterTherapists")}
                </a>
                <a className="hover:underline" href="#">
                  YouTube
                </a>
                <a className="hover:underline" href="#resources">
                  {t("homeFooterResources")}
                </a>
                <a className="hover:underline" href="#">
                  LinkedIn
                </a>
                <a className="hover:underline" href="#contact">
                  {t("homeFooterContact")}
                </a>
                <a className="hover:underline" href="#">
                  {t("homeFooterTerms")}
                </a>
                <span />
                <a className="hover:underline" href="#">
                  {t("homeFooterPrivacy")}
                </a>
              </div>
            </div>
            <p className="mt-12 text-lg text-[#b8b8b8]">{t("homeCopyright")}</p>
          </div>

          <div className="relative flex flex-1 overflow-hidden rounded-[50px] bg-[#00373e] p-10 lg:min-h-[460px] lg:max-w-[620px] lg:p-12">
            <div className="relative z-10 flex max-w-[295px] flex-col justify-center">
              <p className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
                {t("homeFooterCtaTitle")}
              </p>
              <button
                type="button"
                className="relative mt-10 inline-flex h-[54px] w-full max-w-[480px] cursor-pointer items-center justify-center rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2]"
              >
                {t("homeBtnFindSupport")}
              </button>
            </div>
            <div className="pointer-events-none absolute -bottom-4 -right-4 h-64 w-56 lg:right-0 lg:top-8 lg:h-[244px] lg:w-[228px]">
              <img
                alt=""
                className="h-full w-full object-contain"
                src={ASSETS.illustration7}
              />
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
