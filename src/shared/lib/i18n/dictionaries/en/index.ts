import { auth } from "./auth";
import { common } from "./common";
import { editor } from "./editor";
import { errors } from "./errors";
import { gallery } from "./gallery";
import { home } from "./home";
import { landing } from "./landing";
import { privacy } from "./privacy";
import { projects } from "./projects";
import { terms } from "./terms";

export const en = {
  ...common,
  ...errors,
  ...auth,
  ...landing,
  ...gallery,
  ...projects,
  ...editor,
  ...home,
  ...terms,
  ...privacy,
};

export type TranslationKey = keyof typeof en;
