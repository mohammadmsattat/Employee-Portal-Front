// Inputs and buttons of the sign-in and password screens.
import { useId } from "react";
import { AlertCircle, Loader2 } from "@/components/icons";
import { Input, type InputProps } from "@/components/ui/input";

type AuthFieldProps = InputProps & {
  label: string;
  /** Link shown opposite the label. */
  action?: React.ReactNode;
};

export const AuthField = ({ label, action, ...props }: AuthFieldProps) => {
  const id = useId();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-label font-semibold text-foreground">
          {label}
        </label>
        {action && <div className="hidden lg:block">{action}</div>}
      </div>

      <Input id={id} {...props} />

      {/* On phones the link sits under the field, where it is easier to see and tap */}
      {action && <div className="flex justify-end pt-1 lg:hidden">{action}</div>}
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
