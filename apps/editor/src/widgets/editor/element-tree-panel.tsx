import { Badge, Button } from "@mappy-stars/ui";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { EditorElement, ElementType } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

interface ElementTreePanelProps {
  elements: EditorElement[];
  selectedElementId: string | null;
  onSelect: (elementId: string) => void;
  onAdd: (elementType: ElementType) => void;
  onReorder: (elementId: string, direction: "up" | "down") => void;
  onRemove: (elementId: string) => void;
}

export function ElementTreePanel({
  elements,
  selectedElementId,
  onSelect,
  onAdd,
  onReorder,
  onRemove,
}: ElementTreePanelProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border rounded-2xl p-4 min-h-full transition-colors",
        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200",
      )}
    >
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
          {t("layers")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size={"sm"} onClick={() => onAdd("star-map")}>
            {t("addStarMap")}
          </Button>
          <Button size={"sm"} variant={"outline"} onClick={() => onAdd("date")}>
            {t("addDate")}
          </Button>
          <Button
            size={"sm"}
            variant={"outline"}
            onClick={() => onAdd("divider")}
          >
            {t("addDivider")}
          </Button>
          <Button size={"sm"} variant={"outline"} onClick={() => onAdd("text")}>
            {t("addText")}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {elements.map((element) => (
          <div
            key={element.id}
            role="button"
            tabIndex={0}
            className={cn(
              "border rounded-xl p-3 cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
              selectedElementId === element.id
                ? isDark
                  ? "bg-blue-900/30 border-blue-800"
                  : "bg-blue-50 border-blue-200"
                : isDark
                  ? "bg-slate-900 border-slate-800"
                  : "bg-white border-slate-200",
            )}
            onClick={() => onSelect(element.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                onSelect(element.id);
              }
            }}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold">{element.name}</p>
                <Badge variant={"secondary"} className="mt-1">
                  {element.type}
                </Badge>
              </div>
              <div className="flex flex-col gap-1">
                <Button
                  size={"sm"}
                  variant={"ghost"}
                  className="h-7 px-2 text-xs"
                  onClick={(event) => {
                    event.stopPropagation();
                    onReorder(element.id, "up");
                  }}
                >
                  {t("moveUp")}
                </Button>
                <Button
                  size={"sm"}
                  variant={"ghost"}
                  className="h-7 px-2 text-xs"
                  onClick={(event) => {
                    event.stopPropagation();
                    onReorder(element.id, "down");
                  }}
                >
                  {t("moveDown")}
                </Button>
                <Button
                  size={"sm"}
                  variant={"ghost"}
                  className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemove(element.id);
                  }}
                >
                  {t("delete")}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
