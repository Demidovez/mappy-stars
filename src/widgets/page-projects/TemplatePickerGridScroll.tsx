import { type ReactNode } from "react";

import { SimpleBarScroll } from "@/shared/ui";

import { TEMPLATE_PICKER_GRID_CLASS, TEMPLATE_PICKER_SCROLL_CLASS } from "./template-picker-grid";

type TemplatePickerGridScrollProps = {
  children: ReactNode;
};

export const TemplatePickerGridScroll = ({ children }: TemplatePickerGridScrollProps) => (
  <SimpleBarScroll className={TEMPLATE_PICKER_SCROLL_CLASS}>
    <div className={TEMPLATE_PICKER_GRID_CLASS}>{children}</div>
  </SimpleBarScroll>
);
