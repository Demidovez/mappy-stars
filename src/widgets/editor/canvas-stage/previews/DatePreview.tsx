import { type DateElement } from "@/entities/project";

export const DatePreview = ({ element, layoutZoom }: { element: DateElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: element.config.format === "numeric" ? undefined : element.config.format === "short" ? undefined : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  return (
    <div
      className="flex h-full w-full items-start justify-center"
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        fontWeight: element.config.fontWeight,
        padding: `${pad}px`,
        textAlign: "center",
      }}
    >
      {formattedDate}
    </div>
  );
};
