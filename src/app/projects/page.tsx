"use client";

import { Loader2Icon } from "lucide-react";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { useLocale } from "@/shared/lib/i18n";
import { ProjectsListContent } from "@/widgets/page-projects/ProjectsListContent";

export default function ProjectsListPage() {
  const { isAuthorized, isChecking } = useRequireAuth();
  const { t } = useLocale();

  if (isChecking || !isAuthorized) {
    return (
      <div
        aria-label={t("loading")}
        className="flex h-full min-h-0 flex-1 items-center justify-center overflow-y-auto scrollbar-thin"
        role="status"
      >
        <Loader2Icon aria-hidden className="size-8 animate-spin text-muted-foreground motion-reduce:animate-none" />
      </div>
    );
  }

  return <ProjectsListContent />;
}
