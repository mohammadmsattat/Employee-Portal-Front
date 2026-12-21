import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePageHeader } from "@/hooks/usePageHeader";
import { AlertTriangle, Briefcase, Building, Calendar, ChevronDown, FileText, GraduationCap, Landmark, LogOut, Mail, MapPin, Phone, ShieldAlert, User, Wallet, Lock } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useIsPhone } from "@/components/home/HomeCard";
import { useSignOut } from "@/hooks/Auth/useSignOut";
import { ChangePasswordModal } from "@/components/auth/ChangePasswordModal";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { amountText } from "@/lib/payFormat";
import { useGetMyPayQuery } from "@/rtk/Pay/myPayApi";
import { useGetMyFilesQuery } from "@/rtk/Files/myFilesApi";
import { useGetMyRecordQuery } from "@/rtk/Attendance/myRecordApi";
import MyPay from "@/pages/Pay/MyPay";
import MyFiles from "@/pages/Files/MyFiles";
import MyRecord from "@/pages/Attendance/MyRecord";

type Row = { label: string; value?: string | null; href?: string };

const Profile = () => {
  const { t, i18n } = useTranslation();
  usePageHeader(t("navigation.myProfile"));
  const navigate = useNavigate();
  const { signOut, isSigningOut } = useSignOut();
  const phone = useIsPhone();
  // phone: personal and job stay open, the rest opens on a tap
  const [open, setOpen] = useState<string[]>([]);
  const [changingPassword, setChangingPassword] = useState(false);

  // the pages that belong to the profile are its tabs: /profile?tab=pay | files | record
  const [params, setParams] = useSearchParams();
  const tabIds = ["details", "pay", "files", "record"];
  const tab = tabIds.find((id) => id === params.get("tab")) ?? "details";
  // the same data the tabs show (cached), for the small line under each tab name
  const { data: payData } = useGetMyPayQuery();
  const { data: filesData } = useGetMyFilesQuery();
  const { data: recordData } = useGetMyRecordQuery();

  const user = JSON.parse(localStorage.getItem("user") || "null");
  if (!user) {
    navigate("/login");
    return null;
  }

  const date = (value?: string) => (value ? formatDate(value) : "");
  const salary = user.salary?.amount
    ? [
        new Intl.NumberFormat(i18n.language?.startsWith("ar") ? "ar-u-nu-latn" : "en-US").format(user.salary.amount),
        user.currency?.currencyCode,
        user.salary.payType && `/ ${t(`profile.payTypes.${user.salary.payType}`)}`,
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const contract = user.contractStartDate || user.contractEndDate ? `${date(user.contractStartDate) || "—"} — ${date(user.contractEndDate) || "—"}` : "";
  // Known stored values are translated; anything else is shown as it was saved
  const known = (group: string, value?: string) => (value ? t(`profile.${group}.${value.toLowerCase()}`, { defaultValue: value }) : "");

  const sections: { key: string; icon: any; rows: Row[] }[] = [
    {
      key: "personal",
      icon: User,
      rows: [
        { label: t("profile.email"), value: user.email, href: `mailto:${user.email}` },
        { label: t("profile.phone"), value: user.phoneNumber, href: `tel:${user.phoneNumber}` },
        { label: t("profile.secondaryPhone"), value: user.secondaryPhoneNumber, href: `tel:${user.secondaryPhoneNumber}` },
        { label: t("profile.nationality"), value: user.nationality },
        { label: t("profile.dateOfBirth"), value: date(user.dateOfBirth) },
        { label: t("profile.gender"), value: known("genders", user.gender) },
        { label: t("profile.maritalStatus"), value: known("maritalStatuses", user.maritalStatus) },
      ],
    },
    {
      key: "job",
      icon: Briefcase,
      rows: [
        { label: t("profile.hireDate"), value: date(user.hireDate) },
        { label: t("profile.contract"), value: contract },
        { label: t("profile.group"), value: user.groupId?.groupName },
        { label: t("profile.role"), value: user.roleId?.name },
        { label: t("profile.salary"), value: salary },
      ],
    },
    {
      key: "bank",
      icon: Landmark,
      rows: [
        { label: t("profile.bankName"), value: user.bankDetails?.bankName },
        { label: t("profile.accountName"), value: user.bankDetails?.accountName },
        { label: t("profile.accountNumber"), value: user.bankDetails?.accountNumber },
        { label: t("profile.iban"), value: user.bankDetails?.iban },
        { label: t("profile.swift"), value: user.bankDetails?.swiftBicCode },
      ],
    },
    {
      key: "emergency",
      icon: ShieldAlert,
      rows: [
        { label: t("profile.contactName"), value: user.emergencyContact?.name },
        { label: t("profile.contactPhone"), value: user.emergencyContact?.phone, href: `tel:${user.emergencyContact?.phone}` },
      ],
    },
    {
      key: "education",
      icon: GraduationCap,
      rows: [
        { label: t("profile.highestLevel"), value: user.education?.highestLevel },
        { label: t("profile.degreeMajor"), value: user.education?.degreeMajor },
        { label: t("profile.institution"), value: user.education?.institution },
        { label: t("profile.graduationYear"), value: user.education?.graduationYear?.toString() },
        { label: t("profile.licenseNumbers"), value: user.education?.licenseNumbers?.join(", ") },
      ],
    },
  ];

  // Share of the details an employee can fill in that are filled in
  const checks = [user.profileImage, user.email, user.phoneNumber, user.nationality, user.dateOfBirth, user.gender, user.maritalStatus, user.bankDetails?.iban, user.emergencyContact?.name, user.emergencyContact?.phone, user.education?.highestLevel];
  const checkLabels = [t("profile.photo"), t("profile.email"), t("profile.phone"), t("profile.nationality"), t("profile.dateOfBirth"), t("profile.gender"), t("profile.maritalStatus"), t("profile.iban"), t("profile.contactName"), t("profile.contactPhone"), t("profile.highestLevel")];
  const missing = checkLabels.filter((_, index) => !checks[index]);
  const complete = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const needAttention = (filesData?.data ?? []).filter((k) => ["expired", "expiring", "missing"].includes(k.state)).length;
  const violations = (recordData?.standing ?? []).reduce((n, x) => n + x.count, 0);
  const tabs = [
    { id: "details", label: t("profile.tabDetails"), icon: User, hint: t("profile.mobile.complete", { percent: `\u2066${complete}%\u2069` }), warn: false, tone: "bg-blue-50 text-blue-700" },
    { id: "pay", label: t("pay.title"), icon: Wallet, hint: payData ? `${t("pay.owedToYou")}: ${amountText(payData.data.totalOwed, payData.data.currency)}` : "…", warn: false, tone: "bg-emerald-50 text-emerald-700" },
    { id: "files", label: t("files.title"), icon: FileText, hint: filesData ? (needAttention ? t("profile.tabHint.filesAttention", { count: needAttention }) : t("profile.tabHint.filesOk")) : "…", warn: needAttention > 0, tone: "bg-sky-50 text-sky-700" },
    { id: "record", label: t("record.title"), icon: AlertTriangle, hint: recordData ? (violations ? t("record.count", { count: violations }) : t("profile.tabHint.recordClean")) : "…", warn: violations > 0, tone: "bg-emerald-50 text-emerald-700" },
  ];

  const chips = [
    { icon: Building, text: user.department?.name, tone: "bg-blue-50 text-blue-700", iconTone: "text-blue-500" },
    { icon: MapPin, text: user.branch?.name, tone: "bg-emerald-50 text-emerald-700", iconTone: "text-emerald-500" },
    { icon: Calendar, text: user.hireDate && t("profile.since", { date: date(user.hireDate) }), tone: "bg-violet-50 text-violet-700", iconTone: "text-violet-500" },
  ].filter((chip) => chip.text);

  return (
    <div className="space-y-4 py-1">
      {/* phone: the action the header shows on a computer */}
      <div className="flex gap-2 md:hidden">
        <button type="button" onClick={() => setChangingPassword(true)} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-label font-semibold text-foreground">
          <Lock className="h-4 w-4" />
          {t("changePassword.title")}
        </button>
      </div>

      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}

      {/* Computer: who you are, always on top, with the account actions */}
      <section className="relative flex flex-wrap items-center gap-x-6 gap-y-4 overflow-hidden rounded-[28px] bg-white p-6 shadow-soft max-md:hidden">
        <span aria-hidden className="pointer-events-none absolute -end-16 -top-24 h-64 w-64 rounded-full bg-blue-100/70 blur-2xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-28 start-1/3 h-56 w-56 rounded-full bg-violet-100/60 blur-2xl" />
        <PersonAvatar name={user.fullName} image={user.profileImage} className="relative h-24 w-24 text-[32px] shadow-lg ring-4 ring-white [&>span]:!bg-primary/10 [&>span]:!text-primary" />
        <div className="relative min-w-[260px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[26px] font-medium leading-tight text-foreground">
              <bdi>{user.fullName}</bdi>
            </h1>
            <span className={cn("rounded-full px-3 py-1 text-caption font-semibold", user.employmentStatus !== false ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600")}>
              {t(user.employmentStatus !== false ? "profile.active" : "profile.inactive")}
            </span>
          </div>
          {user.position?.name && (
            <p className="truncate text-label text-muted-foreground">
              <bdi>{user.position.name}</bdi>
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map(({ icon: Icon, text, tone, iconTone }) => (
              <span key={text} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-label font-medium", tone)}>
                <Icon className={cn("h-3.5 w-3.5", iconTone)} />
                <bdi>{text}</bdi>
              </span>
            ))}
          </div>
          <div className="mt-4 flex max-w-md items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-blue-100/70">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-violet-500 transition-all" style={{ width: `${complete}%` }} />
            </div>
            <span className="shrink-0 text-caption font-semibold text-foreground">
              {t("profile.mobile.complete", { percent: `\u2066${complete}%\u2069` })}
            </span>
          </div>
        </div>
        <div className="relative flex w-full flex-col gap-2 sm:w-auto sm:min-w-[190px]">
          <button
            type="button"
            onClick={() => setChangingPassword(true)}
            className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary/10 px-5 text-label font-semibold text-primary transition hover:bg-primary/15"
          >
            <Lock className="h-4 w-4" />
            {t("changePassword.title")}
          </button>
          <button
            type="button"
            onClick={signOut}
            disabled={isSigningOut}
            className="flex h-11 items-center justify-center gap-2 rounded-full bg-red-50 px-5 text-label font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 rtl:rotate-180" />
            {t(isSigningOut ? "profile.signingOut" : "navigation.signOut")}
          </button>
        </div>
      </section>

      <nav aria-label={t("navigation.myProfile")} className="flex gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-soft">
        {tabs.map((item) => {
          const isActive = tab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => setParams(item.id === "details" ? {} : { tab: item.id }, { replace: true })}
              className={cn(
                "flex h-11 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-label font-semibold transition duration-300",
                isActive ? "bg-primary text-primary-foreground shadow-pill" : "text-foreground hover:bg-secondary",
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
              <span
                className={cn(
                  "hidden truncate rounded-full px-2 py-0.5 text-caption font-medium lg:inline",
                  isActive ? "bg-white/20 text-primary-foreground" : item.warn ? "bg-amber-50 text-amber-700" : item.tone,
                )}
              >
                <bdi>{item.hint}</bdi>
              </span>
            </button>
          );
        })}
      </nav>

      {tab === "pay" && <MyPay embedded />}
      {tab === "files" && <MyFiles embedded />}
      {tab === "record" && <MyRecord embedded />}

      {tab === "details" && (
      <div className="flex flex-col gap-4">
        {/* phone: the person first, small and round, then who they are and how to reach them */}
        <section className="rounded-[22px] bg-white px-4 py-5 text-center md:hidden">
          <PersonAvatar name={user.fullName} image={user.profileImage} className="mx-auto h-20 w-20 text-[28px] ring-0" />
          <h2 className="mt-3 text-[20px] font-medium text-foreground">
            <bdi>{user.fullName}</bdi>
          </h2>
          {user.position?.name && (
            <p className="text-label text-muted-foreground">
              <bdi>{user.position.name}</bdi>
            </p>
          )}
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            <span className={cn("rounded-full px-2.5 py-1 text-caption font-medium", user.employmentStatus !== false ? "bg-emerald-50 text-emerald-700" : "bg-destructive/15 text-destructive")}>
              {t(user.employmentStatus !== false ? "profile.active" : "profile.inactive")}
            </span>
            {chips.map(({ icon: Icon, text }) => (
              <span key={text} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-caption text-foreground">
                <Icon className="h-3.5 w-3.5" />
                <bdi>{text}</bdi>
              </span>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-blue-100/70">
              <div className="h-full rounded-full bg-[hsl(223_52%_42%)]" style={{ width: `${complete}%` }} />
            </div>
            <span className="text-caption text-muted-foreground">{t("profile.mobile.complete", { percent: `\u2066${complete}%\u2069` })}</span>
          </div>
        </section>

        {(user.phoneNumber || user.email) && (
          <div className="flex gap-2 md:hidden">
            {user.phoneNumber && (
              <a href={`tel:${user.phoneNumber}`} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white text-label font-semibold text-foreground">
                <Phone className="h-[18px] w-[18px]" />
                {t("profile.mobile.call")}
              </a>
            )}
            {user.email && (
              <a href={`mailto:${user.email}`} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white text-label font-semibold text-foreground">
                <Mail className="h-[18px] w-[18px]" />
                {t("profile.mobile.email")}
              </a>
            )}
          </div>
        )}

        {missing.length > 0 && (
          <div className="rounded-[22px] bg-amber-50/70 px-5 py-3 max-md:hidden">
            <p className="text-caption font-semibold text-amber-700">
              {t("profile.missing")} · <span className="font-normal">{t("profile.missingHint")}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missing.map((label) => (
                <span key={label} className="rounded-full bg-white px-3 py-1 text-caption font-medium text-amber-700 ring-1 ring-amber-200">
                  {label}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 gap-4 space-y-4 md:columns-2 md:space-y-0 xl:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {sections.map(({ key, icon: Icon, rows }) => {
          const filled = rows.filter((row) => row.value);
          if (!filled.length) return null;
          const folded = phone && !["personal", "job"].includes(key) && !open.includes(key);
          const foldable = phone && !["personal", "job"].includes(key);
          return (
            <section key={key} className="surface p-5 max-md:rounded-[22px] max-md:bg-white max-md:px-4 max-md:py-3 sm:p-6">
              <div
                className={cn("mb-3 flex items-center gap-3 max-md:mb-1", folded && "max-md:mb-0", foldable && "max-md:cursor-pointer")}
                onClick={foldable ? () => setOpen(open.includes(key) ? open.filter((item) => item !== key) : [...open, key]) : undefined}
                role={foldable ? "button" : undefined}
                aria-expanded={foldable ? !folded : undefined}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-primary max-md:rounded-full max-md:bg-secondary max-md:text-foreground">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="flex-1 text-section font-semibold text-foreground max-md:text-body max-md:font-medium">{t(`profile.sections.${key}`)}</h2>
                {foldable && <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform md:hidden", !folded && "rotate-180")} />}
              </div>
              <dl className={cn(folded && "hidden")}>
                {filled.map(({ label, value, href }) => (
                  <div key={label} className="border-t border-slate-100 py-3 first:border-t-0">
                    <dt className="text-caption text-muted-foreground">{label}</dt>
                    <dd className="mt-0.5 break-words text-body font-medium text-foreground">
                      {href ? (
                        <a href={href} className="hover:text-primary">
                          <bdi>{value}</bdi>
                        </a>
                      ) : (
                        <bdi>{value}</bdi>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
        </div>
      </div>
      )}
    </div>
  );
};

export default Profile;
