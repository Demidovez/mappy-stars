import { CoordinatesFieldsMulti } from "./fields/CoordinatesFieldsMulti";
import { DateFieldsMulti } from "./fields/DateFieldsMulti";
import { DividerFieldsMulti } from "./fields/DividerFieldsMulti";
import { StarMapFieldsMulti } from "./fields/StarMapFieldsMulti";
import { TextFieldsMulti } from "./fields/TextFieldsMulti";
import { TextLikeTypographyFieldsMulti } from "./fields/TextLikeTypographyFieldsMulti";
import { isTextLikeSelection } from "./utils/text-like-elements";

import type {
  CoordinatesElement,
  DateElement,
  DividerElement,
  EditorElement,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import type { ApiUser } from "@/shared/api";

/** Renders the per-type multi-edit fields for non-image, non-canvas-frame selections (or the mixed hint). */
export const InspectorMultiNonImageFields = ({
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
