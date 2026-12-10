import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ChevronRight, Loader2 } from "@/components/icons";
import { FormError, authLinkClass } from "@/components/auth/fields";
import { useHrSwitchCompanyMutation } from "@/rtk/Auth/AuthApi";
import { authError } from "@/lib/authError";
import { startSession } from "@/rtk/session";

interface Company {
  companyId: string;
  companyName: string;
  companyLogo?: string;
  staffId: string;
}

interface SelectCompanyProps {
  companies: Company[];
  selectionToken: string;
  onBack: (message?: string) => void;
}

const initials = (name = "") =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

const CompanyLogo = ({ company }: { company: Company }) => {
  const [broken, setBroken] = useState(false);

  return company.companyLogo && !broken ? (
    <img src={company.companyLogo} alt="" onError={() => setBroken(true)} className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
  ) : (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-body font-bold text-primary">
      {initials(company.companyName)}
    </span>
  );
};

export const SelectCompany = ({ companies, selectionToken, onBack }: SelectCompanyProps) => {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const [switchCompany, { isLoading }] = useHrSwitchCompanyMutation();

  const select = async ({ staffId, companyId }: Company) => {
    setSelectedId(companyId);
    setError("");

    try {
      const res: any = await switchCompany({ staffId, companyId, selectionToken }).unwrap();
      startSession(res.data, res.token);
      window.location.replace("/");
    } catch (err: any) {
      // The company list is only valid for a few minutes
      if (err?.status === 401) return onBack(t("auth.errors.selectionExpired"));
      setError(authError(err, t, { 403: "auth.errors.inactive" }));
    }
  };

  return (
    <div className="space-y-3">
      <div className="max-h-[50vh] space-y-3 overflow-y-auto">
        {companies.map((company) => (
          <button
            key={company.companyId}
            type="button"
            disabled={isLoading}
            onClick={() => select(company)}
            className="flex w-full items-center gap-4 rounded-2xl border border-input p-3 text-start transition hover:border-primary hover:bg-secondary/50 disabled:opacity-60"
          >
            <CompanyLogo company={company} />
            <span className="min-w-0 flex-1 truncate text-body font-semibold text-foreground">{company.companyName}</span>
            {isLoading && selectedId === company.companyId ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180" />
            )}
          </button>
        ))}
      </div>

      <FormError message={error} />

      <button type="button" onClick={() => onBack()} className={`${authLinkClass} flex items-center gap-2 pt-2`}>
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("forgotPassword.backToLogin")}
      </button>
    </div>
  );
};
