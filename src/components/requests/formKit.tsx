// The pieces the three request forms share, so they look and behave the same.
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { CalendarDays, Paperclip, Upload, X } from "@/components/icons";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export const primaryButton =
  "h-12 w-full rounded-full bg-primary px-6 text-label font-semibold text-white transition hover:bg-portal-hover disabled:opacity-50 sm:w-auto shadow-pill";
export const secondaryButton =
  "h-12 w-full rounded-full bg-white px-6 text-label font-semibold text-foreground transition hover:bg-secondary disabled:opacity-50 sm:w-auto";
export const inputClass = "h-12 w-full rounded-2xl border-0 bg-white px-4 text-body text-foreground";

export const FormFooter = ({ onCancel, onSubmit, submitting }: { onCancel: () => void; onSubmit: () => void; submitting: boolean }) => {
  const { t } = useTranslation();

  return (
    <>
      <button type="button" className={secondaryButton} onClick={onCancel}>
        {t("buttons.cancel")}
      </button>
      <button type="button" className={primaryButton} onClick={onSubmit} disabled={submitting}>
        {submitting ? t("buttons.submitting") : t("buttons.submitRequest")}
      </button>
    </>
  );
};

export const Field = ({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) => {
  const { t } = useTranslation();

  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-label font-semibold text-foreground">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> · {t("requests.form.optional")}</span>}
      </p>
      {children}
    </div>
  );
};

/** All the types are visible at once, one tap to choose. */
export const TypeChips = ({
  options,
  value,
  onChange,
  loading,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  loading?: boolean;
}) => {
  const { t } = useTranslation();

  if (!options.length) {
    return <p className="text-label text-muted-foreground">{t(loading ? "requests.form.loading" : "requests.form.noTypes")}</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "h-10 rounded-full px-4 text-label font-semibold transition",
            value === option.id ? "bg-primary text-white" : "bg-white text-foreground hover:bg-secondary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export const DateField = ({
  value,
  onSelect,
  disabled,
  isDayOff,
}: {
  value?: Date;
  onSelect: (date?: Date) => void;
  disabled?: (date: Date) => boolean;
  /** Marked in the calendar. */
  isDayOff?: (date: Date) => boolean;
}) => {
  const { t, i18n } = useTranslation();
  const arabic = i18n.language?.startsWith("ar");

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={cn(inputClass, "flex items-center gap-2", !value && "text-muted-foreground")}>
          <CalendarDays className="h-5 w-5 shrink-0 text-primary" />
          <span className="truncate">{value ? format(value, "dd/MM/yyyy") : t("requests.form.pickDate")}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="z-[1000] w-auto rounded-3xl p-2" align="start">
        <Calendar
          mode="single"
          locale={arabic ? ar : undefined}
          dir={arabic ? "rtl" : "ltr"}
          selected={value}
          onSelect={onSelect}
          disabled={disabled}
          initialFocus
          className="pointer-events-auto"
          modifiers={isDayOff ? { dayOff: isDayOff } : undefined}
          modifiersClassNames={{ dayOff: "bg-slate-100 text-muted-foreground rounded-full" }}
        />
      </PopoverContent>
    </Popover>
  );
};

export const FileField = ({ file, required, onChange }: { file: File | null; required?: boolean; onChange: (file: File | null) => void }) => {
  const { t } = useTranslation();
  const id = useId();

  return (
    <Field label={t("requests.form.attachment")} optional={!required}>
      <div className="flex items-center gap-2">
        <label
          htmlFor={id}
          className="flex h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 px-4 text-label text-muted-foreground hover:border-primary"
        >
          {file ? <Paperclip className="h-4 w-4 shrink-0 text-primary" /> : <Upload className="h-4 w-4 shrink-0 text-primary" />}
          <span className="truncate">{file ? file.name : t("requests.form.chooseFile")}</span>
        </label>
        <input id={id} type="file" className="sr-only" onChange={(e) => onChange(e.target.files?.[0] || null)} />
        {file && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t("requests.form.removeFile")}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </Field>
  );
};
