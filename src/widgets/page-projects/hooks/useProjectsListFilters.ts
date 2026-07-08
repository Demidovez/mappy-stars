import { useCallback, useMemo, useState } from "react";

import { type ProjectSummary } from "@/shared/api";
import {
  DEFAULT_PROJECTS_LIST_SORT,
  prepareProjectsList,
  type ProjectsListSortOption,
} from "@/shared/lib/projects-list-view";

import { PROJECTS_LIST_SORT_OPTIONS } from "../projects-list-helpers";

export function useProjectsListFilters(projects: ProjectSummary[]) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<ProjectsListSortOption>(DEFAULT_PROJECTS_LIST_SORT);

  const visibleProjects = useMemo(
    () => prepareProjectsList(projects, searchQuery, sortOption),
    [projects, searchQuery, sortOption],
  );

  const showProjectsToolbar = projects.length > 0;
  const showSearchNoResults = showProjectsToolbar && visibleProjects.length === 0;

  const handleSearchQueryChange = useCallback(
    (query: string) => {
      setSearchQuery(query);
    },
    [setSearchQuery],
  );

  const handleSortOptionChange = useCallback(
    (sort: ProjectsListSortOption) => {
      setSortOption(sort);
    },
    [setSortOption],
  );

  return {
    handleSearchQueryChange,
    handleSortOptionChange,
    searchQuery,
    showProjectsToolbar,
    showSearchNoResults,
    sortOption,
    sortOptions: PROJECTS_LIST_SORT_OPTIONS,
    visibleProjects,
  };
}
