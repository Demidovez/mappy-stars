import { Search, X } from "lucide-react";
import { useCallback } from "react";

import { type GalleryListSortOption } from "@/shared/lib/gallery-list-view";
import { useLocale } from "@/shared/lib/i18n";
import { Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import {
  APP_DROPDOWN_SELECT_CONTENT_CLASS,
  APP_DROPDOWN_SELECT_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import { galleryRestrictsTypeExtensions } from "./gallery-type-restrictions";
import { GalleryTypeFilter } from "./GalleryTypeFilter";

type GalleryToolbarProps = {
  availableTypes: string[];
  enabledTypes: ReadonlySet<string>;
  noResultsLabel: string;
  searchPlaceholder: string;
  searchQuery: string;
  showNoResults: boolean;
  sortLabel: string;
  sortOption: GalleryListSortOption;
  sortOptions: Array<{ label: string; value: GalleryListSortOption }>;
  typeFilterAriaLabel: string;
  allowedTypeExtensions?: readonly string[];
  onSearchQueryChange: (query: string) => void;
  onSortOptionChange: (sort: GalleryListSortOption) => void;
  onToggleType: (extension: string, enabled: boolean) => void;
};

export const GalleryToolbar = ({
  allowedTypeExtensions,
  availableTypes,
  enabledTypes,
  searchQuery,
  onSearchQueryChange,
  sortOption,
  onSortOptionChange,
  sortOptions,
  sortLabel,
  searchPlaceholder,
  showNoResults,
  noResultsLabel,
  typeFilterAriaLabel,
  onToggleType,
}: GalleryToolbarProps) => {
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
      <div className="projects-list-toolbar__layout">
        <div className="projects-list-toolbar__search rounded-xl border border-border bg-card px-3 py-1">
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
              aria-label={t("imageGallerySearchClear")}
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
              className="h-9 w-auto min-w-0 border-0 bg-transparent px-2 text-[15px] font-medium tracking-[0.5px] text-foreground shadow-none focus-visible:ring-0"
            >
              <SelectValue placeholder={sortLabel} />
            </SelectTrigger>
            <SelectContent
              align="end"
              className={APP_DROPDOWN_SELECT_CONTENT_CLASS}
              fitContent
              portalled={false}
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

      {galleryRestrictsTypeExtensions(allowedTypeExtensions) ? null : (
        <GalleryTypeFilter
          ariaLabel={typeFilterAriaLabel}
          enabledTypes={enabledTypes}
          onToggleType={onToggleType}
          types={availableTypes}
        />
      )}

      {showNoResults ? <p className="text-center text-sm text-muted-foreground">{noResultsLabel}</p> : null}
    </div>
  );
};
