import { type ComponentPropsWithoutRef, forwardRef } from "react";

import { cn } from "@/shared/lib/utils";
import { PrimaryButtonContent } from "@/shared/ui";
import { APP_DIALOG_PRIMARY_ON_DARK_SURFACE_CLASS } from "@/widgets/header/app-dialog-styles";

type PrimaryButtonProps = {
  children: React.ReactNode;
  /** Optional accessible name (e.g. when visible label is shortened on narrow viewports). */
  ariaLabel?: string;
  className?: string;
  dataUmamiEvent?: string;
  disabled?: boolean;
  /** When `href` is set, open in a new tab with safe `rel`. */
  external?: boolean;
  href?: string;
  /** Keeps button width while showing a centered spinner over invisible label text. */
  loading?: boolean;
  type?: "button" | "submit";
} & Omit<ComponentPropsWithoutRef<"button">, "children" | "className" | "type">;

/** Compact green CTA for toolbars and inspector rows (home-page palette, smaller size). */
export const compactPrimaryButtonClass = "h-9 min-w-0 flex-1 px-4 text-sm font-semibold";

/** In dark workspace surfaces, primary CTAs use a white fill instead of brand green. */
export const workspacePrimaryButtonClass = `workspace-dark:bg-white workspace-dark:text-[#00373e] workspace-dark:hover:bg-[#f4f4f2] ${APP_DIALOG_PRIMARY_ON_DARK_SURFACE_CLASS}`;

export const PrimaryButton = forwardRef<HTMLButtonElement, PrimaryButtonProps>(function PrimaryButton(
  {
    children,
    className = "",
    disabled = false,
    loading = false,
    onClick,
    href,
    external = false,
    dataUmamiEvent,
    type = "button",
    ariaLabel,
    ...rest
  },
  ref,
) {
  const classNameMerged = cn(
    "relative flex h-[54px] min-w-[160px] cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60",
    workspacePrimaryButtonClass,
    className,
  );

  if (href) {
    return (
      <a
        aria-busy={loading || undefined}
        className={classNameMerged}
        {...(dataUmamiEvent ? { "data-umami-event": dataUmamiEvent } : {})}
        href={href}
        {...(ariaLabel !== undefined ? { "aria-label": ariaLabel } : {})}
        {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
      >
        <PrimaryButtonContent loading={loading}>{children}</PrimaryButtonContent>
      </a>
    );
  }

  return (
    <button
      aria-busy={loading || undefined}
      className={classNameMerged}
      disabled={disabled}
      onClick={onClick}
      ref={ref}
      type={type}
      {...(ariaLabel !== undefined ? { "aria-label": ariaLabel } : {})}
      {...rest}
    >
      <PrimaryButtonContent loading={loading}>{children}</PrimaryButtonContent>
    </button>
  );
});
