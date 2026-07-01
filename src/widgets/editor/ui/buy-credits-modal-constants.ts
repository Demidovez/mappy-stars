import { APP_DIALOG_CANCEL_BUTTON_CLASS } from "@/widgets/header/app-dialog-styles";

export const dialogShellClass =
  "max-w-[480px] gap-8 rounded-[36px] border-0 bg-white px-6 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] ring-0 sm:rounded-[50px] sm:px-8 sm:py-12";

export const secondaryButtonClass = APP_DIALOG_CANCEL_BUTTON_CLASS;

export const tierButtonClass =
  "flex w-full cursor-pointer items-center gap-4 rounded-[24px] px-4 py-4 text-left transition-colors duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-40";

export const tierIconWrapClass = "flex size-11 shrink-0 items-center justify-center rounded-full";

export const checkoutPassiveClass = "pointer-events-none";

/** Ignore outside clicks right after open (e.g. dropdown menu item that triggered the modal). */
export const OPEN_DISMISS_GUARD_MS = 400;
