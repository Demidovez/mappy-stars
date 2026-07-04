import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

import { USER_IMAGE_INSPECTOR_ICON_BUTTON_CLASS } from "./user-image/user-image-inspector-styles";

type PosterBackgroundVisibilityButtonProps = {
  hasImage: boolean;
  visible: boolean;
  onToggle: () => void;
};

export const PosterBackgroundVisibilityButton = ({
  hasImage,
  visible,
  onToggle,
}: PosterBackgroundVisibilityButtonProps) => {
  if (!hasImage) {
    return null;
  }

  return (
    <Button
      aria-label={visible ? "Hide background image from the poster" : "Show background image on the poster"}
      aria-pressed={visible}
      className={cn(USER_IMAGE_INSPECTOR_ICON_BUTTON_CLASS, "size-7 text-muted-foreground hover:text-foreground")}
      onClick={onToggle}
      size="icon"
      type="button"
      variant="ghost"
    >
      {visible ? <Eye aria-hidden className="size-4" /> : <EyeOff aria-hidden className="size-4" />}
    </Button>
  );
};
