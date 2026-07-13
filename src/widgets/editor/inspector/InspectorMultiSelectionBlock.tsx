import { ArrowLeftIcon } from "lucide-react";
import { useCallback } from "react";

import { Badge, Button } from "@/shared/ui";

import { CanvasFrameFieldsMulti } from "./fields/CanvasFrameFieldsMulti";
import { CoordinatesFieldsMulti } from "./fields/CoordinatesFieldsMulti";
import { DateFieldsMulti } from "./fields/DateFieldsMulti";
import { DividerFieldsMulti } from "./fields/DividerFieldsMulti";
import { ImageFieldsMulti } from "./fields/ImageFieldsMulti";
import { StarMapFieldsMulti } from "./fields/StarMapFieldsMulti";
import { TextFieldsMulti } from "./fields/TextFieldsMulti";
import { TextLikeTypographyFieldsMulti } from "./fields/TextLikeTypographyFieldsMulti";
import { INSPECTOR_SELECTION_BACK_BUTTON_CLASS } from "./inspector-panel-header-styles";
import { useInspectorMultiLayoutFieldGroups } from "./InspectorMultiLayoutFields";
import { InspectorPanelHeaderCard } from "./InspectorPanelHeaderCard";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { isTextLikeSelection } from "./utils/text-like-elements";

import type {
  CanvasFrameElement,
  CoordinatesElement,
  DateElement,
  DividerElement,
  EditorElement,
  ImageElement,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorMultiSelectionBlockProps = {
  elements: EditorElement[];
  posterHeight: number;
  posterWidth: number;
  projectElements: EditorElement[];
  user: ApiUser | null;
  hideHeader?: boolean;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
};

/** Renders the per-type multi-edit fields for non-image, non-canvas-frame selections (or the mixed hint). */
const InspectorMultiNonImageFields = ({
  elements,
  layerType,
  mixedHint,
  onConfigChange,
  onElementChange,
  projectElements,
  sameType,
  user,
}: {
  elements: EditorElement[];
  layerType: EditorElement["type"] | undefined;
  mixedHint: string;
  projectElements: EditorElement[];
  sameType: boolean;
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
}) => {
  if (!sameType) {
    if (isTextLikeSelection(elements)) {
      return <TextLikeTypographyFieldsMulti elements={elements} onConfigChange={onConfigChange} />;
    }

    return <p className="text-sm text-muted-foreground">{mixedHint}</p>;
  }

  switch (layerType) {
    case "star-map":
      return <StarMapFieldsMulti elements={elements as StarMapElement[]} onConfigChange={onConfigChange} />;
    case "date":
      return (
        <DateFieldsMulti
          elements={elements as DateElement[]}
          onConfigChange={onConfigChange}
          starMapElements={projectElements.filter((element): element is StarMapElement => element.type === "star-map")}
        />
      );
    case "divider":
      return (
        <DividerFieldsMulti
          elements={elements as DividerElement[]}
          onConfigChange={onConfigChange}
          onElementChange={onElementChange}
          user={user}
        />
      );
    case "text":
      return <TextFieldsMulti elements={elements as TextElement[]} onConfigChange={onConfigChange} />;
    case "coordinates":
      return (
        <CoordinatesFieldsMulti
          elements={elements as CoordinatesElement[]}
          onConfigChange={onConfigChange}
          starMapElements={projectElements.filter((element): element is StarMapElement => element.type === "star-map")}
        />
      );
    // Image fields render in their own card, canvas-frame in its own branch.
    case "canvas-frame":
    case "image":
    case undefined:
      return null;
  }
};

export const InspectorMultiSelectionBlock = ({
  elements,
  projectElements,
  hideHeader = false,
  posterWidth,
  posterHeight,
  user,
  onClearSelection,
  onElementChange,
  onConfigChange,
}: InspectorMultiSelectionBlockProps) => {
  const firstElement = elements[0];
  const sameType = firstElement !== undefined && elements.every((e) => e.type === firstElement.type);
  const layerType = firstElement?.type;

  const layoutFieldGroups = useInspectorMultiLayoutFieldGroups({
    elements,
    layerType,
    onElementChange,
    posterHeight,
    posterWidth,
  });

  const handleClearSelection = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  const isCanvasFrame = layerType === "canvas-frame";
  const showContentCard = !isCanvasFrame && layerType !== "image";
  const showImageFieldsCard = sameType && layerType === "image";

  const layoutSections = (
    <>
      <InspectorSectionCard title="Position">{layoutFieldGroups.positionFields}</InspectorSectionCard>

      <InspectorSectionCard title="Size">
        {layoutFieldGroups.sizeDimensionFields}
        {layoutFieldGroups.rotationField}
      </InspectorSectionCard>

      {showContentCard ? (
        <InspectorSectionCard title="Layer settings">
          <InspectorMultiNonImageFields
            elements={elements}
            layerType={layerType}
            mixedHint="Select layers of the same type to edit their shared settings here. Layout fields above still apply to every selected layer."
            onConfigChange={onConfigChange}
            onElementChange={onElementChange}
            projectElements={projectElements}
            sameType={sameType}
            user={user}
          />
        </InspectorSectionCard>
      ) : null}

      {showImageFieldsCard ? (
        <InspectorSectionCard title="Image">
          <ImageFieldsMulti elements={elements as ImageElement[]} onConfigChange={onConfigChange} user={user} />
        </InspectorSectionCard>
      ) : null}
    </>
  );

  const canvasFrameSection = (
    <InspectorSectionCard title="Layer settings">
      {sameType ? (
        <CanvasFrameFieldsMulti elements={elements as CanvasFrameElement[]} onConfigChange={onConfigChange} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Select layers of the same type to edit their shared settings here. Layout fields above still apply to every
          selected layer.
        </p>
      )}
    </InspectorSectionCard>
  );

  return (
    <>
      {hideHeader ? null : (
        <InspectorPanelHeaderCard
          selectionRow={
            <>
              <Button
                aria-label="Clear layer selection"
                className={INSPECTOR_SELECTION_BACK_BUTTON_CLASS}
                onClick={handleClearSelection}
                size="icon"
                type="button"
                variant="ghost"
              >
                <ArrowLeftIcon aria-hidden className="size-4" />
              </Button>
              <h3 className="text-base font-semibold leading-none text-foreground">Multiple selection</h3>
              <Badge className="tabular-nums" variant="secondary">
                {elements.length}
              </Badge>
            </>
          }
          selectionRowClassName="flex-wrap"
        />
      )}

      {isCanvasFrame ? canvasFrameSection : layoutSections}
    </>
  );
};
