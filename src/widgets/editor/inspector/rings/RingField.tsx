import { useId, type ReactNode } from "react";

import { Label } from "@/shared/ui";

type RingFieldProps = {
  label: string;
  children: ReactNode;
};

export function RingField({ label, children }: RingFieldProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
