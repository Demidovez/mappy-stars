import { cn } from "@/shared/lib/utils";

const authTabClass = "flex-1 rounded-full px-4 py-2.5 text-[15px] font-semibold tracking-[0.2px] transition-colors";

type AuthModeTabProps = {
  active: boolean;
  label: string;
  onSelect: () => void;
};

export const AuthModeTab = ({ active, label, onSelect }: AuthModeTabProps) => {
  return (
    <button
      className={cn(
        authTabClass,
        active ? "bg-white text-[#00373e] shadow-sm" : "text-[#00373e]/70 hover:text-[#00373e]",
      )}
      onClick={onSelect}
      type="button"
    >
      {label}
    </button>
  );
};
