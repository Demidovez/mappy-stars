import type { ApiUser } from "@/shared/api/types";

export type AccountMenuPlacement = "header" | "workspace-rail";

export type HeaderAccountMenuProps = {
  user: ApiUser;
  menuAlign?: "center" | "end" | "start";
  menuSide?: "bottom" | "left" | "right" | "top";
  placement?: AccountMenuPlacement;
  onLogout: () => void;
};

export const ACCOUNT_MENU_PLACEMENT_DEFAULTS: Record<
  AccountMenuPlacement,
  {
    analyticsSource: string;
    menuAlign: NonNullable<HeaderAccountMenuProps["menuAlign"]>;
    menuSide: NonNullable<HeaderAccountMenuProps["menuSide"]>;
  }
> = {
  header: {
    analyticsSource: "header_account_menu",
    menuAlign: "end",
    menuSide: "bottom",
  },
  "workspace-rail": {
    analyticsSource: "side_rail_account_menu",
    menuAlign: "start",
    menuSide: "right",
  },
};
