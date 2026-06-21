"use client";

import { Eye, EyeOff } from "lucide-react";
import { useCallback, useState } from "react";

import { cn } from "@/shared/lib";
import { useLocale } from "@/shared/lib/i18n";

import { Input } from "./shadcn/input";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type">;

export const PasswordInput = ({ className, ...props }: PasswordInputProps) => {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);

  const toggleVisible = useCallback(() => {
    setVisible((value) => !value);
  }, []);

  return (
    <div className="relative">
      <Input {...props} className={cn(className, "pr-12")} type={visible ? "text" : "password"} />

      <button
        aria-label={visible ? t("authPasswordHide") : t("authPasswordShow")}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center text-[#00373e]/45 transition-colors hover:text-[#00373e]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/20 focus-visible:ring-offset-2 rounded-r-[20px]"
        onClick={toggleVisible}
        type="button"
      >
        {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  );
};
