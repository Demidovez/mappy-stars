import { ArrowLeft, Plus } from "lucide-react";

import { Button } from "@/shared/ui";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

type ProjectsListHeaderProps = {
  createDisabled?: boolean;
  createPending?: boolean;
  showBackToEditor?: boolean;
  onBackToEditor?: () => void;
  onCreateClick?: () => void;
};

export const ProjectsListHeader = ({
  createDisabled = false,
  createPending = false,
  onBackToEditor,
  onCreateClick,
  showBackToEditor = false,
}: ProjectsListHeaderProps) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {showBackToEditor ? (
          <Button
            aria-label="Back to editor"
            className="size-9 shrink-0 rounded-xl text-foreground hover:bg-foreground/10"
            onClick={onBackToEditor}
            size="icon"
            type="button"
            variant="ghost"
          >
            <ArrowLeft aria-hidden className="size-5 shrink-0" strokeWidth={2.5} />
          </Button>
        ) : null}
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
      </div>
      <PrimaryButton
        className="h-10! min-w-0! px-6! text-base! font-medium!"
        disabled={createDisabled || createPending}
        loading={createPending}
        onClick={onCreateClick}
      >
        <Plus aria-hidden className="size-4 shrink-0" />
        New project
      </PrimaryButton>
    </div>
  );
};
