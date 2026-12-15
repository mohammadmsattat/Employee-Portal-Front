// The filter pills and the search box above the list.
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Search, SlidersHorizontal, X } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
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
        "h-12 cursor-pointer appearance-none rounded-full border-0 pe-10 ps-4 text-label font-semibold max-md:h-9 max-md:pe-8 max-md:ps-3 max-md:text-caption",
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
      className={cn("pointer-events-none absolute end-3.5 top-4 h-4 w-4 max-md:end-2.5 max-md:top-2.5 max-md:h-3.5 max-md:w-3.5", value === "all" ? "text-muted-foreground" : "text-white")}
    />
  </label>
);

export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) => {
  const { t } = useTranslation();

  return (
    <div className="relative min-w-[12rem] flex-1 max-md:min-w-0">
      <Search className="pointer-events-none absolute start-4 top-4 h-4 w-4 text-muted-foreground max-md:start-3.5 max-md:top-3" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-12 w-full rounded-full border-0 bg-white pe-10 ps-11 text-label text-foreground placeholder:text-muted-foreground max-md:h-10 max-md:ps-10"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label={t("requests.filters.clear")} className="absolute end-3 top-3.5 text-muted-foreground max-md:top-2.5">
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

type Group = { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void };

/** Phone: one round button instead of the row of pills. A number shows how many filters are on. */
export const FilterButton = ({ count, onClick, ns = "requests" }: { count: number; onClick: () => void; ns?: string }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(`${ns}.filters.title`)}
      className={cn(
        "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
        count ? "bg-primary text-white" : "bg-white text-foreground",
      )}
    >
      <SlidersHorizontal className="h-[18px] w-[18px]" />
      {count > 0 && (
        <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1 text-caption font-semibold text-foreground">
          {count}
        </span>
      )}
    </button>
  );
};

/** The filters in a bottom sheet: a small title, then chips to tap, one group at a time. */
export const FilterSheet = ({
  groups,
  count,
  onClear,
  onClose,
  ns = "requests",
  extra,
}: {
  groups: Group[];
  count: number;
  onClear: () => void;
  onClose: () => void;
  /** Which part of the translations holds the texts (title, all, show, clear). */
  ns?: string;
  /** More sections after the groups, for example on/off chips. */
  extra?: ReactNode;
}) => {
  const { t } = useTranslation();

  return (
    <Modal
      soft
      dismissible
      open
      onClose={onClose}
      title={t(`${ns}.filters.title`)}
      icon={<SlidersHorizontal className="h-5 w-5" />}
      footer={
        <>
          <button type="button" onClick={onClose} className="h-12 rounded-full bg-primary px-6 text-label font-semibold text-white">
            {t(`${ns}.filters.show`)}
          </button>
          {count > 0 && (
            <button type="button" onClick={onClear} className="h-12 rounded-full px-6 text-label font-semibold text-primary">
              {t(`${ns}.filters.clear`)}
            </button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        {groups.filter((group) => group.options.length > 0).map((group) => (
          <section key={group.label}>
            <h3 className="mb-2 px-1 text-caption font-medium uppercase tracking-wide text-muted-foreground">{group.label}</h3>
            <div className="flex flex-wrap gap-2">
              {[{ value: "all", label: t(`${ns}.filters.all`) }, ...group.options].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => group.onChange(option.value)}
                  className={cn(
                    "h-10 rounded-full px-4 text-label font-semibold transition",
                    group.value === option.value ? "bg-primary text-white" : "bg-white text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>
        ))}
        {extra}
      </div>
    </Modal>
  );
};
