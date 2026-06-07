import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

type SelectFieldProps = {
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
};

export const SelectField = ({ value, onChange, options }: SelectFieldProps) => {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
