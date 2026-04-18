/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { Golos_Text } from "next/font/google";

const golosText = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

/** Asset URLs from Figma MCP export (node 2003:425); expire after ~7 days on Figma CDN. */
const ASSETS = {
  vector:
    "https://www.figma.com/api/mcp/asset/23943eca-5e00-46d0-80d2-b6f061109b2b",
  vector1:
    "https://www.figma.com/api/mcp/asset/e79f4d44-8b2c-4c11-85aa-fe20b221886d",
  vector2:
    "https://www.figma.com/api/mcp/asset/ec2cc3c8-0850-4b44-b667-44eb4af8acfa",
  vector3:
    "https://www.figma.com/api/mcp/asset/90089087-2f8a-405b-a7c8-26d7ba552c5a",
  vector4:
    "https://www.figma.com/api/mcp/asset/62cad050-45b2-4576-8460-9267a8e0e040",
  illustration7:
    "https://www.figma.com/api/mcp/asset/7e2385ab-146b-4006-b659-b87c18bcb6b0",
  illustration4:
    "https://www.figma.com/api/mcp/asset/40392719-152b-46d8-8249-bff6047a184e",
  illustration11:
    "https://www.figma.com/api/mcp/asset/96e04d9b-75d5-4d13-93cc-b4fc349b147d",
  illustration10:
    "https://www.figma.com/api/mcp/asset/9cc7e660-881d-45e0-9a4b-4f92d300d487",
  illustration6:
    "https://www.figma.com/api/mcp/asset/248c3be6-2f4f-40da-bfd6-3dfc29b060b9",
  illustration3:
    "https://www.figma.com/api/mcp/asset/cbfc073b-b14b-426e-89f9-88e46c7ca1cf",
  illustration2:
    "https://www.figma.com/api/mcp/asset/2df77322-b08d-4e7d-864b-681046b4fc2f",
  illustration1:
    "https://www.figma.com/api/mcp/asset/05091f93-035c-415e-bf56-65df09fb4969",
  vector5:
    "https://www.figma.com/api/mcp/asset/85f56426-886e-42b5-a607-034a3042f713",
  vector6:
    "https://www.figma.com/api/mcp/asset/600b90c3-a1dd-416c-988b-d2914125b476",
  vector7:
    "https://www.figma.com/api/mcp/asset/c807bc0e-2bf1-4a1d-9e32-a334f0cd0004",
  vector8:
    "https://www.figma.com/api/mcp/asset/6124b8fd-171c-46f5-a55e-093432f3a29d",
  line1:
    "https://www.figma.com/api/mcp/asset/ce9f0ef8-e78a-4dd4-b621-6b96bc900016",
  group1:
    "https://www.figma.com/api/mcp/asset/9ceca36e-6238-430a-91de-05ea307e5965",
  arrowRight:
    "https://www.figma.com/api/mcp/asset/f5d894f8-518f-4f20-9ac6-ff8552277602",
  arrowLeft:
    "https://www.figma.com/api/mcp/asset/35e63bbe-ac94-4b43-ae44-89a3ad1e46ae",
} as const;

const CREAM = "#f7f6f4";
const FORM_BG = "#fdf7f1";

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-opacity hover:opacity-80"
    >
      {children}
    </a>
  );
}

function PrimaryButton({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-[54px] min-w-[160px] items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[20px] font-semibold capitalize tracking-[0.5px] text-white ${className}`}
    >
      {children}
    </button>
  );
}

function OutlineButton({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-[54px] min-w-[160px] items-center justify-center rounded-[100px] border border-[#00373e] bg-transparent px-10 text-[20px] font-semibold capitalize tracking-[0.5px] text-[#00373e] ${className}`}
    >
      {children}
    </button>
  );
}

function AccentButton({
  children,
  bg,
  className = "",
}: {
  children: React.ReactNode;
  bg: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`relative inline-flex h-[54px] min-w-[120px] items-center justify-center rounded-[100px] px-10 text-[20px] font-semibold capitalize tracking-[0.5px] text-white ${className}`}
      style={{ backgroundColor: bg }}
    >
      {children}
    </button>
  );
}

function PartnerLogo({
  company,
  className,
}: {
  company: "braze" | "medium" | "notion" | "sonos" | "wealthsimple";
  className?: string;
}) {
  const src =
    company === "wealthsimple"
      ? ASSETS.vector4
      : company === "sonos"
        ? ASSETS.vector3
        : company === "notion"
          ? ASSETS.vector2
          : company === "medium"
            ? ASSETS.vector1
            : ASSETS.vector;
  const w =
    company === "wealthsimple"
      ? "w-[180px]"
      : company === "sonos"
        ? "w-[115px]"
        : company === "notion"
          ? "w-[129px]"
          : company === "medium"
            ? "w-[145px]"
            : "w-[92px]";
  return (
    <div className={`relative h-12 ${w} overflow-hidden ${className ?? ""}`}>
      <img
        alt=""
        className="h-full w-full object-contain object-left"
        src={src}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <div
      className={`${golosText.className} min-h-screen text-[#00373e] antialiased`}
      style={{ backgroundColor: CREAM }}
    >
      {/* Navigation */}
      <header className="relative mx-auto max-w-[1240px] px-4 pt-6 sm:px-6 lg:px-0">
        <div className="relative flex h-[91px] items-center justify-between gap-4">
          <nav className="hidden flex-1 items-center gap-8 md:flex lg:gap-10">
            <NavLink href="#home">Home</NavLink>
            <NavLink href="#about">About</NavLink>
            <NavLink href="#services">Services</NavLink>
          </nav>
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
            <p className="text-center text-[40px] font-bold capitalize leading-[91px] tracking-[0.5px] text-[#00373e] lg:text-[50px]">
              Mappy Stars
            </p>
          </div>
          <p className="text-[28px] font-bold tracking-[0.5px] text-[#00373e] md:hidden">
            Mappy Stars
          </p>
          <nav className="hidden flex-1 items-center justify-end gap-8 md:flex lg:gap-10">
            <NavLink href="#therapists">Therapists</NavLink>
            <NavLink href="#resources">Resources</NavLink>
            <NavLink href="#contact">Contact</NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] space-y-20 px-4 pb-24 pt-4 sm:px-6 lg:space-y-28 lg:px-0 lg:pb-32">
        {/* Hero */}
        <section
          id="home"
          className="relative overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[70px]"
        >
          <div className="pointer-events-none absolute -left-8 bottom-0 hidden h-[85%] w-[280px] sm:block lg:left-0 lg:h-[618px] lg:w-[380px]">
            <img
              alt=""
              className="h-full w-full object-cover object-bottom"
              src={ASSETS.illustration2}
            />
          </div>
          <div className="pointer-events-none absolute -right-4 top-0 hidden h-full w-[45%] max-w-[406px] sm:block">
            <img
              alt=""
              className="h-full w-full object-cover object-right"
              src={ASSETS.illustration1}
            />
          </div>
          <div className="relative z-10 flex min-h-[520px] flex-col items-center justify-center px-6 py-16 text-center lg:min-h-[668px] lg:px-16">
            <h1 className="max-w-[640px] text-balance text-4xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-5xl lg:text-[70px] lg:leading-[1.05]">
              Support for Your Mental Well-being
            </h1>
            <h1 className="max-w-[640px] text-balance text-4xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-5xl lg:text-[70px] lg:leading-[1.05]">
              Меня зовут Николай Демидовец
            </h1>
            <p className="mt-8 max-w-[564px] text-pretty text-lg leading-normal tracking-[0.5px] text-[#00373e] lg:text-2xl">
              Connect with licensed therapists, counselors, and wellness coaches
              to support your journey.
            </p>
            <div className="mt-10">
              <PrimaryButton>Get Started</PrimaryButton>
            </div>
          </div>
        </section>

        {/* About */}
        <section
          id="about"
          className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16"
        >
          <div id="therapists" className="max-w-xl scroll-mt-24 space-y-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              How it works
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              We Help You Prioritize Your Mental Health
            </h2>
            <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Browse therapists, book a session, and start your healing journey
              with trusted professionals.
            </p>
            <PrimaryButton className="mt-2">Find a Therapist</PrimaryButton>
          </div>
          <div className="relative mx-auto aspect-[550/564] w-full max-w-[550px] overflow-hidden rounded-[50px] bg-[#00373e] lg:rounded-[60px]">
            <img
              alt=""
              className="absolute bottom-0 left-1/2 h-[87.5%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
              src={ASSETS.illustration3}
            />
          </div>
        </section>

        {/* Services */}
        <section id="services" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Services
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              Your Path to Well-being
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Discover expert guidance for a healthier mind and balanced life.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <article className="relative flex min-h-[455px] flex-col overflow-hidden rounded-[50px] bg-[#f9e6d0] p-8 pb-24 lg:rounded-[60px] lg:p-10">
              <h3 className="max-w-[360px] text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                Mindfulness &amp; Meditation
              </h3>
              <p className="mt-6 max-w-[295px] text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                Guided meditation sessions and stress management techniques.
              </p>
              <div className="pointer-events-none absolute bottom-24 right-4 h-[280px] w-[200px] sm:right-8 lg:bottom-28 lg:h-[322px] lg:w-[229px]">
                <div className="h-full w-full rotate-180 scale-y-[-1]">
                  <img
                    alt=""
                    className="h-full w-full object-cover"
                    src={ASSETS.illustration10}
                  />
                </div>
              </div>
              <div className="mt-auto pt-8">
                <OutlineButton>Learn more</OutlineButton>
              </div>
            </article>

            <article className="relative flex min-h-[455px] flex-col justify-between rounded-[50px] bg-white p-8 lg:rounded-[60px] lg:p-10">
              <div>
                <h3 className="max-w-[300px] text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                  One-on-One Therapy
                </h3>
                <p className="mt-6 max-w-[312px] text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                  Virtual and in-person therapy sessions with licensed
                  professionals.
                </p>
              </div>
              <div>
                <OutlineButton>Learn more</OutlineButton>
              </div>
            </article>
          </div>

          <article className="overflow-hidden rounded-[50px] bg-white lg:flex lg:min-h-[455px] lg:rounded-[60px]">
            <div className="flex flex-1 flex-col justify-center gap-6 p-8 lg:p-12">
              <h3 className="text-3xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[40px]">
                Wellness Coaching
              </h3>
              <div className="max-w-[617px] space-y-4 text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                <p>
                  Personalized guidance to help you build healthier habits,
                  manage stress, and achieve balance in all areas of your life.
                </p>
                <p>
                  Our wellness coaches support you in creating sustainable
                  routines for mental, emotional, and physical well-being.
                </p>
              </div>
              <PrimaryButton className="mt-2 w-fit">Learn more</PrimaryButton>
            </div>
            <div className="relative min-h-[280px] flex-1 lg:min-h-[455px] lg:max-w-[510px]">
              <img
                alt=""
                className="h-full w-full object-cover object-[70%_30%] lg:absolute lg:inset-0 lg:object-[45%_35%]"
                src={ASSETS.illustration6}
              />
            </div>
          </article>
        </section>

        {/* Testimonials */}
        <section className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="flex max-w-xl flex-col gap-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Testimonials
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              What Our Clients Are Saying
            </h2>
            <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Positive experiences from users who have benefited from therapy or
              wellness programs.
            </p>
            <div className="mt-auto flex gap-4 pt-8">
              <button
                type="button"
                className="flex h-[54px] w-[54px] items-center justify-center"
                aria-label="Previous"
              >
                <div className="h-[54px] w-[54px] rotate-180 scale-y-[-1]">
                  <img
                    alt=""
                    className="h-full w-full"
                    src={ASSETS.arrowLeft}
                  />
                </div>
              </button>
              <button
                type="button"
                className="h-[54px] w-[54px]"
                aria-label="Next"
              >
                <img alt="" className="h-full w-full" src={ASSETS.arrowRight} />
              </button>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex min-h-[393px] flex-col justify-between rounded-[50px] bg-[#f9e6d0] p-8 lg:rounded-[60px]">
              <p className="text-xl leading-[26px] tracking-[0.5px] text-[#00373e]">
                &ldquo;Solus made it so easy to find the right therapist for me.
                The sessions have truly transformed my mindset, and I feel more
                in control of my emotions than ever before!&rdquo;
              </p>
              <p className="text-xl tracking-[0.5px] text-[#00373e]">
                — Anna R., 32
              </p>
            </div>
            <div className="flex min-h-[393px] flex-col justify-between rounded-[50px] bg-[#00373e] p-8 text-white lg:rounded-[60px]">
              <p className="text-xl leading-[26px] tracking-[0.5px]">
                &ldquo;I was struggling with stress and anxiety, but the
                mindfulness programs on Solus have helped me regain balance. I
                finally feel like I&apos;m prioritizing my mental
                well-being.&rdquo;
              </p>
              <p className="text-xl tracking-[0.5px]">— Mark S., 41</p>
            </div>
          </div>
        </section>

        {/* Partners */}
        <section className="rounded-[50px] bg-white px-6 py-10 lg:rounded-[60px] lg:px-12">
          <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-[22px] font-medium tracking-[0.5px] text-[#00373e]">
              Our Partners
            </p>
            <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-12">
              <PartnerLogo company="wealthsimple" />
              <PartnerLogo company="notion" />
              <PartnerLogo company="medium" />
              <PartnerLogo company="braze" />
              <PartnerLogo company="sonos" />
            </div>
          </div>
        </section>

        {/* Resources */}
        <section id="resources" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Explore &amp; learn
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              Resources for Your Well-being
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Explore expert insights, self-care guides, and tools to support
              your mental health.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                Articles &amp; Guides
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                Practical tips on stress management, mindfulness, and emotional
                resilience.
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#efc01d">Explore</AccentButton>
              </div>
            </article>
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                Meditation &amp; Relaxation
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                Audio sessions for guided meditation and deep breathing
                exercises.
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#4ccbbb">Explore</AccentButton>
              </div>
            </article>
            <article className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                Webinars &amp; Workshops
              </h3>
              <p className="mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]">
                Live and recorded sessions with mental health professionals.
              </p>
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#f39cac">Explore</AccentButton>
              </div>
            </article>
          </div>
        </section>

        {/* Community */}
        <section className="overflow-hidden rounded-[50px] bg-white lg:grid lg:min-h-[587px] lg:grid-cols-2 lg:rounded-[59px]">
          <div className="flex flex-col justify-center gap-6 p-8 lg:p-12 xl:p-16">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Community
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              You&apos;re Not Alone on This Journey
            </h2>
            <p className="max-w-[476px] text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Connect with others, share experiences, and find encouragement in
              a safe, supportive space.
            </p>
            <PrimaryButton className="mt-2 w-fit">
              Join the Community
            </PrimaryButton>
          </div>
          <div className="relative min-h-[280px] lg:min-h-0">
            <img
              alt=""
              className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              src={ASSETS.illustration11}
            />
          </div>
        </section>

        {/* FAQ */}
        <section className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-6">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Need help?
            </p>
            <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
              Frequently Asked Questions
            </h2>
            <p className="max-w-[476px] text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Find answers to common questions about our services, therapy, and
              mental well-being.
            </p>
            <div className="relative mt-8 overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[60px]">
              <div className="absolute bottom-0 left-0 right-0 h-[65%] rounded-[60px] bg-[#f9e6d0]" />
              <div className="relative px-8 pb-0 pt-8">
                <img
                  alt=""
                  className="mx-auto max-h-[480px] w-full max-w-[380px] object-contain object-bottom"
                  src={ASSETS.illustration4}
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {[
              "How do I book a therapy session?",
              "Are online sessions available?",
              "What's the difference between therapy and coaching?",
              "Do I need a subscription to access services?",
              "Can I switch therapists if I don't feel the right connection?",
              "Is my information and session history kept confidential?",
            ].map((q) => (
              <details
                key={q}
                className="group rounded-[30px] bg-white px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium tracking-[0.5px] text-[#00373e]">
                  <span>{q}</span>
                  <img
                    alt=""
                    className="h-[42px] w-[42px] shrink-0"
                    src={ASSETS.group1}
                  />
                </summary>
                <p className="mt-3 text-base leading-relaxed text-[#00373e]/80">
                  Placeholder answer — подключим контент и поведение позже.
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="space-y-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
              Get in touch
            </p>
            <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
              We&apos;re Here to Support You
            </h2>
            <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
              Whether you have questions, need help getting started, or want to
              learn more — reach out anytime.
            </p>
          </div>

          <div className="grid gap-10 rounded-[50px] bg-white p-8 lg:grid-cols-2 lg:gap-16 lg:rounded-[50px] lg:p-12">
            <div className="space-y-8">
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                Contact Details:
              </h3>
              <div className="space-y-4 text-xl tracking-[0.5px] text-[#00373e]">
                <p>
                  <span className="font-bold">Email</span>: support@solus.com
                </p>
                <p>
                  <span className="font-bold">Phone</span>: +1 (123) 456-7890
                </p>
                <p>
                  <span className="font-bold">Address</span>: 123 Wellness Way,
                  Calm City, CA 90210
                </p>
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                <img alt="" className="h-9 w-9" src={ASSETS.vector5} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector6} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector7} />
                <img alt="" className="h-9 w-9" src={ASSETS.vector8} />
              </div>
              <p className="text-xl tracking-[0.5px] text-[#00373e]">
                We typically respond within 12 hours.
              </p>
            </div>

            <div
              className="rounded-[50px] px-2 py-4 lg:px-4"
              style={{ backgroundColor: FORM_BG }}
            >
              <h3 className="mb-8 text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">
                Send Us a Message
              </h3>
              <form className="space-y-6" action="#" method="post">
                <div>
                  <label
                    className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]"
                    htmlFor="contact-email"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <input
                      id="contact-email"
                      type="email"
                      placeholder="Email"
                      className="w-full border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none"
                    />
                    <img
                      alt=""
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px w-full"
                      src={ASSETS.line1}
                    />
                  </div>
                </div>
                <div>
                  <label
                    className="mb-2 block text-xl tracking-[0.5px] text-[#00373e]"
                    htmlFor="contact-message"
                  >
                    Message
                  </label>
                  <div className="relative">
                    <textarea
                      id="contact-message"
                      rows={4}
                      placeholder="Message"
                      className="w-full resize-none border-0 border-b border-[#00373e]/20 bg-transparent pb-2 text-xl text-[#00373e] placeholder:text-[#00373e]/20 focus:border-[#00373e] focus:outline-none"
                    />
                    <img
                      alt=""
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px w-full"
                      src={ASSETS.line1}
                    />
                  </div>
                </div>
                <div className="pt-2">
                  <PrimaryButton className="w-full max-w-none lg:w-full">
                    Send Message
                  </PrimaryButton>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col gap-8 lg:flex-row lg:items-stretch lg:gap-6">
          <div className="flex flex-1 flex-col justify-between rounded-[50px] bg-white p-10 lg:max-w-[570px]">
            <div>
              <p className="text-[40px] font-bold capitalize tracking-[0.5px] text-[#00373e]">
                Solus
              </p>
              <div className="mt-10 grid grid-cols-2 gap-x-12 gap-y-3 text-lg tracking-[0.5px] text-[#00373e]">
                <a className="hover:underline" href="#about">
                  About
                </a>
                <a className="hover:underline" href="#">
                  Instagram
                </a>
                <a className="hover:underline" href="#services">
                  Services
                </a>
                <a className="hover:underline" href="#">
                  Facebook
                </a>
                <a className="hover:underline" href="#therapists">
                  Therapists
                </a>
                <a className="hover:underline" href="#">
                  YouTube
                </a>
                <a className="hover:underline" href="#resources">
                  Resources
                </a>
                <a className="hover:underline" href="#">
                  LinkedIn
                </a>
                <a className="hover:underline" href="#contact">
                  Contact
                </a>
                <a className="hover:underline" href="#">
                  Terms of use
                </a>
                <span />
                <a className="hover:underline" href="#">
                  Privacy Policy
                </a>
              </div>
            </div>
            <p className="mt-12 text-lg text-[#b8b8b8]">
              © [2035] Solus. All rights reserved.
            </p>
          </div>

          <div className="relative flex flex-1 overflow-hidden rounded-[50px] bg-[#00373e] p-10 lg:min-h-[460px] lg:max-w-[620px] lg:p-12">
            <div className="relative z-10 flex max-w-[295px] flex-col justify-center">
              <p className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
                Find Support, Guidance, and Balance.
              </p>
              <button
                type="button"
                className="relative mt-10 inline-flex h-[54px] w-full max-w-[480px] items-center justify-center rounded-[100px] bg-white px-10 text-[20px] font-semibold capitalize tracking-[0.5px] text-[#00373e]"
              >
                Find Support now
              </button>
            </div>
            <div className="pointer-events-none absolute -bottom-4 -right-4 h-64 w-56 lg:right-0 lg:top-8 lg:h-[244px] lg:w-[228px]">
              <img
                alt=""
                className="h-full w-full object-contain"
                src={ASSETS.illustration7}
              />
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
