export type ProjectCardPreviewState = "image" | "placeholder" | "skeleton";

export function resolveProjectCardPreviewState(input: {
  previewFailed: boolean;
  previewLoading: boolean;
  previewUrl?: string;
}): ProjectCardPreviewState {
  if (input.previewUrl) {
    return "image";
  }

  if (input.previewLoading || !input.previewFailed) {
    return "skeleton";
  }

  return "placeholder";
}
