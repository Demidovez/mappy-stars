import { CreditsIcon } from "@/shared/ui/CreditsIcon";

type MenuItemCreditAddonProps = {
  amount: number;
};

export const MenuItemCreditAddon = ({ amount }: MenuItemCreditAddonProps) => {
  return (
    <span className="flex shrink-0 items-center gap-1 tabular-nums text-muted-foreground">
      <CreditsIcon className="size-3 shrink-0" />
      <span className="text-[11px] font-medium">{amount.toLocaleString()}</span>
    </span>
  );
};
