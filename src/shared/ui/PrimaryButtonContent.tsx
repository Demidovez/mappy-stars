import { Loader2Icon } from "lucide-react";

type PrimaryButtonContentProps = {
  children: React.ReactNode;
  loading: boolean;
};

export const PrimaryButtonContent = ({ children, loading }: PrimaryButtonContentProps) => {
  const contentClassName = "inline-flex items-center justify-center gap-2 -translate-y-px";

  if (!loading) {
    return <span className={contentClassName}>{children}</span>;
  }

  return (
    <span className={`relative ${contentClassName}`}>
      <span aria-hidden className={`invisible ${contentClassName}`}>
        {children}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <Loader2Icon aria-hidden className="size-5 animate-spin" />
      </span>
    </span>
  );
};
