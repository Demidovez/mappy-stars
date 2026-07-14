export function resolveDisplayCustomHeightLocked(params: {
  customEditorOpen: boolean;
  customHeightLocked: boolean;
  heightLockUserTouched: boolean;
  posterHeightCmStr: string;
  posterWidthCmStr: string;
  showCustomFields: boolean;
}): boolean {
  const shouldAutoUnlockHeight =
    params.showCustomFields && !params.customEditorOpen && params.posterWidthCmStr !== params.posterHeightCmStr;

  if (shouldAutoUnlockHeight && !params.heightLockUserTouched) {
    return false;
  }

  return params.customHeightLocked;
}
