import { type ReactNode, useId } from "react";

import { Label } from "@/shared/ui";

type RingFieldProps = {
  children: ReactNode;
  label: string;
};

export const RingField = ({ label, children }: RingFieldProps) => {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground" htmlFor={id}>
        {label}
      </Label>
      {children}
    </div>
  );
};
