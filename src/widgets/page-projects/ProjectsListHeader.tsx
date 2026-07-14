import { ArrowLeft, ChevronDown, Layers, LayoutTemplate, Plus, Square } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui";
import { APP_DROPDOWN_CONTENT_CLASS, APP_DROPDOWN_MENU_ITEM_CLASS } from "@/widgets/header/app-dropdown-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

type ProjectsListHeaderProps = {
  createDisabled?: boolean;
  createPending?: boolean;
  showBackToEditor?: boolean;
  templatePickerDisabled?: boolean;
  onBackToEditor?: () => void;
  onCreateBaseClick?: () => void;
  onCreateBlankClick?: () => void;
  onTemplatePickerClick?: () => void;
};

const NEW_PROJECT_MENU_CONTENT_CLASS = cn(APP_DROPDOWN_CONTENT_CLASS, "w-auto min-w-max");
const NEW_PROJECT_MENU_ITEM_CLASS = cn(APP_DROPDOWN_MENU_ITEM_CLASS, "py-2.5 whitespace-nowrap");

export const ProjectsListHeader = ({
  createDisabled = false,
  createPending = false,
  templatePickerDisabled = false,
  onBackToEditor,
  onCreateBlankClick,
  onCreateBaseClick,
  onTemplatePickerClick,
  showBackToEditor = false,
}: ProjectsListHeaderProps) => {
  const createMenuDisabled = createDisabled || createPending;
  const templateMenuDisabled = createMenuDisabled || templatePickerDisabled;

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
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <PrimaryButton
            aria-haspopup="menu"
            className="h-10! min-w-0! px-6! text-base! font-medium!"
            disabled={createMenuDisabled}
            loading={createPending}
          >
            <Plus aria-hidden className="size-4 shrink-0" />
            New project
            <ChevronDown aria-hidden className="size-4 shrink-0 opacity-80" />
          </PrimaryButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={NEW_PROJECT_MENU_CONTENT_CLASS} sideOffset={8}>
          <DropdownMenuItem
            className={NEW_PROJECT_MENU_ITEM_CLASS}
            disabled={createMenuDisabled}
            onSelect={onCreateBlankClick}
          >
            <Square aria-hidden className="size-4" />
            New blank project
          </DropdownMenuItem>
          <DropdownMenuItem
            className={NEW_PROJECT_MENU_ITEM_CLASS}
            disabled={createMenuDisabled}
            onSelect={onCreateBaseClick}
          >
            <Layers aria-hidden className="size-4" />
            New base project
          </DropdownMenuItem>
          <DropdownMenuItem
            className={NEW_PROJECT_MENU_ITEM_CLASS}
            disabled={templateMenuDisabled}
            onSelect={onTemplatePickerClick}
          >
            <LayoutTemplate aria-hidden className="size-4" />
            New from template
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
