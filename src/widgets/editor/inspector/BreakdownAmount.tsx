import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { cn } from "@/shared/lib/utils";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";

type BreakdownAmountProps = {
  amount: number;
  emphasized?: boolean;
};

export const BreakdownAmount = ({ amount, emphasized = false }: BreakdownAmountProps) => {
  return (
    <span className={cn("inline-flex items-center gap-1 tabular-nums", emphasized && "font-semibold text-foreground")}>
      <CreditsIcon className="size-3.5 shrink-0" />
      <span>
        {applyTemplate("{{count}} credits", {
          count: amount.toLocaleString(),
        })}
      </span>
    </span>
  );
};
