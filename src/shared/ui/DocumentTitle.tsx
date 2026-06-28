"use client";

import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";

type DocumentTitleProps = {
  title: string;
};

export const DocumentTitle = ({ title }: DocumentTitleProps) => {
  useDocumentTitle(title);

  return null;
};
