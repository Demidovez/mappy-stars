"use client";

import { useContext } from "react";

import { type ExportFormat } from "@/shared/lib/export-credit-pricing";

import { ExportReuseContext } from "./ExportReuseProvider";

export function useFreeReexportFormats(): readonly ExportFormat[] {
  return useContext(ExportReuseContext);
}
