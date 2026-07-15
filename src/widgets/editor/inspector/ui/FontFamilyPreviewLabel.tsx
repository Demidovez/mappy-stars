"use client";

import { type FontFamilyPreviewLabelProps, FontFamilyPreviewLabelView } from "./FontFamilyPreviewLabelView";

export const FontFamilyPreviewLabel = ({ className, compact, family }: FontFamilyPreviewLabelProps) => {
  return <FontFamilyPreviewLabelView className={className} compact={compact} family={family} key={family} />;
};
