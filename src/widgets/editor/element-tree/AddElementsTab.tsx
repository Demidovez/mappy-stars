"use client";

import { type ElementType } from "@/entities/project";

import { AddElementButton, type AddElementDescriptionKey, type AddElementLabelKey } from "./AddElementButton";

const ADD_CANVAS_ELEMENT_TYPES: Array<{
  descriptionKey: AddElementDescriptionKey;
  labelKey: AddElementLabelKey;
  type: ElementType;
}> = [
  {
    type: "star-map",
    labelKey: "Star map",
    descriptionKey: "Shows the night sky on a chosen date and place — great for birthdays and anniversaries.",
  },
  {
    type: "date",
    labelKey: "Date",
    descriptionKey: "A formatted date caption — pick the style, and how it looks on the poster.",
  },
  {
    type: "divider",
    labelKey: "Divider",
    descriptionKey: "A horizontal line to separate sections or add visual rhythm to the layout.",
  },
  {
    type: "text",
    labelKey: "Text",
    descriptionKey: "Free-form text for titles, names, quotes, or any custom wording on the poster.",
  },
  {
    type: "image",
    labelKey: "Image",
    descriptionKey: "A photo from your gallery on the poster — crop and scale it to fit the design.",
  },
  {
    type: "coordinates",
    labelKey: "Coordinates",
    descriptionKey: "Latitude and longitude of the place where the moment happened.",
  },
  {
    type: "canvas-frame",
    labelKey: "Canvas frame",
    descriptionKey: "A decorative border around the poster — adjust color, thickness, and corner rounding.",
  },
];

type AddElementsTabProps = {
  isAuthenticated: boolean;
  onAdd: (elementType: ElementType) => void;
};

export const AddElementsTab = ({ isAuthenticated, onAdd }: AddElementsTabProps) => {
  return (
    <ul className="flex flex-col gap-2">
      {(isAuthenticated
        ? ADD_CANVAS_ELEMENT_TYPES
        : ADD_CANVAS_ELEMENT_TYPES.filter((entry) => entry.type !== "image")
      ).map(({ type, labelKey, descriptionKey }) => (
        <AddElementButton descriptionKey={descriptionKey} key={type} labelKey={labelKey} onAdd={onAdd} type={type} />
      ))}
    </ul>
  );
};
