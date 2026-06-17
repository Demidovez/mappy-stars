"use client";

import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { consumeGumroadReturnPath } from "@/shared/lib/gumroad-return";

/** Gumroad lands here after pay; we send the user back to the page they started checkout from. */
export default function PurchaseReturnPage() {
  const router = useRouter();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) {
      return;
    }

    handledRef.current = true;

    const saved = consumeGumroadReturnPath();
    const fallback = "/projects";
    const target = saved?.startsWith("/") ? saved : fallback;
    const url = new URL(target, window.location.origin);

    url.searchParams.set("purchase", "success");
    router.replace(url.pathname + url.search + url.hash);
  }, [router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
      <Loader2Icon aria-hidden className="size-6 animate-spin" />
    </div>
  );
}
