import { useCallback, useEffect } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { Button } from "@/shared/ui/shadcn/button";

import { lockDocumentScroll } from "../lock-document-scroll";

import { PrimaryButton } from "./PrimaryButton";

type TariffWaitlistModalProps = {
  closeLabel: string;
  plan: "day_pass" | "plus" | null;
  submitPending: boolean;
  waitlistContact: string;
  waitlistNote: string;
  onDismiss: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => Promise<void> | void;
  setWaitlistContact: (value: string) => void;
  setWaitlistNote: (value: string) => void;
};

/** Same scroll lock as `ResourceExampleLightbox` (body overflow only — no Radix RemoveScroll). */
export const TariffWaitlistModal = ({
  plan,
  onDismiss,
  closeLabel,
  waitlistContact,
  setWaitlistContact,
  waitlistNote,
  setWaitlistNote,
  onSubmit,
  submitPending,
}: TariffWaitlistModalProps) => {
  const { t } = useLocale();

  const handleContactChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setWaitlistContact(e.target.value);
    },
    [setWaitlistContact],
  );

  const handleNoteChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setWaitlistNote(e.target.value);
    },
    [setWaitlistNote],
  );

  useEffect(() => {
    if (!plan) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onDismiss();
      }
    };

    document.addEventListener("keydown", onKey);

    const unlockScroll = lockDocumentScroll();

    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [plan, onDismiss]);

  if (!plan) {
    return null;
  }

  return (
    <div aria-labelledby="tariff-waitlist-title" aria-modal="true" className="fixed inset-0 z-100" role="dialog">
      <button
        aria-label={closeLabel}
        className="resource-lightbox-backdrop-in absolute inset-0 cursor-default bg-black/70"
        onClick={onDismiss}
        type="button"
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-y-auto p-4 pt-16 sm:p-6 sm:pt-20">
        <div className="resource-lightbox-image-in pointer-events-auto w-full max-w-lg rounded-[32px] bg-white p-8 text-[#00373e] shadow-2xl">
          <h2
            className="text-balance font-semibold tracking-[0.5px] text-[#00373e] sm:text-2xl"
            id="tariff-waitlist-title"
          >
            {plan === "day_pass" ? t("homeTariffWaitlistTitleDay") : t("homeTariffWaitlistTitlePlus")}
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
                autoComplete="on"
                className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-base text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
                disabled={submitPending}
                id="tariff-waitlist-contact"
                maxLength={100}
                name="tariffWaitlistContact"
                onChange={handleContactChange}
                placeholder={t("homePlaceholderContact")}
                required
                type="text"
                value={waitlistContact}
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
                className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent py-2 text-base text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none disabled:opacity-60"
                disabled={submitPending}
                id="tariff-waitlist-note"
                maxLength={3000}
                name="tariffWaitlistNote"
                onChange={handleNoteChange}
                placeholder={t("homeTariffWaitlistNotePlaceholder")}
                rows={3}
                value={waitlistNote}
              />
            </div>
            <div className="flex flex-row flex-wrap items-center justify-end gap-4 pt-2">
              <Button
                className="-translate-y-0.5 h-auto min-h-0 shrink-0 p-0 text-base font-medium text-[#00373e] underline decoration-[#00373e] underline-offset-4 hover:text-[#0a4f58] hover:decoration-[#0a4f58]"
                disabled={submitPending}
                onClick={onDismiss}
                type="button"
                variant="link"
              >
                {t("homeTariffWaitlistClose")}
              </Button>
              <PrimaryButton className="min-w-[140px]! text-[17px]!" disabled={submitPending} type="submit">
                {t("homeTariffWaitlistSubmit")}
              </PrimaryButton>
            </div>
          </form>
        </div>
      </div>
      <button
        aria-label={closeLabel}
        className="resource-lightbox-close-in absolute right-3 top-3 z-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
        onClick={onDismiss}
        type="button"
      >
        <svg aria-hidden className="h-6 w-6" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
};
