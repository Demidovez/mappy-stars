import { type TextAlign, type TextElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";

const TEXT_ALIGN_JUSTIFY_CLASS: Record<TextAlign, string> = {
  center: "justify-center",
  justify: "justify-start",
  left: "justify-start",
  right: "justify-end",
};

export const TextPreview = ({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const align = element.config.align;

  return (
    <div
      className={cn("flex h-full w-full items-start whitespace-pre-wrap", TEXT_ALIGN_JUSTIFY_CLASS[align])}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        textAlign: align,
        padding: `${pad}px`,
      }}
    >
      {element.config.text}
    </div>
  );
};
