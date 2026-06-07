"use client";

import { type ElementType } from "@/entities/project";

import { AddElementButton, type AddElementLabelKey } from "./AddElementButton";

const ADD_CANVAS_ELEMENT_TYPES: Array<{
  labelKey: AddElementLabelKey;
  type: ElementType;
}> = [
  { type: "star-map", labelKey: "addStarMap" },
  { type: "date", labelKey: "addDate" },
  { type: "divider", labelKey: "addDivider" },
  { type: "text", labelKey: "addText" },
  { type: "image", labelKey: "addImage" },
  { type: "coordinates", labelKey: "addCoordinates" },
  { type: "canvas-frame", labelKey: "addCanvasFrame" },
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
      ).map(({ type, labelKey }) => (
        <AddElementButton key={type} labelKey={labelKey} onAdd={onAdd} t={t} type={type} />
      ))}
    </ul>
  );
};
