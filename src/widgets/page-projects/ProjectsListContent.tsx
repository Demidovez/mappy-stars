"use client";

import { useProjectsListAuth } from "./hooks/useProjectsListAuth";
import { useProjectsListCardActions } from "./hooks/useProjectsListCardActions";
import { useProjectsListCreate } from "./hooks/useProjectsListCreate";
import { useProjectsListData } from "./hooks/useProjectsListData";
import { useProjectsListDialogs } from "./hooks/useProjectsListDialogs";
import { useProjectsListFilters } from "./hooks/useProjectsListFilters";
import { useProjectsListPreviews } from "./hooks/useProjectsListPreviews";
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
    handleCreateProjectHeaderClick,
    plusUpgradeOpen,
    setPlusUpgradeRequested,
    showProjectsPlusUpgrade,
  } = useProjectsListCreate({
    backToEditorProjectId,
    hasPlusPlan,
    projectsLength: projects.length,
    runWithAuth,
    subscriptionTier,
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

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <ProjectsListHeader
          createDisabled={isLoadingProjects}
          createPending={createPending}
          onBackToEditor={handleBackToEditor}
          onCreateClick={handleCreateProjectHeaderClick}
          showBackToEditor={showBackToEditor}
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
          onRetryLoad={handleRetryLoad}
          onSearchQueryChange={handleSearchQueryChange}
          onSortOptionChange={handleSortOptionChange}
          previewById={previewById}
          previewFailedIds={previewFailedIds}
          previewLoadingIds={previewLoadingIds}
          searchQuery={searchQuery}
          showSearchNoResults={showSearchNoResults}
          showToolbar={showProjectsToolbar}
          sortOption={sortOption}
          sortOptions={sortOptions}
          visibleProjects={visibleProjects}
        />

        <ProjectsListDialogs
          deleteOpen={deleteTarget !== null}
          deleteProjectName={deleteTarget?.name}
          deleteSaving={deleteSaving}
          onDeleteCancel={handleDeleteCancelClick}
          onDeleteConfirm={handleDeleteConfirmClick}
          onDeleteOpenChange={handleDeleteDialogOpenChange}
          onPlusUpgradeOpenChange={setPlusUpgradeRequested}
          onRenameCancel={handleRenameCancelClick}
          onRenameNameChange={handleRenameNameChange}
          onRenameOpenChange={handleRenameDialogOpenChange}
          onRenameSave={handleRenameSaveClick}
          plusUpgradeOpen={plusUpgradeOpen}
          renameError={projectDialogError}
          renameName={renameName}
          renameOpen={renameTarget !== null}
          renameSaving={renameSaving}
          soleProjectId={projects.length === 1 ? (projects[0]?.id ?? null) : null}
        />
      </div>
    </div>
  );
};
