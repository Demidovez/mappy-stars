import Link from "next/link";

import { FooterCtaStarfield } from "../ui/FooterCtaStarfield";
import { FooterNavStarfield } from "../ui/FooterNavStarfield";
import { NavLink } from "../ui/NavLink";

type SiteFooterProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const SiteFooter = ({ createPending, onCreateProject }: SiteFooterProps) => {
  return (
    <footer className="grid grid-cols-1 gap-8 overflow-x-clip lg:grid-cols-2 lg:items-stretch lg:gap-6">
      <div className="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[50px] bg-white p-8 sm:p-10 lg:max-w-[620px] lg:p-12">
        <FooterNavStarfield />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <p className="font-heading-latin text-[32px] font-bold capitalize tracking-[0.5px] text-[#00373e] sm:text-[36px] lg:text-[40px]">
            Mappy Stars
          </p>
          <div className="mt-10 flex flex-col gap-y-8 sm:flex-row sm:items-start sm:gap-x-20 sm:gap-y-0 lg:gap-x-24">
            <div className="flex shrink-0 flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
              <NavLink href="#about" umamiPlacement="footer" variant="footer">
                About
              </NavLink>
              <NavLink href="#services" umamiPlacement="footer" variant="footer">
                Pricing
              </NavLink>
              <NavLink href="#examples" umamiPlacement="footer" variant="footer">
                Examples
              </NavLink>
              <NavLink href="#faq" umamiPlacement="footer" variant="footer">
                FAQ
              </NavLink>
              <NavLink href="#contact" umamiPlacement="footer" variant="footer">
                Contact
              </NavLink>
            </div>
            <div className="flex shrink-0 flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
              <Link
                className="whitespace-nowrap hover:underline"
                data-umami-event="legal_link_click"
                data-umami-event-page="terms"
                href="/terms"
              >
                Terms of use
              </Link>
              <Link
                className="whitespace-nowrap hover:underline"
                data-umami-event="legal_link_click"
                data-umami-event-page="privacy"
                href="/privacy"
              >
                Privacy policy
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex w-full min-w-0 overflow-hidden rounded-[50px] bg-[#00373e] p-8 sm:p-10 lg:min-h-[460px] lg:max-w-[620px] lg:p-12">
        <FooterCtaStarfield />
        <div className="relative z-10 flex max-w-md flex-col justify-center">
          <p className="font-heading text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
            Create your poster with your story
          </p>
          <p className="mt-5 max-w-136 text-pretty text-lg leading-[1.55] tracking-[0.5px] text-white/80">
            Pick a date, place, and style — then export a print-ready star map in minutes. Start for free and turn a
            special moment into art for your wall.
          </p>
          <button
            className="relative mt-8 inline-flex h-[54px] w-fit min-w-[160px] shrink-0 cursor-pointer items-center justify-center self-start rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60"
            disabled={createPending}
            onClick={onCreateProject}
            type="button"
          >
            Create
          </button>
        </div>
      </div>
    </footer>
  );
};
