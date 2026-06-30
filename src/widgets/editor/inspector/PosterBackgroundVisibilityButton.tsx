import { Eye, EyeOff } from "lucide-react";

import { useLocale } from "@/shared/lib/i18n";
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
  const { t } = useLocale();

  if (!hasImage) {
    return null;
  }

  return (
    <Button
      aria-label={visible ? t("posterBackgroundImageVisibilityAriaHide") : t("posterBackgroundImageVisibilityAriaShow")}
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
