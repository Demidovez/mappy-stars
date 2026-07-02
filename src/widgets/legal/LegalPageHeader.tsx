"use client";

import Link from "next/link";

import { useLocale } from "@/shared/lib/i18n";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";
import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";

export const LegalPageHeader = () => {
  const { t } = useLocale();

  return (
    <MarketingStickyHeader maxWidth="720">
      <div className="flex w-full items-center justify-between gap-4 py-4">
        <Link
          className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:border-[#00373e] focus-visible:outline-none"
          href="/"
        >
          {t("termsBackHome")}
        </Link>
        <HeaderLocaleMenu listPlacement="down" menuAlign="right" variant="footer" />
      </div>
    </MarketingStickyHeader>
  );
};
