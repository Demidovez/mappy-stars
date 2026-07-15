import { marketingHeaderAuthPlaceholderClass } from "./marketing-layout";

type HeaderAuthPlaceholderProps = {
  isCompact: boolean;
  variant: "default" | "icon";
};

export const HeaderAuthPlaceholder = ({ isCompact, variant }: HeaderAuthPlaceholderProps) => {
  if (variant === "icon") {
    return <div aria-hidden className="size-12 shrink-0" />;
  }

  return <div aria-hidden className={marketingHeaderAuthPlaceholderClass(isCompact)} data-marketing-auth-button="" />;
};
