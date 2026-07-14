export const APP_DIALOG_SHELL_VISUAL_CLASS =
  "gap-8 rounded-[36px] border-0 bg-popover px-6 py-10 text-popover-foreground shadow-none ring-0 sm:rounded-[50px] sm:px-8 sm:py-12";

export const APP_DIALOG_SHELL_CLASS = `max-w-[480px] ${APP_DIALOG_SHELL_VISUAL_CLASS}`;

/** Wide picker/list dialogs — overrides `DialogContent` `sm:max-w-md` and narrow app shell width. */
export const APP_DIALOG_WIDE_SHELL_CLASS = `w-full max-w-[calc(100%-2rem)] sm:max-w-7xl ${APP_DIALOG_SHELL_VISUAL_CLASS}`;

/** Template picker — resets `DialogContent` `p-6` (twMerge keeps both otherwise) and adds side breathing room. */
export const APP_DIALOG_TEMPLATE_PICKER_SHELL_CLASS =
  "flex w-[90%] max-h-[85vh] max-w-[calc(100%-2rem)] flex-col overflow-hidden sm:max-w-7xl gap-8 rounded-[36px] border-0 bg-popover p-0 px-10 py-10 text-popover-foreground shadow-none ring-0 sm:rounded-[50px] sm:px-10 sm:py-12";

/** Marks portaled dialogs that use `APP_DIALOG_SHELL_CLASS` / `bg-popover` (not forced-light shells). */
export const APP_DIALOG_CONTENT_ATTR = "data-app-dialog" as const;

/** White-fill primary CTA inside dark app dialogs (portaled content is outside `workspace-dark`). */
export const APP_DIALOG_PRIMARY_ON_DARK_SURFACE_CLASS =
  "app-dialog-dark:bg-white app-dialog-dark:text-[#00373e] app-dialog-dark:hover:bg-[#f4f4f2]";

export const APP_DIALOG_GALLERY_SHELL_CLASS =
  "flex h-[min(85vh,92dvh)] max-h-[min(85vh,92dvh)] max-w-3xl flex-col gap-0 overflow-hidden rounded-[36px] border-0 bg-popover p-0 text-popover-foreground shadow-none ring-0 sm:max-w-3xl sm:rounded-[50px]";

export const APP_DIALOG_TITLE_CLASS =
  "text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-foreground sm:text-4xl";

export const APP_DIALOG_DESCRIPTION_CLASS =
  "text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-muted-foreground";

export const APP_DIALOG_LABEL_CLASS = "text-[15px] font-medium tracking-[0.2px] text-foreground";

export const APP_DIALOG_INPUT_CLASS =
  "h-[52px] min-w-0 max-w-full rounded-[20px] border-border bg-background px-4 text-[17px] font-normal tracking-[0.3px] text-foreground shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 md:text-[17px] dark:bg-input/30";

export const APP_DIALOG_TEXTAREA_CLASS = `${APP_DIALOG_INPUT_CLASS} field-sizing-fixed h-auto min-h-[120px] resize-y py-3`;

export const APP_DIALOG_CANCEL_BUTTON_CLASS =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e]/8 px-8 text-[17px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/12 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 dark:bg-foreground/10 dark:text-foreground dark:hover:bg-foreground/15";

export const APP_DIALOG_PRIMARY_BUTTON_CLASS = `inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-8 text-[17px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 ${APP_DIALOG_PRIMARY_ON_DARK_SURFACE_CLASS}`;

export const APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-destructive/10 px-8 text-[17px] font-semibold tracking-[0.5px] text-destructive transition-colors duration-200 ease-out hover:bg-destructive/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60";
