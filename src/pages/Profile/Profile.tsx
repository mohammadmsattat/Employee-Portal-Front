import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Briefcase, Building, Calendar, GraduationCap, Landmark, LogOut, MapPin, ShieldAlert, User } from "@/components/icons";
import baseURL from "@/Api/GlobalData";
import { getInitials } from "@/lib/utils";
import { useSignOut } from "@/hooks/Auth/useSignOut";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Row = { label: string; value?: string | null; href?: string };

const Profile = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { signOut, isSigningOut } = useSignOut();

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
  const complete = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const photo = user.profileImage && !user.profileImage.startsWith("http") ? `${baseURL}${user.profileImage}` : user.profileImage;

  const chips = [
    { icon: Building, text: user.department?.name },
    { icon: MapPin, text: user.branch?.name },
    { icon: Calendar, text: user.hireDate && t("profile.since", { date: date(user.hireDate) }) },
  ].filter((chip) => chip.text);

  return (
    <div className="space-y-4 py-1">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-foreground sm:text-[40px]">{t("navigation.myProfile")}</h1>
        <button
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-5 text-label font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 rtl:rotate-180" />
          {t(isSigningOut ? "profile.signingOut" : "navigation.signOut")}
        </button>
      </header>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        {/* Photo card: the person first, the rest of the page is their details */}
        <section className="flex shrink-0 flex-col overflow-hidden rounded-[28px] bg-white/50 ring-1 ring-white/70 backdrop-blur-xl sm:flex-row xl:w-[320px] xl:flex-col">
          <div className="relative aspect-[4/3] bg-gradient-to-br from-blue-400 to-primary sm:aspect-auto sm:w-1/2 xl:aspect-[4/4.2] xl:w-full">
            {photo ? (
              <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-[72px] font-light text-white/90">{getInitials(user.fullName)}</span>
            )}
          </div>
          <div className="flex flex-1 flex-col gap-3 p-4 sm:justify-center xl:justify-start">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-section font-semibold text-foreground">
                  <bdi>{user.fullName}</bdi>
                </h2>
                {user.position?.name && (
                  <p className="truncate text-label text-muted-foreground">
                    <bdi>{user.position.name}</bdi>
                  </p>
                )}
              </div>
              <div className="relative h-14 w-14 shrink-0" title={t("profile.complete")}>
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90 rtl:rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-blue-100" />
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" strokeLinecap="round" pathLength={100} strokeDasharray={`${complete} 100`} className="stroke-primary" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-caption font-semibold text-foreground">{complete}%</span>
              </div>
            </div>
            <p className="-mt-1 text-end text-caption text-muted-foreground">{t("profile.complete")}</p>
            <div className="flex flex-wrap gap-2">
              <span
                className={cn(
                  "rounded-full px-3 py-1.5 text-label font-semibold",
                  user.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600",
                )}
              >
                {t(user.isActive ? "profile.active" : "profile.inactive")}
              </span>
              {chips.map(({ icon: Icon, text }) => (
                <span key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-label font-medium text-slate-600">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                  <bdi>{text}</bdi>
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="min-w-0 flex-1 gap-4 space-y-4 md:columns-2 md:space-y-0 2xl:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {sections.map(({ key, icon: Icon, rows }) => {
          const filled = rows.filter((row) => row.value);
          if (!filled.length) return null;
          return (
            <section key={key} className="rounded-[28px] bg-white/50 ring-1 ring-white/70 backdrop-blur-xl p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-section font-semibold text-foreground">{t(`profile.sections.${key}`)}</h2>
              </div>
              <dl>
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
    </div>
  );
};

export default Profile;
