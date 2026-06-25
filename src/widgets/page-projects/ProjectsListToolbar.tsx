import { Search, X } from "lucide-react";
import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { type ProjectsListSortOption } from "@/shared/lib/projects-list-view";
import { Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import {
  APP_DROPDOWN_SELECT_CONTENT_CLASS,
  APP_DROPDOWN_SELECT_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

type ProjectsListToolbarProps = {
  noResultsLabel: string;
  searchPlaceholder: string;
  searchQuery: string;
  showNoResults: boolean;
  sortLabel: string;
  sortOption: ProjectsListSortOption;
  sortOptions: Array<{ label: string; value: ProjectsListSortOption }>;
  onSearchQueryChange: (query: string) => void;
  onSortOptionChange: (sort: ProjectsListSortOption) => void;
};

export const ProjectsListToolbar = ({
  searchQuery,
  onSearchQueryChange,
  sortOption,
  onSortOptionChange,
  sortOptions,
  sortLabel,
  searchPlaceholder,
  showNoResults,
  noResultsLabel,
}: ProjectsListToolbarProps) => {
  const { t } = useLocale();

  const handleSearchChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onSearchQueryChange(event.target.value);
    },
    [onSearchQueryChange],
  );

  const handleClearSearch = useCallback(() => {
    onSearchQueryChange("");
  }, [onSearchQueryChange]);

  const showClearSearch = searchQuery.length > 0;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-card px-4 py-2">
        <div className="projects-list-toolbar__layout">
          <div className="projects-list-toolbar__search">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label={searchPlaceholder}
              className="border-0 bg-transparent pr-10 pl-8 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              onChange={handleSearchChange}
              placeholder={searchPlaceholder}
              role="searchbox"
              type="search"
              value={searchQuery}
            />
            {showClearSearch ? (
              <button
                aria-label={t("projectsSearchClear")}
                className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-foreground transition-colors hover:bg-foreground/10"
                onClick={handleClearSearch}
                type="button"
              >
                <X aria-hidden className="size-5" strokeWidth={2.5} />
              </button>
            ) : null}
          </div>

          <div className="projects-list-toolbar__sort">
            <Select onValueChange={onSortOptionChange} value={sortOption}>
              <SelectTrigger
                aria-label={sortLabel}
                className="h-auto w-auto min-w-0 shrink-0 justify-start gap-1 border-0 bg-transparent px-0 py-0 pl-0 pr-0 text-[15px] tracking-[0.5px] text-foreground shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent [&_svg]:text-foreground"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                align="end"
                className={APP_DROPDOWN_SELECT_CONTENT_CLASS}
                fitContent
                position="popper"
                side="bottom"
                sideOffset={8}
              >
                {sortOptions.map((option) => (
                  <SelectItem className={APP_DROPDOWN_SELECT_ITEM_CLASS} key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {showNoResults ? <p className="text-sm text-muted-foreground">{noResultsLabel}</p> : null}
    </div>
  );
};
