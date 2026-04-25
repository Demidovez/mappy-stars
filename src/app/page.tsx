"use client";
/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { Golos_Text } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import {
  ApiRequestError,
  createGuestProject,
  createProject,
  submitContactMessage,
} from "@/shared/api";
import { writeGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { CommunityLottie } from "@/shared/ui/community-lottie";
import { Button } from "@/shared/ui/shadcn/button";

import { HeaderAuthControl } from "./header-auth-control";
import { HeaderLocaleMenu } from "./header-locale-menu";
import { HomeMobileNav } from "./home-mobile-nav";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

/** Asset URLs from Figma MCP export (node 2003:425); expire after ~7 days on Figma CDN. */
const ASSETS = {
  /** Decorative stroke above the highlighted pricing CTA (`public/pencil-line.svg`). */
  aroundLine: "/pencil-line.svg",
  vector5:
    "https://www.figma.com/api/mcp/asset/85f56426-886e-42b5-a607-034a3042f713",
  vector6:
    "https://www.figma.com/api/mcp/asset/600b90c3-a1dd-416c-988b-d2914125b476",
  vector7:
    "https://www.figma.com/api/mcp/asset/c807bc0e-2bf1-4a1d-9e32-a334f0cd0004",
  vector8:
    "https://www.figma.com/api/mcp/asset/6124b8fd-171c-46f5-a55e-093432f3a29d",
  group1:
    "https://www.figma.com/api/mcp/asset/9ceca36e-6238-430a-91de-05ea307e5965",
  arrowRight:
    "https://www.figma.com/api/mcp/asset/f5d894f8-518f-4f20-9ac6-ff8552277602",
  arrowLeft:
    "https://www.figma.com/api/mcp/asset/35e63bbe-ac94-4b43-ae44-89a3ad1e46ae",
} as const;

/** Poster previews in the Resources section (`public/examples/`). */
const RESOURCE_EXAMPLE_IMAGES = [
  "/examples/example-1.png",
  "/examples/example-2.png",
  "/examples/example-3.png",
  "/examples/example-4.png",
  "/examples/example-5.png",
  "/examples/example-6.png",
  "/examples/example-7.png",
  "/examples/example-8.png",
  "/examples/example-9.png",
] as const;

const CREAM = "#f7f6f4";
const FORM_BG = "#fdf7f1";

const COMMUNITY_TELEGRAM_URL = "https://t.me/mappy_stars_official";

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

/** Loose marker-style stroke under emphasized text (`compact` avoids extra line gap in body copy). */
function HeroHandUnderline({
  children,
  compact = false,
  strokeReady = true,
  /** Moves the stroke down (px); positive = lower on screen. */
  strokeBottomOffsetPx = 0,
}: {
  children: React.ReactNode;
  compact?: boolean;
  /** When false, stroke stays hidden until true (e.g. after scroll into view). */
  strokeReady?: boolean;
  strokeBottomOffsetPx?: number;
}) {
  return (
    <span
      className={`relative inline-block overflow-visible ${compact ? "pb-0" : "pb-[0.4em]"}`}
    >
      {children}
      <svg
        aria-hidden
        style={{ bottom: -strokeBottomOffsetPx }}
        className={`pointer-events-none absolute left-1/2 w-[calc(100%+0.4em)] min-w-[2.85em] -translate-x-1/2 overflow-visible ${compact ? "h-[0.36em]" : "h-[0.42em]"}`}
        fill="none"
        preserveAspectRatio="none"
        viewBox="-10 -6 180 36"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={strokeReady ? "hero-hand-underline-path" : undefined}
          d="M5 16c18-9 36 9 58 2s42-10 62 5 28-7 35-10"
          opacity={strokeReady ? 0.92 : 0}
          pathLength={1}
          stroke="#e6c419"
          strokeDasharray={strokeReady ? undefined : 1}
          strokeDashoffset={strokeReady ? undefined : 1}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={compact ? 9 : 5}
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
  href,
  external = false,
  type = "button",
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  href?: string;
  /** When `href` is set, open in a new tab with safe `rel`. */
  external?: boolean;
  type?: "button" | "submit";
  /** Optional accessible name (e.g. when visible label is shortened on narrow viewports). */
  ariaLabel?: string;
}) {
  const classNameMerged = `relative inline-flex h-[54px] min-w-[160px] cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`;

  if (href) {
    return (
      <a
        href={href}
        className={classNameMerged}
        {...(ariaLabel != null ? { "aria-label": ariaLabel } : {})}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        <span className="inline-flex items-center justify-center gap-2 -translate-y-px">
          {children}
        </span>
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={classNameMerged}
      {...(ariaLabel != null ? { "aria-label": ariaLabel } : {})}
    >
      <span className="inline-flex items-center justify-center gap-2 -translate-y-px">
        {children}
      </span>
    </button>
  );
}

function AccentButton({
  children,
  bg,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  bg: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex h-[54px] min-w-[120px] cursor-pointer items-center justify-center rounded-[100px] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-[filter] duration-200 ease-out hover:brightness-[0.97] ${className}`}
      style={{ backgroundColor: bg }}
    >
      {children}
    </button>
  );
}

function ResourceExampleThumb({
  src,
  onOpen,
  openLabel,
}: {
  src: string;
  onOpen: (src: string) => void;
  openLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(src)}
      className="group mx-auto mt-6 w-3/4 cursor-zoom-in rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00373e]"
      aria-label={openLabel}
    >
      <span className="block w-full shadow-[0_10px_36px_-4px_rgba(0,55,62,0.22)] transition-shadow duration-300 ease-out group-hover:shadow-[0_14px_44px_-2px_rgba(0,55,62,0.28)]">
        <img
          alt=""
          className="block h-auto w-full object-contain transition duration-300 ease-out group-hover:scale-[1.02]"
          decoding="async"
          src={src}
        />
      </span>
    </button>
  );
}

/** Prevents horizontal jump when `overflow: hidden` removes the vertical scrollbar. */
function lockDocumentScroll(): () => void {
  const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;
  const prevOverflow = document.body.style.overflow;
  const prevPaddingRight = document.body.style.paddingRight;
  document.body.style.overflow = "hidden";
  if (scrollbarGap > 0) {
    document.body.style.paddingRight = `${scrollbarGap}px`;
  }
  return () => {
    document.body.style.overflow = prevOverflow;
    document.body.style.paddingRight = prevPaddingRight;
  };
}

function ResourceExampleLightbox({
  src,
  onClose,
  closeLabel,
}: {
  src: string | null;
  onClose: () => void;
  closeLabel: string;
}) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const unlockScroll = lockDocumentScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div className="fixed inset-0 z-100" role="dialog" aria-modal="true">
      <button
        type="button"
        className="resource-lightbox-backdrop-in absolute inset-0 bg-black/70"
        aria-label={closeLabel}
        onClick={onClose}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 pt-16 sm:p-6 sm:pt-20">
        <img
          alt=""
          className="resource-lightbox-image-in pointer-events-auto max-h-[min(92vh,calc(100vw-2rem))] max-w-full object-contain shadow-2xl"
          src={src}
        />
      </div>
      <button
        type="button"
        className="resource-lightbox-close-in absolute right-3 top-3 z-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
        aria-label={closeLabel}
        onClick={onClose}
      >
        <svg
          aria-hidden
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      </button>
    </div>
  );
}

/** Same scroll lock as `ResourceExampleLightbox` (body overflow only — no Radix RemoveScroll). */
function TariffWaitlistModal({
  plan,
  onDismiss,
  closeLabel,
  waitlistContact,
  setWaitlistContact,
  waitlistNote,
  setWaitlistNote,
  onSubmit,
  submitPending,
}: {
  plan: "day_pass" | "plus" | null;
  onDismiss: () => void;
  closeLabel: string;
  waitlistContact: string;
  setWaitlistContact: (value: string) => void;
  waitlistNote: string;
  setWaitlistNote: (value: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void | Promise<void>;
  submitPending: boolean;
}) {
  const { t } = useLocale();

  useEffect(() => {
    if (!plan) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    document.addEventListener("keydown", onKey);
    const unlockScroll = lockDocumentScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [plan, onDismiss]);

  if (!plan) return null;

  return (
    <div
      className="fixed inset-0 z-100"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tariff-waitlist-title"
    >
      <button
        type="button"
        className="resource-lightbox-backdrop-in absolute inset-0 cursor-default bg-black/70"
        aria-label={closeLabel}
        onClick={onDismiss}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-y-auto p-4 pt-16 sm:p-6 sm:pt-20">
        <div className="resource-lightbox-image-in pointer-events-auto w-full max-w-lg rounded-[32px] bg-white p-8 text-[#00373e] shadow-2xl">
          <h2
            id="tariff-waitlist-title"
            className="text-balance font-semibold tracking-[0.5px] text-[#00373e] sm:text-2xl"
          >
            {plan === "day_pass"
              ? t("homeTariffWaitlistTitleDay")
              : t("homeTariffWaitlistTitlePlus")}
          </h2>
          <p className="mt-3 text-base leading-relaxed tracking-[0.5px] text-[#00373e]/85">
            {t("homeTariffWaitlistBody")}
          </p>
          <form className="mt-6 space-y-5" onSubmit={onSubmit}>
            <div>
              <label
                className="mb-2 block text-sm font-medium tracking-[0.5px] text-[#00373e]"
                htmlFor="tariff-waitlist-contact"
              >
                {t("homeFormContactLabel")}
              </label>
              <input
                id="tariff-waitlist-contact"
                name="tariffWaitlistContact"
                type="text"
                required
                maxLength={100}
                autoComplete="on"
                value={waitlistContact}
                onChange={(e) => setWaitlistContact(e.target.value)}
                placeholder={t("homePlaceholderContact")}
                disabled={submitPending}
                className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-base text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
              />
            </div>
            <div>
              <label
                className="mb-2 block text-sm font-medium tracking-[0.5px] text-[#00373e]"
                htmlFor="tariff-waitlist-note"
              >
                {t("homeTariffWaitlistNoteLabel")}
              </label>
              <textarea
                id="tariff-waitlist-note"
                name="tariffWaitlistNote"
                rows={3}
                maxLength={3000}
                value={waitlistNote}
                onChange={(e) => setWaitlistNote(e.target.value)}
                placeholder={t("homeTariffWaitlistNotePlaceholder")}
                disabled={submitPending}
                className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent py-2 text-base text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
              />
            </div>
            <div className="flex flex-row flex-wrap items-center justify-end gap-4 pt-2">
              <Button
                type="button"
                variant="link"
                disabled={submitPending}
                onClick={onDismiss}
                className="-translate-y-0.5 h-auto min-h-0 shrink-0 p-0 text-base font-medium text-[#00373e] underline decoration-[#00373e] underline-offset-4 hover:text-[#0a4f58] hover:decoration-[#0a4f58]"
              >
                {t("homeTariffWaitlistClose")}
              </Button>
              <PrimaryButton
                type="submit"
                disabled={submitPending}
                className="!min-w-[140px] !text-[17px]"
              >
                {t("homeTariffWaitlistSubmit")}
              </PrimaryButton>
            </div>
          </form>
        </div>
      </div>
      <button
        type="button"
        className="resource-lightbox-close-in absolute right-3 top-3 z-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
        aria-label={closeLabel}
        onClick={onDismiss}
      >
        <svg
          aria-hidden
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      </button>
    </div>
  );
}

const ABOUT_CONSTELLATION_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-3.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-3.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const HERO_CONSTELLATION_2_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const HERO_CONSTELLATION_1_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const RESOURCES_CONSTELLATION_LEFT_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-4.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-4.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const RESOURCES_CONSTELLATION_RIGHT_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-5.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-5.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const FAQ_CONSTELLATION_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/constellation-6.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-6.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const FOOTER_CONSTELLATION_8_MASK =
  "block h-full w-full bg-[#efc01d] [-webkit-mask-image:url(/constellation-8.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/constellation-8.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const CONTACT_STARS_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-1.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-1.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

const SERVICES_STARS_2_MASK =
  "block h-full w-full bg-[#00373e] [-webkit-mask-image:url(/stars-2.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/stars-2.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";

/** Aligns bullet lists across the four `#services` pricing cards (mixed one-line / badge titles). */
const SERVICE_CARD_HEADING_BAND_CLASS =
  "flex min-h-[3rem] shrink-0 items-start sm:min-h-[3.5rem] lg:min-h-[3rem] xl:min-h-[4rem]";

const SERVICE_CARD_FEATURE_LIST_CLASS =
  "mt-1.5 -ml-[5px] w-full list-none space-y-[calc(0.375rem*1.15*1.15)] pl-0 text-[15px] leading-[20px] tracking-[0.5px] text-[#00373e] sm:space-y-[calc(0.5rem*1.15*1.15)] sm:text-[17px] sm:leading-[22px] [&>li]:relative [&>li]:pl-[18px] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.42em] [&>li]:before:size-[8px] [&>li]:before:rounded-[3px] [&>li]:before:bg-[#055c65] [&>li]:before:content-['']";

const SERVICE_CARD_FREE_PRICE_NOTE_CLASS =
  "max-w-[280px] text-center text-[13px] leading-snug tracking-[0.4px] text-gray-500 sm:text-[14px]";

/** Same layout band as `SERVICE_CARD_FREE_PRICE_NOTE_CLASS` text (two lines) when the note is omitted. */
const SERVICE_CARD_FREE_PRICE_NOTE_SPACER_CLASS = `${SERVICE_CARD_FREE_PRICE_NOTE_CLASS} min-h-[2lh] shrink-0`;

const HOME_REASON_CARD_KEYS = [
  ["homeTestimonial1", "homeTestimonial1Author"],
  ["homeTestimonial2", "homeTestimonial2Author"],
  ["homeTestimonial3", "homeTestimonial3Author"],
  ["homeTestimonial4", "homeTestimonial4Author"],
  ["homeTestimonial5", "homeTestimonial5Author"],
  ["homeTestimonial6", "homeTestimonial6Author"],
] as const;

const HOME_REASON_PAGE_COUNT = HOME_REASON_CARD_KEYS.length / 2;

/** Icon fills the hit area; tint uses ::after above the asset so hover/active is visible. */
const REASON_CAROUSEL_ARROW_BTN_CLASS =
  "relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center overflow-hidden rounded-full after:pointer-events-none after:absolute after:inset-0 after:z-[1] after:rounded-full after:bg-transparent after:transition-colors after:duration-200 after:ease-out after:content-[''] hover:after:bg-[#00373e]/14 active:after:bg-[#00373e]/28";

/** Next control: arrow reads on dark-ish area — lighten on press/hover instead of teal wash. */
const REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS =
  "relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center overflow-hidden rounded-full after:pointer-events-none after:absolute after:inset-0 after:z-[1] after:rounded-full after:bg-transparent after:transition-colors after:duration-200 after:ease-out after:content-[''] hover:after:bg-white/22 active:after:bg-white/38";

const HOME_REASON_CARD_SHELL_BASE =
  "flex min-h-0 w-full max-w-[250px] shrink-0 flex-col justify-between gap-4 rounded-[50px] p-8 sm:min-w-0 sm:max-w-none sm:w-full lg:rounded-[60px]";

/** Cycles: cream → dark → white (1-based “3rd card white”, then repeat). */
function homeReasonCardShellClass(cardIndex: number): string {
  switch (cardIndex % 3) {
    case 0:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-[#f9e6d0]`;
    case 1:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-[#00373e] text-white`;
    default:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-white`;
  }
}

function homeReasonCardBodyClass(cardIndex: number): string {
  return cardIndex % 3 === 1
    ? "text-xl leading-[26px] tracking-[0.5px]"
    : "text-xl leading-[26px] tracking-[0.5px] text-[#00373e]";
}

function homeReasonCardAuthorClass(cardIndex: number): string {
  return cardIndex % 3 === 1
    ? "text-xl tracking-[0.5px]"
    : "text-xl tracking-[0.5px] text-[#00373e]";
}

const HOME_REASONS_ROW_LAYOUT_CLASS =
  "w-full flex flex-col items-center gap-5 sm:grid sm:grid-cols-2 sm:grid-rows-[1fr] sm:items-stretch";

/** One carousel “page”: two full cards (fragment) so slide animations keep `> *` selectors. */
function HomeReasonCardsRow({ pageIndex }: { pageIndex: number }) {
  const { t } = useLocale();
  const reasonsOffset = pageIndex * 2;
  const cardKeys0 = HOME_REASON_CARD_KEYS[reasonsOffset];
  const cardKeys1 = HOME_REASON_CARD_KEYS[reasonsOffset + 1];
  if (!cardKeys0 || !cardKeys1) {
    throw new Error("Home reasons card index out of range");
  }
  const [reasonQuote0, reasonAuthor0] = cardKeys0;
  const [reasonQuote1, reasonAuthor1] = cardKeys1;

  return (
    <>
      <div className={`${homeReasonCardShellClass(reasonsOffset)} sm:h-full`}>
        <p className={homeReasonCardBodyClass(reasonsOffset)}>
          {t(reasonQuote0)}
        </p>
        <p className={homeReasonCardAuthorClass(reasonsOffset)}>
          {t(reasonAuthor0)}
        </p>
      </div>
      <div
        className={`${homeReasonCardShellClass(reasonsOffset + 1)} sm:h-full`}
      >
        <p className={homeReasonCardBodyClass(reasonsOffset + 1)}>
          {t(reasonQuote1)}
        </p>
        <p className={homeReasonCardAuthorClass(reasonsOffset + 1)}>
          {t(reasonAuthor1)}
        </p>
      </div>
    </>
  );
}

export default function HomePage() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const { session, isLoading: authLoading } = useAuth();
  const [isHeroCreatePending, setIsHeroCreatePending] = useState(false);
  const heroDecorRef = useRef<HTMLDivElement>(null);
  const [heroDecorVisible, setHeroDecorVisible] = useState(false);
  const aboutDecorRef = useRef<HTMLDivElement>(null);
  const [aboutDecorVisible, setAboutDecorVisible] = useState(false);
  const faqExplosionDecorRef = useRef<HTMLElement>(null);
  const [faqExplosionDecorVisible, setFaqExplosionDecorVisible] =
    useState(false);
  const resourcesTitleRef = useRef<HTMLDivElement>(null);
  const [resourcesTitleVisible, setResourcesTitleVisible] = useState(false);
  const coachingTitleRef = useRef<HTMLHeadingElement>(null);
  const [coachingTitleVisible, setCoachingTitleVisible] = useState(false);
  const servicesHeaderRef = useRef<HTMLDivElement>(null);
  const [servicesHeaderInView, setServicesHeaderInView] = useState(false);
  const communityDecorRef = useRef<HTMLElement>(null);
  const [communityDecorVisible, setCommunityDecorVisible] = useState(false);
  const footerDecorRef = useRef<HTMLDivElement>(null);
  const [footerDecorVisible, setFooterDecorVisible] = useState(false);
  const [resourceLightboxSrc, setResourceLightboxSrc] = useState<string | null>(
    null,
  );
  const [formContact, setFormContact] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [contactSubmitPending, setContactSubmitPending] = useState(false);
  const [tariffWaitlistPlan, setTariffWaitlistPlan] = useState<
    "day_pass" | "plus" | null
  >(null);
  const [waitlistContact, setWaitlistContact] = useState("");
  const [waitlistNote, setWaitlistNote] = useState("");
  const [waitlistSubmitPending, setWaitlistSubmitPending] = useState(false);
  const contactHeaderRef = useRef<HTMLDivElement>(null);
  const [contactHeaderInView, setContactHeaderInView] = useState(false);
  const [contactFieldPlaceholderShort, setContactFieldPlaceholderShort] =
    useState(false);
  const digitalNoticeRef = useRef<HTMLElement>(null);
  const [digitalNoticeVisible, setDigitalNoticeVisible] = useState(false);
  const reasonsIntroDecorRef = useRef<HTMLDivElement>(null);
  const [reasonsIntroDecorVisible, setReasonsIntroDecorVisible] =
    useState(false);
  const [reasonsPage, setReasonsPage] = useState(0);
  const [reasonsEnterAnim, setReasonsEnterAnim] = useState<
    "none" | "next" | "prev"
  >("none");
  const reasonsCardsRef = useRef<HTMLDivElement>(null);
  const reasonsMeasureRowsRef = useRef<HTMLDivElement>(null);
  const [reasonsRowMinHeight, setReasonsRowMinHeight] = useState(0);

  const recomputeReasonsRowMinHeight = useCallback(() => {
    const root = reasonsMeasureRowsRef.current;
    if (!root) return;
    const rows = root.querySelectorAll<HTMLElement>(
      "[data-home-reasons-measure-row]",
    );
    let max = 0;
    rows.forEach((row) => {
      max = Math.max(max, row.offsetHeight);
    });
    setReasonsRowMinHeight(max);
  }, []);

  useLayoutEffect(() => {
    recomputeReasonsRowMinHeight();
  }, [locale, recomputeReasonsRowMinHeight]);

  useEffect(() => {
    const el = reasonsCardsRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      recomputeReasonsRowMinHeight();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, [recomputeReasonsRowMinHeight]);

  const showPrevReasons = useCallback(() => {
    setReasonsEnterAnim("prev");
    setReasonsPage(
      (p) => (p - 1 + HOME_REASON_PAGE_COUNT) % HOME_REASON_PAGE_COUNT,
    );
  }, []);

  const showNextReasons = useCallback(() => {
    setReasonsEnterAnim("next");
    setReasonsPage((p) => (p + 1) % HOME_REASON_PAGE_COUNT);
  }, []);

  const closeResourceLightbox = useCallback(() => {
    setResourceLightboxSrc(null);
  }, []);

  const openResourceLightbox = useCallback((src: string) => {
    setResourceLightboxSrc(src);
  }, []);

  useEffect(() => {
    const el = heroDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setHeroDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = aboutDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setAboutDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -12% 0px", threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = faqExplosionDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setFaqExplosionDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -12% 0px", threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = resourcesTitleRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setResourcesTitleVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = coachingTitleRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setCoachingTitleVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = servicesHeaderRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setServicesHeaderInView(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = reasonsIntroDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setReasonsIntroDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = digitalNoticeRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setDigitalNoticeVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = communityDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setCommunityDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = footerDecorRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setFooterDecorVisible(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = contactHeaderRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setContactHeaderInView(true);
            io.disconnect();
            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setContactFieldPlaceholderShort(mq.matches);

    sync();
    mq.addEventListener("change", sync);

    return () => mq.removeEventListener("change", sync);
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

  const handleContactSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const contact = formContact.trim();
      const message = formMessage.trim();
      if (!contact || !message) return;
      setContactSubmitPending(true);
      try {
        await submitContactMessage({ contact, message, locale });
        toast.success(t("homeContactSubmitSuccess"));
        setFormContact("");
        setFormMessage("");
      } catch (err) {
        const description =
          err instanceof ApiRequestError
            ? err.message
            : err instanceof Error
              ? err.message
              : undefined;
        toast.error(t("homeContactSubmitError"), { description });
      } finally {
        setContactSubmitPending(false);
      }
    },
    [formContact, formMessage, locale, t],
  );

  const handleTariffWaitlistOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setTariffWaitlistPlan(null);
      setWaitlistContact("");
      setWaitlistNote("");
    }
  }, []);

  const dismissTariffWaitlist = useCallback(() => {
    handleTariffWaitlistOpenChange(false);
  }, [handleTariffWaitlistOpenChange]);

  const handleTariffWaitlistSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!tariffWaitlistPlan) return;
      const contact = waitlistContact.trim();
      if (!contact) return;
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
          err instanceof ApiRequestError
            ? err.message
            : err instanceof Error
              ? err.message
              : undefined;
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
      {/* Navigation */}
      <header className="relative z-50 mx-auto max-w-[1240px] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <div className="relative flex h-[91px] items-center justify-between gap-4">
          <nav className="hidden flex-1 items-center gap-8 lg:flex lg:gap-10">
            <NavLink href="#about">{t("homeNavAbout")}</NavLink>
            <NavLink href="#services">{t("homeNavServices")}</NavLink>
            <NavLink href="#examples">{t("homeNavExamples")}</NavLink>
          </nav>
          <div className="flex w-full min-w-0 items-center justify-between lg:hidden">
            <HomeMobileNav />
            <p
              className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 truncate text-center text-[28px] font-bold tracking-[0.5px] text-[#00373e] ${
                authLoading
                  ? "max-w-[calc(100%-4rem)]"
                  : "max-w-[calc(100%-4rem)] sm:max-w-[calc(100%-11.5rem)]"
              }`}
            >
              Mappy Stars
            </p>
            {!authLoading ? (
              <div className="hidden shrink-0 items-center gap-1 sm:flex">
                <HeaderLocaleMenu variant="icon" />
                <HeaderAuthControl variant="icon" />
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
                <HeaderAuthControl />
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] space-y-20 px-4 pb-[max(6rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-24 lg:space-y-28 lg:px-8 lg:pb-32">
        {/* Hero */}
        <section
          id="home"
          className="relative overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[70px]"
        >
          <div
            ref={heroDecorRef}
            className="relative z-10 grid min-h-[min(520px,88dvh)] grid-cols-1 items-center gap-8 px-5 py-10 sm:min-h-[520px] sm:gap-10 sm:px-8 sm:py-14 lg:min-h-[668px] lg:grid-cols-2 lg:gap-12 lg:px-14 xl:px-16"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute left-3 top-4 z-20 h-12 w-12 max-[410px]:h-[2.1rem] max-[410px]:w-[2.1rem] sm:left-5 sm:top-4 sm:h-14 sm:w-14 lg:left-8 lg:top-4 lg:h-20 lg:w-20 xl:left-16 xl:h-[88px] xl:w-[88px]"
            >
              {heroDecorVisible ? (
                <div className="hero-constellation-float-y h-full w-full">
                  <div
                    className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_2_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute left-[calc(50%-50px)] top-[calc(58%+175px)] z-20 hidden h-16 w-16 -translate-x-1/2 -translate-y-1/2 lg:block lg:h-20 lg:w-20 xl:h-[88px] xl:w-[88px]"
            >
              {heroDecorVisible ? (
                <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                  <div
                    className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${HERO_CONSTELLATION_1_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <h1 className="max-w-[640px] overflow-visible whitespace-pre-line text-balance text-4xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-5xl lg:max-w-none lg:text-[56px] lg:leading-[1.08] xl:text-[64px]">
                <>
                  {t("homeHeroTitleLead")}
                  <HeroHandUnderline strokeReady={heroDecorVisible}>
                    {t("homeHeroTitleEmphasis")}
                  </HeroHandUnderline>
                </>
              </h1>
              <p className="mt-6 max-w-[564px] text-pretty text-lg leading-normal tracking-[0.5px] text-[#00373e] lg:mt-8 lg:text-xl xl:text-2xl">
                {t("homeHeroSubtitle")}
              </p>
              <div className="mt-8 lg:mt-10">
                <div className="relative inline-block shrink-0">
                  <PrimaryButton
                    disabled={isHeroCreatePending}
                    onClick={() => {
                      void handleHeroCreateProject();
                    }}
                  >
                    {t("homeHeroCta")}
                  </PrimaryButton>
                  <div
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-full z-10 ml-2 -translate-y-1/2 translate-x-[30px] sm:ml-3 lg:hidden h-12 w-12 max-[410px]:h-[2.1rem] max-[410px]:w-[2.1rem] sm:h-14 sm:w-14"
                  >
                    {heroDecorVisible ? (
                      <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                        <div
                          className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${HERO_CONSTELLATION_1_MASK}`}
                        />
                      </div>
                    ) : (
                      <div className="h-full w-full" />
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <img
                alt={t("homeHeroPosterAlt")}
                className={`block h-auto w-full max-w-[280px] object-contain sm:max-w-[320px] lg:max-w-[min(420px,100%)] ${heroDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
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
          ref={aboutDecorRef}
          className="scroll-mt-28 grid gap-12 overflow-x-clip lg:grid-cols-2 lg:items-center lg:gap-16"
        >
          <div className="relative mx-auto aspect-[550/564] w-full max-w-[550px] overflow-hidden rounded-[50px] bg-[#00373e] lg:rounded-[60px]">
            <div className="absolute bottom-0 left-1/2 h-[87.5%] -translate-x-1/2">
              <div
                className={`flex h-full items-end justify-center ${aboutDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
              >
                <img
                  alt=""
                  className="max-h-full w-auto max-w-none object-contain object-bottom"
                  src="/happy-moment.webp"
                  decoding="async"
                />
              </div>
            </div>
          </div>
          <div
            id="therapists"
            className="mx-auto max-w-xl scroll-mt-24 space-y-6 text-center lg:mx-0 lg:text-left"
          >
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeAboutEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeAboutTitle")}
            </h2>
            <div className="relative">
              <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
                {t("homeAboutBodyBefore")}
                <HeroHandUnderline compact strokeReady={aboutDecorVisible}>
                  {t("homeAboutBodyEmphasis")}
                </HeroHandUnderline>
                {t("homeAboutBodyAfter")}
              </p>
              <div
                aria-hidden
                className={`pointer-events-none absolute right-0 top-full z-10 mt-3 h-10 w-10 max-sm:right-1 transition-opacity duration-300 sm:h-14 sm:w-14 lg:mt-4 lg:h-16 lg:w-16 ${aboutDecorVisible ? "opacity-100" : "opacity-0"}`}
              >
                {aboutDecorVisible ? (
                  <div className="hero-constellation-float-y h-full w-full">
                    <div
                      className={`hero-constellation-pop-tl ${ABOUT_CONSTELLATION_MASK}`}
                    />
                  </div>
                ) : (
                  <div className="h-full w-full" />
                )}
              </div>
            </div>
            <PrimaryButton
              className="mt-2 mx-auto lg:mx-0"
              disabled={isHeroCreatePending}
              onClick={() => {
                void handleHeroCreateProject();
              }}
            >
              {t("homeAboutCta")}
            </PrimaryButton>
          </div>
        </section>

        {/* Digital-only notice (export quality; no print service) */}
        <section
          ref={digitalNoticeRef}
          className="rounded-[50px] bg-white py-8 sm:py-10 lg:rounded-[60px]"
        >
          <p className="mx-auto w-full max-w-full px-4 text-center text-pretty text-[20px] font-medium leading-snug tracking-[0.5px] text-[#00373e] sm:max-w-4xl sm:text-[26px] lg:text-[30px] xl:w-max xl:max-w-none xl:whitespace-nowrap">
            {t("homePartnersTitleBefore")}
            <HeroHandUnderline
              compact
              strokeReady={digitalNoticeVisible}
              strokeBottomOffsetPx={5}
            >
              {t("homePartnersTitleEmphasis")}
            </HeroHandUnderline>
            {t("homePartnersTitleAfter")}
          </p>
        </section>

        {/* Testimonials */}
        <section className="grid gap-12 overflow-x-clip lg:grid-cols-2 lg:gap-16">
          <div
            ref={reasonsIntroDecorRef}
            className="relative flex w-full min-w-0 flex-col gap-6 lg:max-w-xl"
          >
            <p className="relative z-10 text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeTestimonialsEyebrow")}
            </p>
            <h2 className="relative z-10 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeTestimonialsTitle")}
            </h2>
            <p className="relative z-10 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              {t("homeTestimonialsIntro")}
            </p>
            <div className="relative z-10 mt-auto flex gap-4 pt-8">
              <button
                type="button"
                className={REASON_CAROUSEL_ARROW_BTN_CLASS}
                aria-label={t("homeAriaCarouselPrev")}
                aria-controls="home-reasons-cards"
                onClick={showPrevReasons}
              >
                <div className="relative z-0 h-[54px] w-[54px] rotate-180 scale-y-[-1]">
                  <img
                    alt=""
                    className="h-full w-full"
                    src={ASSETS.arrowLeft}
                  />
                </div>
              </button>
              <button
                type="button"
                className={REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS}
                aria-label={t("homeAriaCarouselNext")}
                aria-controls="home-reasons-cards"
                onClick={showNextReasons}
              >
                <img
                  alt=""
                  className="relative z-0 h-full w-full"
                  src={ASSETS.arrowRight}
                />
              </button>
            </div>
            <div
              aria-hidden
              className={`pointer-events-none absolute bottom-4 right-3 z-0 h-12 w-12 rotate-180 transition-opacity duration-300 max-sm:bottom-3 max-sm:right-2 sm:bottom-[30px] sm:right-[30px] sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px] ${reasonsIntroDecorVisible ? "opacity-100" : "opacity-0"}`}
            >
              {reasonsIntroDecorVisible ? (
                <div className="hero-constellation-float-y h-full w-full">
                  <div
                    className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_2_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
          </div>
          <div
            id="home-reasons-cards"
            ref={reasonsCardsRef}
            className="relative min-w-0 overflow-hidden"
            aria-live="polite"
          >
            <div
              ref={reasonsMeasureRowsRef}
              aria-hidden
              className="pointer-events-none invisible absolute -left-[9999px] top-0 w-full"
            >
              {Array.from(
                { length: HOME_REASON_PAGE_COUNT },
                (_, pageIndex) => (
                  <div
                    key={pageIndex}
                    data-home-reasons-measure-row
                    className={HOME_REASONS_ROW_LAYOUT_CLASS}
                  >
                    <HomeReasonCardsRow pageIndex={pageIndex} />
                  </div>
                ),
              )}
            </div>
            <div
              className="flex min-h-0 flex-col"
              style={
                reasonsRowMinHeight > 0
                  ? { minHeight: reasonsRowMinHeight }
                  : undefined
              }
            >
              <div
                key={reasonsPage}
                className={`${HOME_REASONS_ROW_LAYOUT_CLASS} min-h-0 flex-1 ${
                  reasonsEnterAnim === "next"
                    ? "home-reasons-slide-next"
                    : reasonsEnterAnim === "prev"
                      ? "home-reasons-slide-prev"
                      : ""
                }`}
              >
                <HomeReasonCardsRow pageIndex={reasonsPage} />
              </div>
            </div>
          </div>
        </section>

        {/* Resources */}
        <section
          id="resources"
          className="relative scroll-mt-28 overflow-x-clip"
        >
          <article className="relative z-10 mb-10 overflow-hidden rounded-[50px] bg-white lg:flex lg:min-h-[455px] lg:rounded-[60px] lg:mb-12">
            <div className="flex w-full min-w-0 flex-col justify-center gap-6 p-8 lg:shrink-0 lg:basis-1/2 lg:p-12">
              <h3
                ref={coachingTitleRef}
                className="text-[26px] font-semibold tracking-[0.5px] text-[#00373e] lg:text-[34px]"
              >
                {t("homeSvcCoachingTitleBefore")}
                <HeroHandUnderline
                  compact
                  strokeBottomOffsetPx={4}
                  strokeReady={coachingTitleVisible}
                >
                  {t("homeSvcCoachingTitleEmphasis")}
                </HeroHandUnderline>
                {t("homeSvcCoachingTitleAfter")}
              </h3>
              <div className="w-full max-w-full space-y-4 text-[17px] leading-[22px] tracking-[0.5px] text-[#00373e] lg:max-w-[617px]">
                <p>{t("homeSvcCoachingP1")}</p>
                <p>{t("homeSvcCoachingP2")}</p>
              </div>
              <PrimaryButton
                className="mt-2 w-fit !text-[17px]"
                disabled={isHeroCreatePending}
                onClick={() => {
                  void handleHeroCreateProject();
                }}
              >
                {t("homeAboutCta")}
              </PrimaryButton>
            </div>
            <div className="relative w-full min-w-0 overflow-hidden bg-white lg:min-h-[455px] lg:shrink-0 lg:basis-1/2">
              <div className="flex w-full items-center justify-center p-[30px] max-lg:relative lg:absolute lg:inset-0">
                <video
                  aria-hidden
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="h-auto w-full min-w-0 overflow-hidden object-contain rounded-[32px] max-lg:max-h-none lg:max-h-full lg:rounded-[40px]"
                >
                  <source src="/video-1.mp4" type="video/mp4" />
                </video>
              </div>
            </div>
          </article>
          <div
            id="examples"
            className="relative z-10 scroll-mt-28 space-y-10 overflow-x-clip pt-[30px]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute left-2 z-0 block h-14 w-14 max-[1024px]:top-14 max-[1024px]:-translate-y-[75px] max-[1024px]:origin-top-left max-[1024px]:scale-[0.8] sm:max-[1024px]:top-20 sm:left-4 sm:h-16 sm:w-16 min-[1025px]:top-4 min-[1025px]:translate-y-[125px] min-[1025px]:sm:top-6 lg:left-0 lg:top-8 xl:left-2 xl:h-[88px] xl:w-[88px]"
            >
              {resourcesTitleVisible ? (
                <div className="hero-constellation-float-y h-full w-full">
                  <div
                    className={`hero-constellation-pop-tl ${RESOURCES_CONSTELLATION_LEFT_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute right-2 top-14 z-0 block h-14 w-14 -translate-y-[75px] max-[1024px]:origin-top-right max-[1024px]:scale-[0.8] sm:right-4 sm:top-20 sm:h-16 sm:w-16 lg:right-0 lg:top-24 xl:right-2 xl:h-[88px] xl:w-[88px]"
            >
              {resourcesTitleVisible ? (
                <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                  <div
                    className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${RESOURCES_CONSTELLATION_RIGHT_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div
              ref={resourcesTitleRef}
              className="relative z-10 mx-auto max-w-3xl text-center"
            >
              <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
                {t("homeResourcesEyebrow")}
              </p>
              <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
                {t("homeResourcesTitleBefore")}
                <HeroHandUnderline
                  strokeBottomOffsetPx={-5}
                  strokeReady={resourcesTitleVisible}
                >
                  {t("homeResourcesTitleEmphasis")}
                </HeroHandUnderline>
                {t("homeResourcesTitleAfter")}
              </h2>
              <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
                {t("homeResourcesIntro")}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResArticlesTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResArticlesDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[0]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResMeditationTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResMeditationDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[1]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResWebinarsTitle")}
                </h3>
                <p className="mt-4 flex-1 whitespace-pre-line text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResWebinarsDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[2]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResMinimalTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResMinimalDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[3]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResFocusTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResFocusDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[4]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResKeepsakeTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResKeepsakeDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[5]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResAtlasTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResAtlasDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[6]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResMonogramTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResMonogramDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[7]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
              <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeResHorizonTitle")}
                </h3>
                <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                  {t("homeResHorizonDesc")}
                </p>
                <ResourceExampleThumb
                  openLabel={t("homeAriaOpenExamplePreview")}
                  src={RESOURCE_EXAMPLE_IMAGES[8]}
                  onOpen={openResourceLightbox}
                />
                <div className="mt-8 flex justify-center">
                  <AccentButton onClick={() => {}} bg="#efc01d">
                    {t("homeBtnUse")}
                  </AccentButton>
                </div>
              </article>
            </div>
            <div className="-mb-[35px] flex justify-center pt-4">
              <button
                type="button"
                onClick={() => {}}
                className="inline-flex h-[54px] min-w-[180px] cursor-pointer items-center justify-center rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.06]"
              >
                {t("homeResourcesMoreBtn")}
              </button>
            </div>
          </div>
        </section>

        {/* Community */}
        <section
          ref={communityDecorRef}
          className="grid grid-cols-1 overflow-hidden rounded-[50px] bg-white lg:min-h-[587px] lg:grid-cols-2 lg:rounded-[59px]"
        >
          <div className="flex flex-col justify-center gap-6 p-8 lg:p-12 xl:p-16">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeCommunityEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeCommunityTitleBefore")}
              <HeroHandUnderline strokeReady={communityDecorVisible}>
                {t("homeCommunityTitleEmphasis")}
              </HeroHandUnderline>
              {t("homeCommunityTitleAfter")}
            </h2>
            <p className="w-full max-w-full text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:max-w-[476px] lg:text-[22px]">
              {t("homeCommunityBody")}
            </p>
            <PrimaryButton
              ariaLabel={t("homeBtnJoinCommunity")}
              className="mt-2 w-fit max-sm:text-[17px]"
              href={COMMUNITY_TELEGRAM_URL}
              external
            >
              <span className="max-[440px]:hidden">
                {t("homeBtnJoinCommunity")}
              </span>
              <span className="hidden max-[440px]:inline">Следить</span>
              <img
                alt=""
                src="/telegram.svg"
                width={24}
                height={24}
                decoding="async"
                className="size-6 shrink-0 brightness-0 invert"
              />
            </PrimaryButton>
          </div>
          <div className="relative min-h-[280px] lg:min-h-0">
            <CommunityLottie className="h-full w-full lg:absolute lg:inset-0" />
          </div>
        </section>

        {/* Services */}
        <section
          id="services"
          className="relative scroll-mt-28 overflow-x-clip"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute left-2 top-4 z-0 h-[calc(3.5rem*0.7)] w-[calc(3.5rem*0.7)] max-[1024px]:-translate-y-[55px] sm:left-4 sm:top-6 sm:h-[calc(4rem*0.7)] sm:w-[calc(4rem*0.7)] lg:left-4 lg:top-8 lg:h-14 lg:w-14 xl:left-6 xl:top-10 xl:h-[calc(88px*0.7)] xl:w-[calc(88px*0.7)]"
          >
            {servicesHeaderInView ? (
              <div className="hero-constellation-float-y h-full w-full">
                <div
                  className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_1_MASK}`}
                />
              </div>
            ) : (
              <div className="h-full w-full" />
            )}
          </div>
          <div className="relative z-10 space-y-10">
            <div
              aria-hidden
              className="pointer-events-none absolute right-2 top-2 z-0 h-12 w-12 max-[1024px]:-translate-y-[55px] sm:right-4 sm:top-4 sm:h-14 sm:w-14 lg:right-4 lg:top-6 lg:h-16 lg:w-16 xl:right-6 xl:top-8 xl:h-[72px] xl:w-[72px]"
            >
              {servicesHeaderInView ? (
                <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                  <div
                    className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${SERVICES_STARS_2_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div
              ref={servicesHeaderRef}
              className="mx-auto max-w-3xl text-center"
            >
              <p className="text-[12px] font-medium uppercase tracking-[0.5px] text-[#00373e]">
                {t("homeServicesEyebrow")}
              </p>
              <h2 className="mt-4 text-balance text-[28px] font-bold leading-tight tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                {t("homeServicesTitle")}
              </h2>
              <p className="mt-4 text-[15px] leading-[29px] tracking-[0.5px] text-[#00373e] lg:text-[19px] lg:leading-[29px]">
                {t("homeServicesIntro")}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-1">
              <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-white py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                    <h3 className="max-w-[14ch] text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:max-w-[360px] sm:text-[23px] lg:max-w-[12ch] lg:text-[22px] xl:max-w-[360px] xl:text-[31px]">
                      {t("homeSvcMindTitle")}
                    </h3>
                  </div>
                  <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                    <li>{t("homeSvcFreeList1")}</li>
                    <li>{t("homeSvcFreeList2")}</li>
                    <li>{t("homeSvcFreeList3")}</li>
                  </ul>
                </div>
                <div className="mt-auto flex flex-col items-center gap-2 pt-6 text-center sm:pt-8">
                  <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                    {t("homeSvcPriceFree")}
                  </p>
                  <div
                    className={SERVICE_CARD_FREE_PRICE_NOTE_SPACER_CLASS}
                    aria-hidden
                  />
                  <PrimaryButton className="-mt-[10px] !text-[17px]">
                    {t("homeBtnChoose")}
                  </PrimaryButton>
                </div>
              </article>

              <article className="relative z-20 flex min-h-[380px] flex-col overflow-visible rounded-[50px] bg-[#f9e6d0] sm:min-h-[420px] lg:min-h-[455px] lg:origin-center lg:scale-105 lg:rounded-[60px] xl:scale-110">
                <div className="flex min-h-0 flex-1 flex-col justify-between px-[32px] pt-8 pb-1 lg:px-[30px] lg:pt-8 lg:pb-1 xl:px-[30px] xl:pt-10 xl:pb-3">
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                      <h3 className="inline-flex max-w-full flex-row flex-nowrap items-center gap-2 text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:max-w-[300px] sm:gap-2.5 sm:text-[23px] lg:text-[22px] xl:max-w-[300px] xl:gap-3 xl:text-[31px]">
                        <span className="shrink-0 leading-tight">
                          {t("homeSvcTherapyTitle")}
                        </span>
                        <span className="inline-flex w-fit shrink-0 items-center rounded-full bg-[#00373e]/12 px-2.5 py-1 text-[0.498em] font-semibold leading-none tracking-[0.35px] text-[#00373e] sm:px-3 sm:py-1.5">
                          {t("homeSvcTherapyBadge")}
                        </span>
                      </h3>
                    </div>
                    <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                      <li>{t("homeSvcGroupsList1")}</li>
                      <li>{t("homeSvcGroupsList2")}</li>
                      <li>{t("homeSvcGroupsList3")}</li>
                    </ul>
                  </div>
                  <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
                    <p
                      className={`${SERVICE_CARD_FREE_PRICE_NOTE_CLASS} mt-[20px]`}
                    >
                      {t("homeSvcPriceFreeNote")}
                    </p>
                    <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                      {t("homeSvcPriceFree")}
                    </p>
                    <div className="flex flex-col items-center gap-2 pt-1">
                      <span className="relative mb-[10px] mt-[30px] inline-flex overflow-visible">
                        <PrimaryButton className="relative z-0 !text-[17px]">
                          {t("homeBtnChoose")}
                        </PrimaryButton>
                        <img
                          alt=""
                          className="home-service-pencil-line-in pointer-events-none absolute left-1/2 top-1/2 z-10 h-auto w-[min(242px,calc(100vw-2.5rem))] max-w-[calc(100vw-2.5rem)] select-none"
                          decoding="async"
                          height={121}
                          src={ASSETS.aroundLine}
                          width={242}
                        />
                      </span>
                      <div className="text-center text-[16px] font-semibold tracking-[0.5px] sm:text-[18px] lg:text-[17px] xl:text-[20px]">
                        <span className="inline-flex shrink-0 items-center rounded-full bg-[#fe5a14]/12 px-2 py-[6px] text-[0.65em] font-semibold leading-none tracking-[0.35px] text-[#fe5a14] sm:px-2.5 xl:px-3">
                          {t("homeSvcBestValueBadge")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-white py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                    <h3 className="text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:text-[23px] lg:text-[22px] xl:text-[31px]">
                      {t("homeSvcGroupsTitle")}
                    </h3>
                  </div>
                  <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                    <li>{t("homeSvcGroupsList1")}</li>
                    <li>{t("homeSvcGroupsList2")}</li>
                    <li>{t("homeSvcGroupsList3")}</li>
                  </ul>
                </div>
                <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
                  <p className="flex flex-col items-center gap-1 leading-none">
                    <span className="text-[34px] font-semibold tracking-[0.5px] text-[#00373e]">
                      {t("homeSvcPriceDayPassAmount")}
                    </span>
                    <span className="mb-[24px] text-[17px] font-medium leading-snug tracking-[0.5px] text-[#00373e]">
                      {t("homeSvcPriceDayPassPeriod")}
                    </span>
                  </p>
                  <PrimaryButton
                    className="-mt-[10px] !text-[17px]"
                    onClick={() => {
                      setTariffWaitlistPlan("day_pass");
                    }}
                  >
                    {t("homeBtnChoose")}
                  </PrimaryButton>
                </div>
              </article>

              <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-[#f9e6d0] py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                    <h3 className="inline-flex max-w-full flex-row flex-nowrap items-center gap-2 text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:gap-2.5 sm:text-[23px] lg:text-[22px] xl:gap-3 xl:text-[31px]">
                      <span className="shrink-0">
                        {t("homeSvcProgramsPlus")}
                      </span>
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#00373e]/12 px-2.5 py-1 text-[0.65em] font-semibold leading-none tracking-[0.35px] text-[#00373e] sm:px-3 sm:py-1.5">
                        {t("homeSvcProgramsBadge")}
                      </span>
                    </h3>
                  </div>
                  <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                    <li>{t("homeSvcGroupsList1")}</li>
                    <li>{t("homeSvcGroupsList2")}</li>
                    <li>{t("homeSvcGroupsList3")}</li>
                  </ul>
                </div>
                <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
                  <p className="flex flex-col items-center gap-1 leading-none">
                    <span className="text-[34px] font-semibold tracking-[0.5px] text-[#00373e]">
                      {t("homeSvcPricePlusAmount")}
                    </span>
                    <span className="mb-[24px] text-[17px] font-medium leading-snug tracking-[0.5px] text-[#00373e]">
                      {t("homeSvcPricePlusPeriod")}
                    </span>
                  </p>
                  <PrimaryButton
                    className="-mt-[10px] !text-[17px]"
                    onClick={() => {
                      setTariffWaitlistPlan("plus");
                    }}
                  >
                    {t("homeBtnChoose")}
                  </PrimaryButton>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          ref={faqExplosionDecorRef}
          className="scroll-mt-28 grid gap-12 overflow-x-clip lg:grid-cols-2 lg:gap-16"
        >
          <div className="space-y-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeFaqEyebrow")}
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              {t("homeFaqTitle")}
            </h2>
            <div className="relative max-w-[476px]">
              <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
                <HeroHandUnderline
                  compact
                  strokeReady={faqExplosionDecorVisible}
                >
                  {t("homeFaqIntroEmphasis")}
                </HeroHandUnderline>
                {t("homeFaqIntroRest")}
              </p>
              <div
                aria-hidden
                className={`pointer-events-none absolute right-0 top-full z-10 mt-3 h-12 w-12 translate-x-6 -translate-y-10 transition-opacity duration-300 max-sm:right-2 max-sm:mt-1 max-sm:translate-x-[-8px] max-sm:-translate-y-[264px] sm:translate-x-10 sm:-translate-y-12 md:translate-x-[80px] md:-translate-y-[80px] sm:h-14 sm:w-14 lg:mt-4 lg:h-16 lg:w-16 ${faqExplosionDecorVisible ? "opacity-100" : "opacity-0"}`}
              >
                {faqExplosionDecorVisible ? (
                  <div className="faq-constellation-sway-x h-full w-full">
                    <div className="h-full w-full origin-center rotate-30">
                      <div className="faq-constellation-float-y h-full w-full">
                        <div
                          className={`hero-constellation-pop-tl ${FAQ_CONSTELLATION_MASK}`}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full w-full" />
                )}
              </div>
            </div>
            <div className="relative mt-8 overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[60px]">
              <div className="absolute bottom-0 left-0 right-0 h-[65%] rounded-[60px] bg-[#f9e6d0]" />
              <div className="relative flex h-[380px] flex-col px-8 pb-0 pt-8 sm:h-[440px] lg:h-[512px]">
                <div
                  className={`flex min-h-0 flex-1 flex-col items-center justify-end ${faqExplosionDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
                >
                  <img
                    alt=""
                    className="h-auto max-h-full w-full max-w-[380px] object-contain object-bottom"
                    src="/stars-explosion.png"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-4 pt-0 lg:pt-[50px]">
            {(
              [
                ["homeFaqQ1", "homeFaqA1"],
                ["homeFaqQ2", "homeFaqA2"],
                ["homeFaqQ3", "homeFaqA3"],
                ["homeFaqQ4", "homeFaqA4"],
                ["homeFaqQ5", "homeFaqA5"],
                ["homeFaqQ6", "homeFaqA6"],
                ["homeFaqQ7", "homeFaqA7"],
              ] as const
            ).map(([questionKey, answerKey]) => (
              <details
                key={questionKey}
                className="group rounded-[30px] bg-white px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl text-lg font-medium tracking-[0.5px] text-[#00373e]">
                  <span>{t(questionKey)}</span>
                  <img
                    alt=""
                    className="h-[42px] w-[42px] shrink-0"
                    src={ASSETS.group1}
                  />
                </summary>
                <p className="mt-3 text-base leading-relaxed text-[#00373e]/80">
                  {t(answerKey)}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section
          id="contact"
          className="relative scroll-mt-28 space-y-10 overflow-x-clip"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute right-2 top-3 z-10 h-12 w-12 sm:right-6 sm:top-6 sm:h-16 sm:w-16 lg:right-8 lg:top-8 lg:h-20 lg:w-20 xl:h-[88px] xl:w-[88px]"
          >
            {contactHeaderInView ? (
              <div className="h-full w-full max-lg:origin-top-right max-lg:-translate-y-[30px] max-lg:scale-[0.8]">
                <div className="hero-constellation-float-y h-full w-full">
                  <div
                    className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_1_MASK}`}
                  />
                </div>
              </div>
            ) : (
              <div className="h-full w-full" />
            )}
          </div>

          <div ref={contactHeaderRef} className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              {t("homeContactEyebrow")}
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              {t("homeContactTitle")}
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              <HeroHandUnderline compact strokeReady={contactHeaderInView}>
                {t("homeContactIntroEmphasis")}
              </HeroHandUnderline>
              {t("homeContactIntroRest")}
            </p>
          </div>

          <div className="relative mt-16 sm:mt-20 lg:mt-24">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-8 left-1 z-10 h-[52px] w-[52px] -translate-y-12 rotate-[30deg] sm:-top-12 sm:left-0 sm:h-[72px] sm:w-[72px] sm:-translate-y-[80px] lg:-top-14 lg:h-[84px] lg:w-[84px]"
            >
              {contactHeaderInView ? (
                <div className="h-full w-full max-lg:origin-top-left max-lg:translate-x-[20px] max-lg:translate-y-[30px] max-lg:scale-[0.8]">
                  <div className="hero-constellation-float-y h-full w-full">
                    <div
                      className={`hero-constellation-pop-tl ${CONTACT_STARS_MASK}`}
                    />
                  </div>
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div className="grid gap-10 rounded-[50px] bg-white p-6 sm:p-8 lg:grid-cols-2 lg:gap-16 lg:rounded-[50px] lg:p-12">
              <div className="space-y-8">
                <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeContactDetailsHeading")}
                </h3>
                <div className="space-y-4 text-xl tracking-[0.5px] text-[#00373e]">
                  <p>
                    <span className="font-bold">{t("homeLabelEmail")}</span>
                    {": "}
                    <a
                      className="hover:underline"
                      href={`mailto:${t("homeContactEmailValue")}`}
                    >
                      {t("homeContactEmailValue")}
                    </a>
                  </p>
                  <p>
                    <span className="font-bold">{t("homeFooterTelegram")}</span>
                    {": "}
                    <a
                      className="hover:underline"
                      href={COMMUNITY_TELEGRAM_URL}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {t("homeContactTelegramDisplay")}
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 pt-2">
                  <a
                    className="block transition-opacity hover:opacity-80"
                    href={`mailto:${t("homeContactEmailValue")}`}
                  >
                    <img
                      alt=""
                      className="h-9 w-9"
                      height={36}
                      src="/gmail.svg"
                      width={36}
                    />
                  </a>
                  <a
                    className="block transition-opacity hover:opacity-80"
                    href={COMMUNITY_TELEGRAM_URL}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <img
                      alt=""
                      className="h-9 w-9"
                      height={36}
                      src="/telegram.svg"
                      width={36}
                    />
                  </a>
                </div>
                <p className="text-xl leading-relaxed tracking-[0.5px] text-[#00373e]">
                  {t("homeContactHours")}
                </p>
              </div>

              <div
                className="rounded-[50px] p-[40px]"
                style={{ backgroundColor: FORM_BG }}
              >
                <h3 className="mb-8 text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                  {t("homeFormHeading")}
                </h3>
                <form className="space-y-6" onSubmit={handleContactSubmit}>
                  <div>
                    <label
                      className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]"
                      htmlFor="contact-field"
                    >
                      {t("homeFormContactLabel")}
                    </label>
                    <div>
                      <input
                        id="contact-field"
                        name="contact"
                        type="text"
                        required
                        maxLength={100}
                        autoComplete="on"
                        value={formContact}
                        onChange={(e) => setFormContact(e.target.value)}
                        placeholder={
                          contactFieldPlaceholderShort
                            ? t("homePlaceholderContactShort")
                            : t("homePlaceholderContact")
                        }
                        disabled={contactSubmitPending}
                        className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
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
                    <div>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        required
                        maxLength={3000}
                        value={formMessage}
                        onChange={(e) => setFormMessage(e.target.value)}
                        placeholder={t("homePlaceholderMessage")}
                        disabled={contactSubmitPending}
                        className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                    <p className="mt-2 text-sm tracking-[0.5px] text-[#00373e]/60">
                      {t("homeFormMessageHint")}
                    </p>
                  </div>
                  <div className="pt-2">
                    <PrimaryButton
                      className="w-full max-w-none lg:w-full"
                      disabled={contactSubmitPending}
                      type="submit"
                    >
                      {t("homeBtnSend")}
                    </PrimaryButton>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col gap-8 overflow-x-clip lg:flex-row lg:items-stretch lg:gap-6">
          <div className="flex flex-1 flex-col justify-between rounded-[50px] bg-white p-6 sm:p-8 lg:max-w-[570px] lg:p-10">
            <div>
              <p className="text-[32px] font-bold capitalize tracking-[0.5px] text-[#00373e] sm:text-[36px] lg:text-[40px]">
                Mappy Stars
              </p>
              <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:gap-x-12">
                <div className="flex flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
                  <a className="hover:underline" href="#about">
                    {t("homeFooterAbout")}
                  </a>
                  <a className="hover:underline" href="#services">
                    {t("homeFooterServices")}
                  </a>
                  <a className="hover:underline" href="#examples">
                    {t("homeNavExamples")}
                  </a>
                  <a className="hover:underline" href="#faq">
                    {t("homeFooterQuestions")}
                  </a>
                  <a className="hover:underline" href="#contact">
                    {t("homeFooterContact")}
                  </a>
                </div>
                <div className="flex flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
                  <a
                    className="hover:underline"
                    href={COMMUNITY_TELEGRAM_URL}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {t("homeFooterTelegram")}
                  </a>
                  <Link className="hover:underline" href="/terms">
                    {t("homeFooterTerms")}
                  </Link>
                  <Link className="hover:underline" href="/privacy">
                    {t("homeFooterPrivacy")}
                  </Link>
                </div>
              </div>
            </div>
            <p className="mt-12 text-lg text-[#b8b8b8]">
              {t("homeCopyright").replace(
                "{{year}}",
                String(new Date().getFullYear()),
              )}
            </p>
          </div>

          <div
            ref={footerDecorRef}
            className="relative flex flex-1 overflow-hidden rounded-[50px] bg-[#00373e] p-6 sm:p-8 lg:min-h-[460px] lg:max-w-[620px] lg:p-12"
          >
            <div className="relative z-10 flex max-w-[260px] flex-col justify-center sm:max-w-[280px]">
              <p className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
                {t("homeFooterCtaTitle")}
              </p>
              <button
                type="button"
                disabled={isHeroCreatePending}
                onClick={() => {
                  void handleHeroCreateProject();
                }}
                className="relative mt-10 inline-flex h-[54px] w-fit min-w-[160px] shrink-0 cursor-pointer items-center justify-center self-start rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t("homeHeroCta")}
              </button>
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-2 -right-2 h-[140px] w-[120px] max-lg:hidden max-sm:translate-x-0 sm:-bottom-4 sm:-right-4 sm:h-[179px] sm:w-[157px] sm:-translate-x-[50px] lg:right-0 lg:top-8 lg:h-[171px] lg:w-[160px]"
            >
              {footerDecorVisible ? (
                <div className="hero-constellation-float-y h-full w-full">
                  <div className="hero-constellation-pop-plain h-full w-full">
                    <img
                      alt=""
                      className="h-full w-full object-contain"
                      src="/constellation-7.svg"
                    />
                  </div>
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-4 right-2 z-0 h-16 w-16 max-lg:origin-bottom-right max-lg:scale-[0.7] -translate-x-2 -translate-y-4 sm:bottom-7 sm:right-6 sm:h-24 sm:w-24 sm:-translate-x-5 sm:-translate-y-[30px] lg:bottom-14 lg:right-10 lg:h-[100px] lg:w-[100px]"
            >
              {footerDecorVisible ? (
                <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                  <div
                    className={`hero-constellation-pop-plain hero-constellation-pop-plain--late h-full w-full ${FOOTER_CONSTELLATION_8_MASK}`}
                  />
                </div>
              ) : (
                <div className="h-full w-full" />
              )}
            </div>
          </div>
        </footer>
      </main>
      <TariffWaitlistModal
        plan={tariffWaitlistPlan}
        closeLabel={t("homeAriaCloseLightbox")}
        submitPending={waitlistSubmitPending}
        waitlistContact={waitlistContact}
        waitlistNote={waitlistNote}
        onDismiss={dismissTariffWaitlist}
        onSubmit={handleTariffWaitlistSubmit}
        setWaitlistContact={setWaitlistContact}
        setWaitlistNote={setWaitlistNote}
      />
      <ResourceExampleLightbox
        closeLabel={t("homeAriaCloseLightbox")}
        onClose={closeResourceLightbox}
        src={resourceLightboxSrc}
      />
    </div>
  );
}
