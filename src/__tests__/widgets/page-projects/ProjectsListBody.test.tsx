import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type ProjectSummary } from "@/shared/api";
import { ProjectsListBody } from "@/widgets/page-projects/ProjectsListBody";

const noop = () => {};

const baseProps = {
  deleteSaving: false,
  duplicatingProjectId: null,
  isEmpty: true,
  isLoading: false,
  loadError: null,
  onCardDelete: noop,
  onCardDuplicate: noop,
  onCardRename: noop,
  onRetryLoad: noop,
  onSearchQueryChange: noop,
  onSortOptionChange: noop,
  searchQuery: "",
  showSearchNoResults: false,
  showToolbar: false,
  sortOption: "updated-desc" as const,
  sortOptions: [{ label: "Last saved (newest)", value: "updated-desc" as const }],
  visibleProjects: [] as ProjectSummary[],
  previewById: {},
  previewFailedIds: {},
  previewLoadingIds: {},
};

describe("ProjectsListBody", () => {
  it("shows an error state with a working retry instead of the empty state when loading failed", () => {
    const onRetryLoad = vi.fn();

    // A failed load leaves isEmpty=true (no data), so the error must take precedence —
    // this is the regression the fix guards: a failed fetch masquerading as "no projects".
    const { getByRole, getByText, queryByText } = render(
      <ProjectsListBody {...baseProps} isEmpty loadError="Could not load your projects" onRetryLoad={onRetryLoad} />,
    );

    expect(getByText("Could not load your projects")).toBeInTheDocument();
    expect(queryByText("You have no projects yet")).not.toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: "Try again" }));
    expect(onRetryLoad).toHaveBeenCalledTimes(1);
  });

  it("shows the loading skeleton (not the empty state) while loading", () => {
    const { queryByText } = render(<ProjectsListBody {...baseProps} isEmpty isLoading />);

    expect(queryByText("You have no projects yet")).not.toBeInTheDocument();
  });

  it("shows the empty state only when there is no error and loading has settled", () => {
    const { getByText } = render(<ProjectsListBody {...baseProps} isEmpty isLoading={false} loadError={null} />);

    expect(getByText("You have no projects yet")).toBeInTheDocument();
  });
});
