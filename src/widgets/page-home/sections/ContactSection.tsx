import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { submitContactMessage } from "@/shared/api";
import { resolveApiErrorDescription } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { CONTACT_STARS_MASK, HERO_CONSTELLATION_1_MASK, SCROLL_REVEAL_OBSERVER_INIT_EARLY } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

export const ContactSection = () => {
  const { locale, t } = useLocale();
  const contactHeaderRef = useRef<HTMLDivElement>(null);
  const [contactHeaderInView, setContactHeaderInView] = useState(false);
  const [formContact, setFormContact] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [contactSubmitPending, setContactSubmitPending] = useState(false);
  const [contactFieldPlaceholderShort, setContactFieldPlaceholderShort] = useState(false);

  useRevealOnceOnIntersect(contactHeaderRef, setContactHeaderInView, SCROLL_REVEAL_OBSERVER_INIT_EARLY);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setContactFieldPlaceholderShort(mq.matches);

    sync();
    mq.addEventListener("change", sync);

    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleContactSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      const contact = formContact.trim();
      const message = formMessage.trim();

      if (!contact || !message) {
        return;
      }

      setContactSubmitPending(true);
      trackUmamiEvent("contact_submit");

      try {
        await submitContactMessage({ contact, message, locale });
        trackUmamiEvent("contact_success");
        toast.success(t("homeContactSubmitSuccess"));
        setFormContact("");
        setFormMessage("");
      } catch (err) {
        trackUmamiEvent("contact_failed");
        reportUnexpectedError(err, { feature: "contact", surface: "client" });

        toast.error(t("homeContactSubmitError"), {
          description: resolveApiErrorDescription(err, { locale, t }, "homeContactSubmitError"),
        });
      } finally {
        setContactSubmitPending(false);
      }
    },
    [formContact, formMessage, locale, t],
  );

  const handleFormContactChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFormContact(e.target.value);
  }, []);

  const handleFormMessageChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormMessage(e.target.value);
  }, []);

  return (
    <section className="relative scroll-mt-28 space-y-10 overflow-x-clip" id="contact">
      <div
        aria-hidden
        className="pointer-events-none absolute right-2 top-3 z-10 h-12 w-12 sm:right-6 sm:top-6 sm:h-16 sm:w-16 lg:right-8 lg:top-8 lg:h-24 lg:w-24 xl:h-[106px] xl:w-[106px]"
      >
        <RevealSwap fallback={<div className="h-full w-full" />} visible={contactHeaderInView}>
          <div className="h-full w-full max-lg:origin-top-right max-lg:translate-y-[-30px] max-lg:scale-[0.8]">
            <div className="h-full w-full origin-top-right will-change-transform lg:scale-[1.38]">
              <div className="hero-constellation-float-y h-full w-full">
                <div className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_1_MASK}`} />
              </div>
            </div>
          </div>
        </RevealSwap>
      </div>

      <div className="mx-auto max-w-3xl text-center" ref={contactHeaderRef}>
        <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">{t("homeContactEyebrow")}</p>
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
          className="pointer-events-none absolute -top-8 left-1 z-10 h-[52px] w-[52px] -translate-y-12 rotate-30 sm:-top-12 sm:left-0 sm:h-[72px] sm:w-[72px] sm:-translate-y-[80px] lg:-top-14 lg:h-[84px] lg:w-[84px]"
        >
          {contactHeaderInView ? (
            <div className="h-full w-full max-lg:origin-top-left max-lg:translate-x-[20px] max-lg:translate-y-[30px] max-lg:scale-[0.8]">
              <div className="hero-constellation-float-y h-full w-full">
                <div className={`hero-constellation-pop-tl ${CONTACT_STARS_MASK}`} />
              </div>
            </div>
          ) : (
            <div className="h-full w-full" />
          )}
        </div>
        <div className="grid gap-10 rounded-[50px] bg-white p-8 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:rounded-[50px] lg:p-12">
          <div className="space-y-8">
            <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
              {t("homeContactDetailsHeading")}
            </h3>
            <div className="space-y-4 text-xl tracking-[0.5px] text-[#00373e]">
              <p className="flex items-center gap-3">
                <a
                  className="block shrink-0 transition-opacity hover:opacity-80"
                  data-umami-event="external_link_click"
                  data-umami-event-type="email"
                  href={`mailto:${t("homeContactEmailValue")}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" className="h-[25px] w-[25px]" height={25} src="/gmail.svg" width={25} />
                </a>
                <span>
                  <span className="font-bold">{t("homeLabelEmail")}</span>
                  {": "}
                  <a className="hover:underline" href={`mailto:${t("homeContactEmailValue")}`}>
                    {t("homeContactEmailValue")}
                  </a>
                </span>
              </p>
            </div>
            <p className="text-xl leading-relaxed tracking-[0.5px] text-[#00373e]">{t("homeContactHours")}</p>
          </div>

          <div className="rounded-[50px] bg-transparent p-0 max-sm:rounded-none sm:bg-[#fdf7f1] sm:p-10 lg:p-[40px]">
            <h3 className="mb-8 text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
              {t("homeFormHeading")}
            </h3>
            <form className="space-y-6" onSubmit={handleContactSubmit}>
              <div>
                <label className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]" htmlFor="contact-field">
                  {t("homeFormContactLabel")}
                </label>
                <div>
                  <input
                    autoComplete="on"
                    className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
                    disabled={contactSubmitPending}
                    id="contact-field"
                    maxLength={100}
                    name="contact"
                    onChange={handleFormContactChange}
                    placeholder={
                      contactFieldPlaceholderShort ? t("homePlaceholderContactShort") : t("homePlaceholderContact")
                    }
                    required
                    type="text"
                    value={formContact}
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]" htmlFor="contact-message">
                  {t("homeFormMessageLabel")}
                </label>
                <div>
                  <textarea
                    className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
                    disabled={contactSubmitPending}
                    id="contact-message"
                    maxLength={3000}
                    name="message"
                    onChange={handleFormMessageChange}
                    placeholder={t("homePlaceholderMessage")}
                    required
                    rows={4}
                    value={formMessage}
                  />
                </div>
                <p className="mt-2 text-sm tracking-[0.5px] text-[#00373e]/60">{t("homeFormMessageHint")}</p>
              </div>
              <div className="pt-2">
                <PrimaryButton
                  className="w-full max-w-none lg:w-full"
                  disabled={contactSubmitPending}
                  loading={contactSubmitPending}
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
  );
};
