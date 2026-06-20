import { Loader2Icon } from "lucide-react";

type PrimaryButtonContentProps = {
  children: React.ReactNode;
  loading: boolean;
};

export const PrimaryButtonContent = ({ children, loading }: PrimaryButtonContentProps) => {
  const rootClassName = "relative inline-flex items-center justify-center gap-2 -translate-y-px";

  if (!loading) {
    return <span className={rootClassName}>{children}</span>;
  }

  return (
    <span className={rootClassName}>
      <span aria-hidden className="invisible">
        {children}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <Loader2Icon aria-hidden className="size-5 animate-spin" />
      </span>
    </span>
  );
};
