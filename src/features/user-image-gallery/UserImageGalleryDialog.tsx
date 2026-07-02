"use client";

import { useLocale } from "@/shared/lib/i18n";
import { Dialog, DialogContent } from "@/shared/ui";
import { APP_DIALOG_GALLERY_SHELL_CLASS } from "@/widgets/header/app-dialog-styles";

import { GalleryDeleteDialog } from "./GalleryDeleteDialog";
import { GalleryDialogBody } from "./GalleryDialogBody";
import { GalleryDialogHeader } from "./GalleryDialogHeader";
import { GalleryPlusUpgradeDialog } from "./GalleryPlusUpgradeDialog";
import { GalleryRenameDialog } from "./GalleryRenameDialog";
import { useUserImageGalleryDialog } from "./use-user-image-gallery-dialog";

import type { UserImageGalleryDialogProps } from "./user-image-gallery-dialog.types";

export const UserImageGalleryDialog = ({
  open,
  onOpenChange,
  allowedTypeExtensions,
  onSelectImage,
}: UserImageGalleryDialogProps) => {
  const { t } = useLocale();
  const gallery = useUserImageGalleryDialog({ allowedTypeExtensions, onOpenChange, open });

  const dialogTitle = onSelectImage
    ? allowedTypeExtensions?.length === 1 && allowedTypeExtensions[0] === "svg"
      ? t("imageGalleryPickSvgTitle")
      : t("imageGalleryPickTitle")
    : t("imageGalleryTitle");

  return (
    <>
      <Dialog onOpenChange={gallery.handleDialogOpenChange} open={open}>
        <DialogContent
          className={APP_DIALOG_GALLERY_SHELL_CLASS}
          closeButtonClassName="top-5 right-6 sm:right-8"
          showCloseButton
        >
          <GalleryDialogHeader
            description={dialogTitle}
            fileInputRef={gallery.fileInputRef}
            listLoading={gallery.listLoading}
            onFileInputChange={gallery.handleFileInputChange}
            onUploadClick={gallery.handleUploadButtonClick}
            title={dialogTitle}
            uploadAccept={gallery.uploadAccept}
            uploading={gallery.uploading}
            uploadLabel={t("imageGalleryUpload")}
          />

          <GalleryDialogBody
            allowedTypeExtensions={allowedTypeExtensions}
            availableTypes={gallery.availableTypes}
            cardLabels={gallery.cardLabels}
            emptyLabel={t("imageGalleryEmpty")}
            enabledTypes={gallery.enabledTypes}
            isEmpty={gallery.isEmpty}
            listLoading={gallery.listLoading}
            onDelete={gallery.setDeleteTarget}
            onOpenChange={onOpenChange}
            onRename={gallery.openRename}
            onSearchQueryChange={gallery.setSearchQuery}
            onSelectImage={onSelectImage}
            onSortOptionChange={gallery.setSortOption}
            onToggleType={gallery.toggleTypeFilter}
            previewById={gallery.previewById}
            previewLoadingIds={gallery.previewLoadingIds}
            searchQuery={gallery.searchQuery}
            showNoResults={gallery.showNoResults}
            showToolbar={gallery.showToolbar}
            sortOption={gallery.sortOption}
            sortOptions={gallery.sortOptions}
            toolbarLabels={gallery.toolbarLabels}
            visibleItems={gallery.visibleItems}
          />
        </DialogContent>
      </Dialog>

      <GalleryRenameDialog
        mimeType={gallery.renameDialog.target?.mimeType ?? "image/png"}
        onCancel={gallery.renameDialog.onCancel}
        onOpenChange={gallery.renameDialog.onOpenChange}
        onSave={gallery.renameDialog.onSave}
        onValueChange={gallery.renameDialog.onInputChange}
        open={gallery.renameDialog.open}
        saving={gallery.renameDialog.saving}
        value={gallery.renameDialog.value}
      />

      <GalleryDeleteDialog
        loading={gallery.deleteDialog.loading}
        onCancel={gallery.deleteDialog.onCancel}
        onConfirm={gallery.deleteDialog.onConfirm}
        onOpenChange={gallery.deleteDialog.onOpenChange}
        open={gallery.deleteDialog.open}
      />

      <GalleryPlusUpgradeDialog onOpenChange={gallery.setPlusDialogOpen} open={gallery.plusDialogOpen} />
    </>
  );
};
