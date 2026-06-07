"use client";

import { Suspense } from "react";

import { Skeleton } from "@/shared/ui";
import { AuthPageContent } from "@/widgets/page-auth/AuthPageContent";
import { CREAM, golosText } from "@/widgets/page-auth/constants";

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div
          className={`${golosText.className} min-h-screen overflow-x-clip px-4 py-10 text-[#00373e] antialiased sm:px-6`}
          style={{ backgroundColor: CREAM }}
        >
          <div className="mx-auto max-w-[480px] space-y-6">
            <Skeleton className="mx-auto h-[91px] w-full max-w-[1240px] rounded-3xl bg-[#00373e]/8" />
            <Skeleton className="h-[420px] w-full rounded-[50px] bg-white ring-1 ring-[#00373e]/10" />
          </div>
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
