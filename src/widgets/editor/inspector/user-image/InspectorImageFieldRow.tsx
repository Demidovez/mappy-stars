import { type ReactNode } from "react";

type InspectorImageFieldRowProps = {
  children: ReactNode;
  label: string;
  labelEnd?: ReactNode;
};

export const InspectorImageFieldRow = ({ label, labelEnd, children }: InspectorImageFieldRowProps) => {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {labelEnd !== null && labelEnd !== undefined ? (
          <div className="flex shrink-0 items-center">{labelEnd}</div>
        ) : null}
      </div>
      {children}
    </div>
  );
};
