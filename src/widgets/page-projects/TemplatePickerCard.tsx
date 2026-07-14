import Image from "next/image";
import { useCallback, useState } from "react";

import { type ProjectTemplateSummary } from "@/shared/api";
import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui";
import { APP_DIALOG_PRIMARY_BUTTON_CLASS } from "@/widgets/header/app-dialog-styles";

import {
  TEMPLATE_PICKER_CARD_ACTION_CLASS,
  TEMPLATE_PICKER_CARD_BODY_CLASS,
  TEMPLATE_PICKER_CARD_PREVIEW_INSET_CLASS,
  TEMPLATE_PICKER_CARD_RADIUS_CLASS,
  TEMPLATE_PICKER_CARD_SURFACE_CLASS,
} from "./template-picker-grid";

type TemplatePickerCardProps = {
  createPending: boolean;
  template: ProjectTemplateSummary;
  onOpenPreview: (previewUrl: string) => void;
  onUseTemplate: (templateId: string) => void;
};

export const TemplatePickerCard = ({
  template,
  createPending,
  onOpenPreview,
  onUseTemplate,
}: TemplatePickerCardProps) => {
  const [imageState, setImageState] = useState<"error" | "loaded" | "loading">("loading");

  const handlePreviewClick = useCallback(() => {
    onOpenPreview(template.previewUrl);
  }, [onOpenPreview, template.previewUrl]);

  const handleUseClick = useCallback(() => {
    onUseTemplate(template.id);
  }, [onUseTemplate, template.id]);

  const handleImageLoad = useCallback(() => {
    setImageState("loaded");
  }, []);

  const handleImageError = useCallback(() => {
    setImageState("error");
  }, []);

  return (
    <article
      className={cn(
        "flex h-full w-full min-w-0 flex-col overflow-hidden text-left",
        TEMPLATE_PICKER_CARD_RADIUS_CLASS,
        TEMPLATE_PICKER_CARD_SURFACE_CLASS,
      )}
    >
      <div className={TEMPLATE_PICKER_CARD_PREVIEW_INSET_CLASS}>
        <button
          aria-label={`View full size preview of ${template.name}`}
          className="group relative mx-auto block aspect-3/4 w-full shrink-0 cursor-zoom-in bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          disabled={createPending}
          onClick={handlePreviewClick}
          type="button"
        >
          {imageState === "loading" ? <Skeleton aria-hidden className="absolute inset-0 rounded-md" /> : null}

          {imageState !== "error" ? (
            <Image
              alt=""
              className={cn(
                "object-contain transition-opacity duration-200",
                imageState === "loaded" ? "opacity-100" : "opacity-0",
              )}
              fill
              onError={handleImageError}
              onLoad={handleImageLoad}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              src={template.thumbUrl}
              unoptimized
            />
          ) : null}
        </button>
      </div>

      <div className={TEMPLATE_PICKER_CARD_BODY_CLASS}>
        <h3 className="text-base font-semibold text-foreground">{template.name}</h3>
        <p className="line-clamp-3 text-sm text-muted-foreground">{template.description}</p>

        <div className={TEMPLATE_PICKER_CARD_ACTION_CLASS}>
          <button
            className={cn(APP_DIALOG_PRIMARY_BUTTON_CLASS, "h-11 text-sm")}
            disabled={createPending}
            onClick={handleUseClick}
            type="button"
          >
            Use it
          </button>
        </div>
      </div>
    </article>
  );
};
