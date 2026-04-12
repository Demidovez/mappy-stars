import { type EditorElement, type ElementType } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
} from "@/shared/ui";

interface ElementTreePanelProps {
  projectName: string;
  subscriptionTier: string | null;
  isDirty: boolean;
  lastSavedAt: string | null;
  feedback: string | null;
  error: string | null;
  onSave: () => void;
  isSaving: boolean;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  elements: EditorElement[];
  selectedElementId: string | null;
  onSelect: (elementId: string) => void;
  onAdd: (elementType: ElementType) => void;
  onReorder: (elementId: string, direction: "up" | "down") => void;
  onRemove: (elementId: string) => void;
}

export function ElementTreePanel({
  projectName,
  subscriptionTier,
  isDirty,
  lastSavedAt,
  feedback,
  error,
  onSave,
  isSaving,
  onExportPng,
  onExportPdf,
  isExporting,
  elements,
  selectedElementId,
  onSelect,
  onAdd,
  onReorder,
  onRemove,
}: ElementTreePanelProps) {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col border-r border-border p-4 transition-colors bg-card text-card-foreground",
      )}
    >
      <div className="flex shrink-0 flex-col gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight truncate min-w-0">
            {projectName}
          </h1>
          {subscriptionTier ? (
            <Badge variant={"secondary"}>
              {`${t("plan")}: ${subscriptionTier}`}
            </Badge>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {isDirty ? t("statusUnsaved") : t("statusSynced")}
          {lastSavedAt ? (
            <>
              {" "}
              • {t("lastSaved")}: {new Date(lastSavedAt).toLocaleTimeString()}
            </>
          ) : null}
        </p>
        {feedback ? (
          <Alert className="border-emerald-500/40 bg-emerald-500/5 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <AlertDescription>{feedback}</AlertDescription>
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? "..." : t("save")}
          </Button>
          <Button
            variant={"outline"}
            onClick={onExportPng}
            disabled={isExporting}
          >
            {isExporting ? "..." : t("exportPng")}
          </Button>
          <Button
            variant={"outline"}
            onClick={onExportPdf}
            disabled={isExporting}
          >
            {isExporting ? "..." : t("exportPdf")}
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pt-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">
            {t("layersPanel")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size={"sm"} onClick={() => onAdd("star-map")}>
              {t("addStarMap")}
            </Button>
            <Button
              size={"sm"}
              variant={"outline"}
              onClick={() => onAdd("date")}
            >
              {t("addDate")}
            </Button>
            <Button
              size={"sm"}
              variant={"outline"}
              onClick={() => onAdd("divider")}
            >
              {t("addDivider")}
            </Button>
            <Button
              size={"sm"}
              variant={"outline"}
              onClick={() => onAdd("text")}
            >
              {t("addText")}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {elements.map((element) => (
            <Card
              key={element.id}
              role="button"
              tabIndex={0}
              className={cn(
                "cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selectedElementId === element.id
                  ? "border-primary/50 bg-muted/60"
                  : "hover:bg-accent/30",
              )}
              onClick={() => onSelect(element.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  onSelect(element.id);
                }
              }}
            >
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{element.name}</p>
                    <Badge variant="secondary" className="mt-1">
                      {element.type}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={(event) => {
                        event.stopPropagation();
                        onReorder(element.id, "up");
                      }}
                    >
                      {t("moveUp")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={(event) => {
                        event.stopPropagation();
                        onReorder(element.id, "down");
                      }}
                    >
                      {t("moveDown")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRemove(element.id);
                      }}
                    >
                      {t("delete")}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
