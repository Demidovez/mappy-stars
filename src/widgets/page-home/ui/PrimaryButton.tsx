import { cn } from "@/shared/lib/utils";
import { PrimaryButtonContent } from "@/shared/ui";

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
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  type?: "button" | "submit";
};

export const PrimaryButton = ({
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
}: PrimaryButtonProps) => {
  const classNameMerged = cn(
    "relative inline-flex h-[54px] min-w-[160px] cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90",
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
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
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
      type={type}
      {...(ariaLabel !== undefined ? { "aria-label": ariaLabel } : {})}
    >
      <PrimaryButtonContent loading={loading}>{children}</PrimaryButtonContent>
    </button>
  );
};
