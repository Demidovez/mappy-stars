"use client";

import { type ElementType } from "@/entities/project";

import { AddElementButton, type AddElementDescriptionKey, type AddElementLabelKey } from "./AddElementButton";

const ADD_CANVAS_ELEMENT_TYPES: Array<{
  descriptionKey: AddElementDescriptionKey;
  labelKey: AddElementLabelKey;
  type: ElementType;
}> = [
  { type: "star-map", labelKey: "addStarMap", descriptionKey: "addStarMapDesc" },
  { type: "date", labelKey: "addDate", descriptionKey: "addDateDesc" },
  { type: "divider", labelKey: "addDivider", descriptionKey: "addDividerDesc" },
  { type: "text", labelKey: "addText", descriptionKey: "addTextDesc" },
  { type: "image", labelKey: "addImage", descriptionKey: "addImageDesc" },
  { type: "coordinates", labelKey: "addCoordinates", descriptionKey: "addCoordinatesDesc" },
  { type: "canvas-frame", labelKey: "addCanvasFrame", descriptionKey: "addCanvasFrameDesc" },
];

type AddElementsTabProps = {
  isAuthenticated: boolean;
  onAdd: (elementType: ElementType) => void;
  t: (key: string) => string;
};

export const AddElementsTab = ({ isAuthenticated, onAdd, t }: AddElementsTabProps) => {
  return (
    <ul className="flex flex-col gap-2">
      {(isAuthenticated
        ? ADD_CANVAS_ELEMENT_TYPES
        : ADD_CANVAS_ELEMENT_TYPES.filter((entry) => entry.type !== "image")
      ).map(({ type, labelKey, descriptionKey }) => (
        <AddElementButton
          descriptionKey={descriptionKey}
          key={type}
          labelKey={labelKey}
          onAdd={onAdd}
          t={t}
          type={type}
        />
      ))}
    </ul>
  );
};
