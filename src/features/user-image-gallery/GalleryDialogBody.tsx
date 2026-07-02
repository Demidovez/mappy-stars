"use client";

import { ScrollArea } from "@/shared/ui";
import { APP_DIALOG_DESCRIPTION_CLASS } from "@/widgets/header/app-dialog-styles";

import { EmptyGalleryIllustration } from "./EmptyGalleryIllustration";
import { GalleryImageCard } from "./GalleryImageCard";
import { GalleryImageCardSkeleton } from "./GalleryImageCardSkeleton";
import { GalleryToolbar } from "./GalleryToolbar";
import { GalleryToolbarSkeleton } from "./GalleryToolbarSkeleton";
import { GALLERY_SKELETON_COUNT, type GalleryCardLabels } from "./user-image-gallery-dialog.types";

import type { UserImageSummary } from "@/shared/api/types";
import type { GalleryListSortOption } from "@/shared/lib/gallery-list-view";

type GalleryDialogBodyProps = {
  availableTypes: string[];
  cardLabels: GalleryCardLabels;
  emptyLabel: string;
  enabledTypes: ReadonlySet<string>;
  isEmpty: boolean;
  listLoading: boolean;
  previewById: Record<string, string>;
  previewLoadingIds: Record<string, boolean>;
  searchQuery: string;
  showNoResults: boolean;
  showToolbar: boolean;
  sortOption: GalleryListSortOption;
  sortOptions: Array<{ label: string; value: GalleryListSortOption }>;
  toolbarLabels: {
    noResultsLabel: string;
    searchPlaceholder: string;
    sortLabel: string;
    typeFilterAriaLabel: string;
  };
  visibleItems: UserImageSummary[];
  allowedTypeExtensions?: readonly string[];
  onDelete: (image: UserImageSummary) => void;
  onOpenChange: (open: boolean) => void;
  onRename: (image: UserImageSummary) => void;
  onSearchQueryChange: (query: string) => void;
  onSortOptionChange: (sort: GalleryListSortOption) => void;
  onToggleType: (extension: string, enabled: boolean) => void;
  onSelectImage?: (imageId: string) => void;
};

export const GalleryDialogBody = ({
  allowedTypeExtensions,
  availableTypes,
  enabledTypes,
  isEmpty,
  listLoading,
  showToolbar,
  toolbarLabels,
  searchQuery,
  onSearchQueryChange,
  sortOption,
  onSortOptionChange,
  sortOptions,
  showNoResults,
  emptyLabel,
  visibleItems,
  cardLabels,
  previewById,
  previewLoadingIds,
  onDelete,
  onOpenChange,
  onRename,
  onSelectImage,
  onToggleType,
}: GalleryDialogBodyProps) => {
  return (
    <>
      {showToolbar ? (
        <div className="shrink-0 px-8 py-3 sm:px-10">
          <GalleryToolbar
            allowedTypeExtensions={allowedTypeExtensions}
            availableTypes={availableTypes}
            enabledTypes={enabledTypes}
            noResultsLabel={toolbarLabels.noResultsLabel}
            onSearchQueryChange={onSearchQueryChange}
            onSortOptionChange={onSortOptionChange}
            onToggleType={onToggleType}
            searchPlaceholder={toolbarLabels.searchPlaceholder}
            searchQuery={searchQuery}
            showNoResults={showNoResults}
            sortLabel={toolbarLabels.sortLabel}
            sortOption={sortOption}
            sortOptions={sortOptions}
            typeFilterAriaLabel={toolbarLabels.typeFilterAriaLabel}
          />
        </div>
      ) : listLoading ? (
        <div className="shrink-0 px-8 py-3 sm:px-10">
          <GalleryToolbarSkeleton />
        </div>
      ) : null}

      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
        {isEmpty ? (
          <div className="flex h-full flex-col items-center justify-center gap-6 px-8 text-center sm:px-10">
            <p className={APP_DIALOG_DESCRIPTION_CLASS}>{emptyLabel}</p>
            <EmptyGalleryIllustration className="h-auto w-40 text-muted-foreground/35" />
          </div>
        ) : (
          <ScrollArea className="absolute inset-0 h-full">
            <div className="px-8 py-4 sm:px-10">
              {listLoading ? (
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {Array.from({ length: GALLERY_SKELETON_COUNT }, (_, index) => (
                    <GalleryImageCardSkeleton key={index} />
                  ))}
                </div>
              ) : showNoResults ? null : (
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {visibleItems.map((img) => (
                    <GalleryImageCard
                      deleteLabel={cardLabels.deleteLabel}
                      downloadLabel={cardLabels.downloadLabel}
                      img={img}
                      key={img.id}
                      menuAriaLabel={cardLabels.menuAriaLabel}
                      onDelete={onDelete}
                      onOpenChange={onOpenChange}
                      onRename={onRename}
                      onSelectImage={onSelectImage}
                      previewLoading={Boolean(previewLoadingIds[img.id])}
                      previewSrc={previewById[img.id]}
                      renameLabel={cardLabels.renameLabel}
                      selectLabel={cardLabels.selectLabel}
                    />
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </div>
    </>
  );
};
