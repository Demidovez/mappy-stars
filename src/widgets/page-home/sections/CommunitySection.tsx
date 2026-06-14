import { useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { CommunityLottie } from "@/shared/ui/CommunityLottie";

import { SCROLL_REVEAL_OBSERVER_INIT } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

export const CommunitySection = () => {
  const { t } = useLocale();
  const communityDecorRef = useRef<HTMLElement>(null);
  const [communityDecorVisible, setCommunityDecorVisible] = useState(false);

  useRevealOnceOnIntersect(communityDecorRef, setCommunityDecorVisible, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <section
      className="grid grid-cols-1 overflow-hidden rounded-[50px] bg-white lg:min-h-[587px] lg:grid-cols-2 lg:rounded-[59px]"
      ref={communityDecorRef}
    >
      <div className="flex flex-col justify-center gap-6 p-8 lg:p-12 xl:p-16">
        <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">{t("homeCommunityEyebrow")}</p>
        <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
          {t("homeCommunityTitleBefore")}
          <HeroHandUnderline strokeReady={communityDecorVisible}>{t("homeCommunityTitleEmphasis")}</HeroHandUnderline>
          {t("homeCommunityTitleAfter")}
        </h2>
        <p className="w-full max-w-full text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:max-w-[476px] lg:text-[22px]">
          {t("homeCommunityBody")}
        </p>
        <PrimaryButton
          ariaLabel={t("homeBtnJoinCommunity")}
          className="mt-2 w-fit max-sm:text-[17px]"
          dataUmamiEvent="community_cta_click"
          href="#contact"
        >
          <span className="max-[440px]:hidden">{t("homeBtnJoinCommunity")}</span>
          <span className="hidden max-[440px]:inline">Следить</span>
        </PrimaryButton>
      </div>
      <div className="relative min-h-[280px] lg:min-h-0">
        <CommunityLottie className="h-full w-full lg:absolute lg:inset-0" />
      </div>
    </section>
  );
};
