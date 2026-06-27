"use client";

import { Layers, LayoutGrid, Plus, SlidersHorizontal } from "lucide-react";
import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Badge, Button } from "@/shared/ui";

import { type MobileEditorPanel } from "./editor-layout-types";

type MobileEditorBottomNavProps = {
  activePanel: MobileEditorPanel;
  selectedCount: number;
  onPanelChange: (panel: MobileEditorPanel) => void;
};

const NAV_BUTTON_CLASS =
  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium leading-none";

export const MobileEditorBottomNav = ({ activePanel, selectedCount, onPanelChange }: MobileEditorBottomNavProps) => {
  const { t } = useLocale();

  const handleCanvasClick = useCallback(() => {
    onPanelChange(null);
  }, [onPanelChange]);

  const handleLayersClick = useCallback(() => {
    onPanelChange("layers");
  }, [onPanelChange]);

  const handleAddClick = useCallback(() => {
    onPanelChange("add");
  }, [onPanelChange]);

  const handlePropertiesClick = useCallback(() => {
    onPanelChange("properties");
  }, [onPanelChange]);

  return (
    <nav
      aria-label={t("mobileEditorBottomNavAria")}
      className="editor-mobile-bottom-nav pointer-events-auto relative z-10 flex shrink-0 items-stretch gap-0.5 border-t border-border bg-background/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
    >
      <Button
        aria-current={activePanel === null ? "page" : undefined}
        className={cn(NAV_BUTTON_CLASS, activePanel === null && "bg-muted text-foreground")}
        onClick={handleCanvasClick}
        type="button"
        variant="ghost"
      >
        <LayoutGrid aria-hidden className="size-5 shrink-0" />
        <span>{t("mobileEditorTabCanvas")}</span>
      </Button>

      <Button
        aria-current={activePanel === "layers" ? "page" : undefined}
        className={cn(NAV_BUTTON_CLASS, activePanel === "layers" && "bg-muted text-foreground")}
        onClick={handleLayersClick}
        type="button"
        variant="ghost"
      >
        <Layers aria-hidden className="size-5 shrink-0" />
        <span>{t("mobileEditorTabLayers")}</span>
      </Button>

      <Button
        aria-current={activePanel === "add" ? "page" : undefined}
        className={cn(NAV_BUTTON_CLASS, activePanel === "add" && "bg-muted text-foreground")}
        onClick={handleAddClick}
        type="button"
        variant="ghost"
      >
        <Plus aria-hidden className="size-5 shrink-0" />
        <span>{t("mobileEditorTabAdd")}</span>
      </Button>

      <Button
        aria-current={activePanel === "properties" ? "page" : undefined}
        className={cn(NAV_BUTTON_CLASS, "relative", activePanel === "properties" && "bg-muted text-foreground")}
        onClick={handlePropertiesClick}
        type="button"
        variant="ghost"
      >
        <SlidersHorizontal aria-hidden className="size-5 shrink-0" />
        <span>{t("mobileEditorTabProperties")}</span>
        {selectedCount > 0 ? (
          <Badge className="absolute top-0.5 right-2 min-w-4 px-1 py-0 text-[9px]" variant="secondary">
            {selectedCount}
          </Badge>
        ) : null}
      </Button>
    </nav>
  );
};
