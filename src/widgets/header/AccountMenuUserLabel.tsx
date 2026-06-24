"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui";
import { DropdownMenuLabel } from "@/shared/ui/shadcn/dropdown-menu";

import type { ApiUser } from "@/shared/api/types";

type AccountMenuUserLabelProps = {
  copyEmailLabel: string;
  creditsLabel: string;
  displayName: string;
  planLabel: string;
  secondaryEmail: null | string;
  subscriptionTier: ApiUser["subscriptionTier"];
  variant?: "app" | "marketing";
};

export const AccountMenuUserLabel = ({
  copyEmailLabel,
  creditsLabel,
  displayName,
  planLabel,
  secondaryEmail,
  subscriptionTier,
  variant = "marketing",
}: AccountMenuUserLabelProps) => {
  const [emailCopied, setEmailCopied] = useState(false);
  const emailCopiedTimeoutRef = useRef<null | ReturnType<typeof setTimeout>>(null);

  useEffect(() => {
    return () => {
      if (emailCopiedTimeoutRef.current) {
        clearTimeout(emailCopiedTimeoutRef.current);
      }
    };
  }, []);

  const handleCopyEmail = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      if (!secondaryEmail) {
        return;
      }

      try {
        await navigator.clipboard.writeText(secondaryEmail);
        setEmailCopied(true);

        if (emailCopiedTimeoutRef.current) {
          clearTimeout(emailCopiedTimeoutRef.current);
        }

        emailCopiedTimeoutRef.current = setTimeout(() => {
          setEmailCopied(false);
          emailCopiedTimeoutRef.current = null;
        }, 2000);
      } catch {
        /* clipboard unavailable */
      }
    },
    [secondaryEmail],
  );

  return (
    <DropdownMenuLabel
      className={cn(
        "rounded-[8px] px-3 py-2 font-normal",
        variant === "marketing" ? "text-[#00373e]" : "text-foreground",
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="truncate text-base font-medium" title={displayName}>
          {displayName}
        </span>
        {secondaryEmail ? (
          <button
            aria-label={copyEmailLabel}
            className={cn(
              "flex min-w-0 w-full cursor-default items-center gap-1.5 rounded-md text-left text-xs focus-visible:outline-none focus-visible:ring-2",
              variant === "marketing"
                ? "text-[#00373e] focus-visible:ring-[#00373e]/25"
                : "text-muted-foreground focus-visible:ring-ring/50",
            )}
            onClick={handleCopyEmail}
            title={secondaryEmail}
            type="button"
          >
            <span className="min-w-0 flex-1 truncate select-none">{secondaryEmail}</span>
            <span className="relative inline-flex size-3.5 shrink-0 cursor-pointer items-center justify-center">
              <Copy
                aria-hidden
                className={cn(
                  "absolute inset-0 size-3.5 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                  variant === "marketing" ? "text-[#00373e]/60" : "text-muted-foreground",
                  emailCopied ? "scale-75 opacity-0" : "scale-100 opacity-100",
                )}
                strokeWidth={2}
              />
              <Check
                aria-hidden
                className={cn(
                  "absolute inset-0 size-3.5 text-[#22c55e] transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                  emailCopied ? "scale-100 opacity-100" : "scale-75 opacity-0",
                )}
                strokeWidth={2}
              />
            </span>
          </button>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Badge className="h-auto border-0 bg-primary px-1.5 py-[3px] text-[10px] font-normal leading-none text-primary-foreground">
            {planLabel}: {subscriptionTier}
          </Badge>
          <span className={cn("text-xs", variant === "marketing" ? "text-[#00373e]/60" : "text-muted-foreground")}>
            {creditsLabel}
          </span>
        </div>
      </div>
    </DropdownMenuLabel>
  );
};
