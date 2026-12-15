import * as React from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, type LucideIcon } from "@/components/icons";

import { cn } from "@/lib/utils";

export type InputProps = React.ComponentProps<"input"> & {
  /** Icon shown inside the field, on the reading-start side. */
  icon?: LucideIcon;
};

// The one text input of the portal. The <input> is the whole box (icons sit on top of it),
// so padding, focus ring and browser autofill all line up.
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", icon: Icon, dir, ...props }, ref) => {
    const { t } = useTranslation();
    const [visible, setVisible] = React.useState(false);
    const isPassword = type === "password";
    // emails and passwords read left to right in Arabic too
    const ltrText = type === "email" || isPassword;

    const input = (
      <input
        ref={ref}
        type={isPassword && visible ? "text" : type}
        dir={dir ?? (ltrText ? "ltr" : undefined)}
        className={cn(
          "flex h-12 w-full min-w-0 rounded-2xl border border-input bg-white px-4 text-body outline-none transition file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50",
          // physical sides, because an ltr input inside an Arabic page keeps its icons mirrored
          Icon && !isPassword && "pl-12 rtl:pl-4 rtl:pr-12",
          !Icon && isPassword && "pr-12 rtl:pl-12 rtl:pr-4",
          Icon && isPassword && "px-12",
          ltrText && "rtl:text-right",
          className,
        )}
        {...props}
      />
    );

    if (!Icon && !isPassword) return input;

    return (
      <div className="relative w-full">
        {Icon && (
          <Icon className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        )}
        {input}
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
            className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted"
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
