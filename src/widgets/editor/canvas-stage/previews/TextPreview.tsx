import { type TextElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";

export const TextPreview = ({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;

  return (
    <div
      className={cn(
        "w-full h-full flex whitespace-pre-wrap",
        element.config.align === "left"
          ? "items-start justify-start"
          : element.config.align === "right"
            ? "items-start justify-end"
            : "items-start justify-center",
      )}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        textAlign: element.config.align,
        padding: `${pad}px`,
      }}
    >
      {element.config.text}
    </div>
  );
};
