// Inputs and buttons of the sign-in and password screens.
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Eye, EyeOff, Loader2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type AuthFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: LucideIcon;
  /** Link shown opposite the label. */
  action?: React.ReactNode;
};

export const AuthField = ({ label, icon: Icon, action, type = "text", className, ...props }: AuthFieldProps) => {
  const id = useId();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-label font-semibold text-foreground">
          {label}
        </label>
        {action}
      </div>

      <div className="flex h-12 items-center gap-3 rounded-2xl border border-input bg-card px-4 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
        <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          // emails and passwords read left to right in Arabic too
          dir={type === "email" || isPassword ? "ltr" : undefined}
          className={cn(
            "h-full w-full min-w-0 bg-transparent text-body outline-none placeholder:text-muted-foreground/60",
            (type === "email" || isPassword) && "rtl:text-right",
            className,
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
            className="-me-2 rounded-full p-2 text-muted-foreground transition hover:bg-muted"
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const FormError = ({ message }: { message?: string }) =>
  message ? (
    <div role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-label font-medium text-destructive">
      <AlertCircle className="h-4 w-4 shrink-0" />
      {message}
    </div>
  ) : null;

export const AuthButton = ({ loading, children }: { loading?: boolean; children: React.ReactNode }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-body font-semibold text-primary-foreground transition hover:bg-portal-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-70"
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

export const authLinkClass = "text-label font-semibold text-primary hover:underline";
