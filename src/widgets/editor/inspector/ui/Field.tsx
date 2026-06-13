import { type ReactNode } from "react";

import { Label } from "@/shared/ui";

type FieldProps = {
  children: ReactNode;
  label: string;
  /** Optional control aligned to the right of the label row (e.g. visibility). */
  labelEnd?: ReactNode;
};

export const Field = ({ label, children, labelEnd }: FieldProps) => {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 flex-1 text-xs text-muted-foreground">{label}</Label>
        {labelEnd}
      </div>
      {children}
    </div>
  );
};
