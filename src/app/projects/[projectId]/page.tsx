"use client";

import { Loader2Icon } from "lucide-react";
import { useParams } from "next/navigation";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { useLocale } from "@/shared/lib/i18n";
import { ProjectEditorContent } from "@/widgets/page-project-editor/ProjectEditorContent";

export default function ProjectEditorPage() {
  const params = useParams();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { isAuthorized, isChecking } = useRequireAuth({ projectId });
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

  return <ProjectEditorContent />;
}
