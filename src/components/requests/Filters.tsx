// The filter pills and the search box above the list.
import { useTranslation } from "react-i18next";
import { ChevronDown, Search, X } from "@/components/icons";
import { cn } from "@/lib/utils";

export const FilterPill = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) => (
  <label className="relative shrink-0">
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-12 cursor-pointer appearance-none rounded-full border-0 pe-10 ps-4 text-label font-semibold",
        value === "all" ? "bg-white text-foreground" : "bg-primary text-white",
      )}
    >
      {/* closed with nothing chosen, the pill shows what it filters */}
      <option value="all" className="bg-white text-foreground">
        {label}
      </option>
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-white text-foreground">
          {option.label}
        </option>
      ))}
    </select>
    <ChevronDown
      className={cn("pointer-events-none absolute end-3.5 top-4 h-4 w-4", value === "all" ? "text-muted-foreground" : "text-white")}
    />
  </label>
);

export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) => {
  const { t } = useTranslation();

  return (
    <div className="relative min-w-[12rem] flex-1">
      <Search className="pointer-events-none absolute start-4 top-4 h-4 w-4 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-12 w-full rounded-full border-0 bg-white pe-10 ps-11 text-label text-foreground placeholder:text-muted-foreground"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label={t("requests.filters.clear")} className="absolute end-3 top-3.5 text-muted-foreground">
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};
