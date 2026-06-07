import { Golos_Text } from "next/font/google";

export const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

export const CREAM = "#f7f6f4";

export const mobileBackClass =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/25";

export const primarySubmitClass =
  "relative inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60";

export const inputLandingClass =
  "h-[52px] rounded-[20px] border-[#00373e]/18 bg-white/90 px-4 text-[17px] font-normal tracking-[0.3px] text-[#00373e] shadow-none placeholder:text-[#00373e]/45 focus-visible:border-[#00373e] focus-visible:ring-2 focus-visible:ring-[#00373e]/20 md:text-[17px]";
