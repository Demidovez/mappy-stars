import { ImageOffIcon } from "lucide-react";

export const ProjectCardPreviewPlaceholder = () => {
  return (
    <div aria-hidden className="absolute inset-0 flex items-center justify-center bg-muted/30">
      <ImageOffIcon className="size-12 shrink-0 text-muted-foreground/45" />
    </div>
  );
};
