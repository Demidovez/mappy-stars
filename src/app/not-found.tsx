import Link from "next/link";

import { buildNotFoundMetadata } from "@/shared/lib/site-metadata";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

import type { Metadata } from "next";

export function generateMetadata(): Metadata {
  return buildNotFoundMetadata();
}

export default function NotFoundPage() {
  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <main className="mx-auto flex min-h-screen max-w-[480px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="text-sm font-medium tracking-[0.4px] text-[#00373e]/60">404</p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">Page not found</h1>
        <p className="mt-4 text-[17px] leading-relaxed tracking-[0.3px] text-[#00373e]/80">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          className="mt-8 inline-flex h-[54px] items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[18px] font-semibold tracking-[0.5px] text-[#f7f6f4] transition-colors duration-200 ease-out hover:bg-[#00373e]/90"
          href="/"
        >
          Back to home
        </Link>
      </main>
    </div>
  );
}
