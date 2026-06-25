function isUnknownThumbStorageFileIdColumnError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return message.includes("thumbstoragefileid") && message.includes("unknown attribute");
}

let thumbStorageFileIdColumnSupported: boolean | null = null;

export function isThumbStorageFileIdColumnSupported(): boolean {
  return thumbStorageFileIdColumnSupported !== false;
}

export function markThumbStorageFileIdColumnUnsupported(error: unknown): boolean {
  if (!isUnknownThumbStorageFileIdColumnError(error)) {
    return false;
  }

  if (thumbStorageFileIdColumnSupported !== false) {
    console.warn(
      "[user-images] Appwrite table user_images is missing optional column thumbStorageFileId; thumb ids will not be persisted until the column is added",
    );
  }

  thumbStorageFileIdColumnSupported = false;

  return true;
}
