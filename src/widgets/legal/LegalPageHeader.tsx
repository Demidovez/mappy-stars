"use client";

import Link from "next/link";

import { MarketingStickyHeader } from "@/widgets/header/MarketingStickyHeader";

export const LegalPageHeader = () => {
  return (
    <MarketingStickyHeader maxWidth="720" sticky={false}>
      <div className="flex w-full items-center justify-between gap-4 py-4">
        <Link
          className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:border-[#00373e] focus-visible:outline-none"
          href="/"
        >
          Back to home
        </Link>{" "}
      </div>
    </MarketingStickyHeader>
  );
};
