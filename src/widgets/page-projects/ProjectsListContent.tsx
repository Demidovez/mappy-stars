"use client";

import { useQuery } from "@tanstack/react-query";

import { listProjectTemplates } from "@/shared/api";
import { queryKeys } from "@/shared/lib/query-keys";

import { useProjectsListAuth } from "./hooks/useProjectsListAuth";
import { useProjectsListCardActions } from "./hooks/useProjectsListCardActions";
import { useProjectsListCreate } from "./hooks/useProjectsListCreate";
import { useProjectsListCreateFromTemplate } from "./hooks/useProjectsListCreateFromTemplate";
import { useProjectsListData } from "./hooks/useProjectsListData";
import { useProjectsListDialogs } from "./hooks/useProjectsListDialogs";
import { useProjectsListFilters } from "./hooks/useProjectsListFilters";
import { useProjectsListPreviews } from "./hooks/useProjectsListPreviews";
import { useProjectsListTemplateActions } from "./hooks/useProjectsListTemplateActions";
import { ProjectsListBody } from "./ProjectsListBody";
import { ProjectsListDialogs } from "./ProjectsListDialogs";
import { ProjectsListHeader } from "./ProjectsListHeader";

export const ProjectsListContent = () => {
  const {
    backToEditorProjectId,
    hasPlusPlan,
    isLoadingProjects,
    loadError,
    projects,
    session,
    sessionUserId,
    showBackToEditor,
    subscriptionTier,
    updateProjectsCache,
    handleRetryLoad,
  } = useProjectsListData();

  const { runWithAuth } = useProjectsListAuth(sessionUserId);

  const {
    createPending,
    handleBackToEditor,
    handleCreateBaseHeaderClick,
    handleCreateBlankHeaderClick,
    plusUpgradeOpen,
    setPlusUpgradeRequested,
    showProjectsPlusUpgrade,
  } = useProjectsListCreate({
    backToEditorProjectId,
    hasPlusPlan,
    projectsLength: projects.length,
    runWithAuth,
    subscriptionTier,
    updateProjectsCache,
  });

  const {
    createFromTemplatePending,
    handleCreateFromTemplate,
    handleOpenTemplatePickerClick,
    handleTemplatePickerOpenChange,
    templatePickerOpen,
  } = useProjectsListCreateFromTemplate({
    hasPlusPlan,
    projectsLength: projects.length,
    runWithAuth,
    showProjectsPlusUpgrade,
    subscriptionTier,
    updateProjectsCache,
  });

  const projectTemplatesQuery = useQuery({
    queryKey: queryKeys.projectTemplates,
    queryFn: listProjectTemplates,
    staleTime: 60_000,
  });

  const {
    handleSearchQueryChange,
    handleSortOptionChange,
    searchQuery,
    showProjectsToolbar,
    showSearchNoResults,
    sortOption,
    sortOptions,
    visibleProjects,
  } = useProjectsListFilters(projects);

  const { previewById, previewFailedIds, previewLoadingIds } = useProjectsListPreviews({ projects: visibleProjects });

  const {
    deleteSaving,
    deleteTarget,
    handleCardDelete,
    handleCardRename,
    handleDeleteCancelClick,
    handleDeleteConfirmClick,
    handleDeleteDialogOpenChange,
    handleRenameCancelClick,
    handleRenameDialogOpenChange,
    handleRenameNameChange,
    handleRenameSaveClick,
    projectDialogError,
    renameName,
    renameSaving,
    renameTarget,
  } = useProjectsListDialogs({
    runWithAuth,
    session,
    updateProjectsCache,
  });

  const { duplicatingProjectId, handleCardDuplicate } = useProjectsListCardActions({
    hasPlusPlan,
    projectsLength: projects.length,
    runWithAuth,
    showProjectsPlusUpgrade,
    subscriptionTier,
    updateProjectsCache,
  });

  const {
    isAdmin,
    handleCardTemplate,
    handleTemplateCancel,
    handleTemplateDelete,
    handleTemplateDeleteConfirmDismiss,
    handleTemplateDescriptionChange,
    handleTemplateDialogOpenChange,
    handleTemplateDisabledChange,
    handleTemplateNameChange,
    handleTemplateSave,
    resolveTemplateLabel,
    templateDescription,
    templateDialogError,
    templateDialogMode,
    templateDialogOpen,
    templateDisabled,
    templateName,
    templateSaving,
  } = useProjectsListTemplateActions();

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <ProjectsListHeader
          createDisabled={isLoadingProjects}
          createPending={createPending}
          onBackToEditor={handleBackToEditor}
          onCreateBaseClick={handleCreateBaseHeaderClick}
          onCreateBlankClick={handleCreateBlankHeaderClick}
          onTemplatePickerClick={handleOpenTemplatePickerClick}
          showBackToEditor={showBackToEditor}
          templatePickerDisabled={createFromTemplatePending}
        />

        <ProjectsListBody
          deleteSaving={deleteSaving}
          duplicatingProjectId={duplicatingProjectId}
          isEmpty={projects.length === 0}
          isLoading={isLoadingProjects}
          loadError={loadError}
          onCardDelete={handleCardDelete}
          onCardDuplicate={handleCardDuplicate}
          onCardRename={handleCardRename}
          onCardTemplate={isAdmin ? handleCardTemplate : undefined}
          onRetryLoad={handleRetryLoad}
          onSearchQueryChange={handleSearchQueryChange}
          onSortOptionChange={handleSortOptionChange}
          previewById={previewById}
          previewFailedIds={previewFailedIds}
          previewLoadingIds={previewLoadingIds}
          resolveTemplateLabel={resolveTemplateLabel}
          searchQuery={searchQuery}
          showSearchNoResults={showSearchNoResults}
          showTemplateAction={isAdmin}
          showToolbar={showProjectsToolbar}
          sortOption={sortOption}
          sortOptions={sortOptions}
          visibleProjects={visibleProjects}
        />

        <ProjectsListDialogs
          createFromTemplatePending={createFromTemplatePending}
          deleteOpen={deleteTarget !== null}
          deleteProjectName={deleteTarget?.name}
          deleteSaving={deleteSaving}
          onCreateFromTemplate={handleCreateFromTemplate}
          onDeleteCancel={handleDeleteCancelClick}
          onDeleteConfirm={handleDeleteConfirmClick}
          onDeleteOpenChange={handleDeleteDialogOpenChange}
          onPlusUpgradeOpenChange={setPlusUpgradeRequested}
          onRenameCancel={handleRenameCancelClick}
          onRenameNameChange={handleRenameNameChange}
          onRenameOpenChange={handleRenameDialogOpenChange}
          onRenameSave={handleRenameSaveClick}
          onTemplateCancel={handleTemplateCancel}
          onTemplateDelete={handleTemplateDelete}
          onTemplateDeleteConfirmDismiss={handleTemplateDeleteConfirmDismiss}
          onTemplateDescriptionChange={handleTemplateDescriptionChange}
          onTemplateDialogOpenChange={handleTemplateDialogOpenChange}
          onTemplateDisabledChange={handleTemplateDisabledChange}
          onTemplateNameChange={handleTemplateNameChange}
          onTemplatePickerOpenChange={handleTemplatePickerOpenChange}
          onTemplateSave={handleTemplateSave}
          plusUpgradeOpen={plusUpgradeOpen}
          renameError={projectDialogError}
          renameName={renameName}
          renameOpen={renameTarget !== null}
          renameSaving={renameSaving}
          soleProjectId={projects.length === 1 ? (projects[0]?.id ?? null) : null}
          templateDescription={templateDescription}
          templateDialogError={templateDialogError}
          templateDialogMode={templateDialogMode}
          templateDialogOpen={templateDialogOpen}
          templateDisabled={templateDisabled}
          templateName={templateName}
          templatePickerOpen={templatePickerOpen}
          templatePickerTemplates={projectTemplatesQuery.data ?? []}
          templatePickerTemplatesLoading={projectTemplatesQuery.isLoading}
          templateSaving={templateSaving}
        />
      </div>
    </div>
  );
};
