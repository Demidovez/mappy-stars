import { type ProjectSummary } from "@/shared/api";
import { type ProjectsListSortOption } from "@/shared/lib/projects-list-view";
import { Button, Card, CardContent } from "@/shared/ui";

import { EmptyProjectsIllustration } from "./EmptyProjectsIllustration";
import { ProjectCard } from "./ProjectCard";
import { ProjectCardSkeleton } from "./ProjectCardSkeleton";
import { ProjectsListToolbar } from "./ProjectsListToolbar";
import { ProjectsListToolbarSkeleton } from "./ProjectsListToolbarSkeleton";

/** First grid row: 1 col (default), 2 cols (sm), 3 cols (xl). */
const ABOVE_FOLD_PROJECT_CARD_COUNT = 3;

type ProjectsListBodyProps = {
  deleteSaving: boolean;
  duplicatingProjectId: null | string;
  isEmpty: boolean;
  isLoading: boolean;
  loadError: null | string;
  previewById: Record<string, string>;
  previewFailedIds: Record<string, boolean>;
  previewLoadingIds: Record<string, boolean>;
  searchQuery: string;
  showSearchNoResults: boolean;
  showToolbar: boolean;
  sortOption: ProjectsListSortOption;
  sortOptions: Array<{ label: string; value: ProjectsListSortOption }>;
  visibleProjects: ProjectSummary[];
  showTemplateAction?: boolean;
  onCardDelete: (project: ProjectSummary) => void;
  onCardDuplicate: (project: ProjectSummary) => void;
  onCardRename: (project: ProjectSummary) => void;
  onRetryLoad: () => void;
  onSearchQueryChange: (query: string) => void;
  onSortOptionChange: (sort: ProjectsListSortOption) => void;
  onCardTemplate?: (project: ProjectSummary) => void;
  resolveTemplateLabel?: (projectId: string) => string;
};

/**
 * Renders the projects area below the header, choosing between four mutually
 * exclusive states via early returns (so a failed load surfaces an error with retry
 * instead of collapsing into the empty state).
 */
export const ProjectsListBody = (props: ProjectsListBodyProps) => {
  if (props.loadError) {
    return (
      <Card className="rounded-[50px] border-0 shadow-none ring-0">
        <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
          <p className="text-lg text-muted-foreground">{props.loadError}</p>
          <Button onClick={props.onRetryLoad} variant="outline">
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (props.isLoading) {
    return (
      <>
        <ProjectsListToolbarSkeleton />
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <ProjectCardSkeleton key={index} />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      {props.showToolbar ? (
        <ProjectsListToolbar
          noResultsLabel="No projects match your search"
          onSearchQueryChange={props.onSearchQueryChange}
          onSortOptionChange={props.onSortOptionChange}
          searchPlaceholder="Search projects"
          searchQuery={props.searchQuery}
          showNoResults={props.showSearchNoResults}
          sortLabel="Sort projects"
          sortOption={props.sortOption}
          sortOptions={props.sortOptions}
        />
      ) : null}

      {props.isEmpty ? (
        <Card className="rounded-[50px] border-0 shadow-none ring-0">
          <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
            <p className="text-lg text-muted-foreground">You have no projects yet</p>
            <EmptyProjectsIllustration className="h-auto w-40 text-muted-foreground/35" />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {props.visibleProjects.map((project, index) => (
            <ProjectCard
              deleteLabel="Delete project"
              deleteSaving={props.deleteSaving}
              duplicateLabel="Duplicate project"
              duplicatingProjectId={props.duplicatingProjectId}
              key={project.id}
              lastSavedLabel="Last saved"
              menuAriaLabel="Project menu"
              onDelete={props.onCardDelete}
              onDuplicate={props.onCardDuplicate}
              onRename={props.onCardRename}
              onTemplate={props.onCardTemplate}
              previewFailed={Boolean(props.previewFailedIds[project.id])}
              previewLoading={Boolean(props.previewLoadingIds[project.id])}
              previewUrl={props.previewById[project.id]}
              priority={index < ABOVE_FOLD_PROJECT_CARD_COUNT}
              project={project}
              renameLabel="Rename"
              showTemplateAction={props.showTemplateAction}
              templateLabel={props.resolveTemplateLabel?.(project.id)}
            />
          ))}
        </div>
      )}
    </>
  );
};
