import { type ReactNode } from "react";

import { PROJECT_CARD_TITLE_CLASS } from "./project-card-layout";

type ProjectCardTitleProps = {
  children: ReactNode;
};

export const ProjectCardTitle = ({ children }: ProjectCardTitleProps) => {
  return <h2 className={PROJECT_CARD_TITLE_CLASS}>{children}</h2>;
};
