"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";

import { SCROLL_REVEAL_OBSERVER_INIT } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

// Code-split the Lottie runtime (`lottie-react` + animation JSON) out of the initial
// landing chunk — it's decorative, below the fold, and loads its own data lazily (M13).
const CommunityLottie = dynamic(
  () => import("@/shared/ui/CommunityLottie").then((m) => ({ default: m.CommunityLottie })),
  { loading: () => <div aria-hidden className="h-full min-h-[280px] w-full lg:min-h-0" /> },
);

type CommunitySectionProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const CommunitySection = ({ createPending, onCreateProject }: CommunitySectionProps) => {
  const communityDecorRef = useRef<HTMLElement>(null);
  const [communityDecorVisible, setCommunityDecorVisible] = useState(false);

  useRevealOnceOnIntersect(communityDecorRef, setCommunityDecorVisible, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <section
      className="grid grid-cols-1 overflow-hidden rounded-[50px] bg-white lg:min-h-[587px] lg:grid-cols-2 lg:rounded-[59px]"
      ref={communityDecorRef}
    >
      <div className="flex flex-col justify-center gap-6 p-8 lg:p-12 xl:p-16">
        <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">Print-ready</p>
        <h2 className="text-balance text-4xl font-bold leading-[1.2] tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-[1.2]">
          <HeroHandUnderline flush strokeReady={communityDecorVisible}>
            Export
          </HeroHandUnderline>
          {" in high resolution"}
        </h2>
        <p className="w-full max-w-full text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:max-w-[476px] lg:text-[22px]">
          Download PNG or PDF sized for A3, A2, or your local print shop. We don’t print for you — you choose paper,
          frame, and timing.
        </p>
        <PrimaryButton className="mt-2 w-fit max-sm:text-[17px]" disabled={createPending} onClick={onCreateProject}>
          Try it
        </PrimaryButton>
      </div>
      <div className="relative min-h-[280px] lg:min-h-0">
        <CommunityLottie className="h-full w-full lg:absolute lg:inset-0" />
      </div>
    </section>
  );
};
