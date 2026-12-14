// One place for leave, overtime and advance: my requests, and the ones waiting for me.
import { Fragment, useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Info, LeaveIcon, OvertimeIcon, Plus } from "@/components/icons";
import { useIsPhone } from "@/components/home/HomeCard";
import LoadingFull from "@/components/ui/LoadingSkeleton";
import { Empty } from "@/components/home/HomeCard";
import { hoursText } from "@/components/home/dates";
import { RequestCard } from "@/components/requests/RequestCard";
import { RequestTable, type Sort, type SortKey } from "@/components/requests/RequestTable";
import { StatusBar } from "@/components/requests/StatusBar";
import { FilterButton, FilterPill, FilterSheet, SearchBox } from "@/components/requests/Filters";
import { summaryLine, typeName } from "@/components/requests/requestText";
import { RequestDetails } from "@/components/requests/RequestDetails";
import { NewRequestModal } from "@/components/requests/NewRequestModal";
import { OvertimeModal } from "@/components/requests/OvertimeModal";
import { LeaveBalancesModal } from "@/components/requests/LeaveBalancesModal";
import type { LayoutContext } from "@/components/layout/Layout";
import { useRequests, type RequestItem } from "@/hooks/requests/useRequests";
import { useToast } from "@/hooks/use-toast";
import { usePageHeader } from "@/hooks/usePageHeader";
import { cn } from "@/lib/utils";

const KINDS = ["all", "leave", "overtime", "advance"] as const;
const STATUSES = ["pending", "approved", "rejected"];
const PERIODS = ["thisMonth", "lastMonth", "thisYear"];
const STEP = 20;
const PHONE_STEP = 8;

/** Is the date of the request (or the day it was sent) inside the chosen period? */
const inPeriod = (item: RequestItem, period: string) => {
  if (period === "all") return true;
  const date = new Date(item.from ?? item.createdAt);
  const now = new Date();
  if (period === "thisYear") return date.getFullYear() === now.getFullYear();
  const month = new Date(now.getFullYear(), now.getMonth() - (period === "lastMonth" ? 1 : 0), 1);
  return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
};

const Requests = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  usePageHeader(t("requests.title"));
  const { openModal } = useOutletContext<LayoutContext>();
  const [params, setParams] = useSearchParams();
  const { mine, approvals, balances, isLoading, approvalsLoading, answer, answering } = useRequests();

  const tab = params.get("tab") === "approvals" ? "approvals" : "mine";
  const kind = params.get("kind") ?? "all";
  const highlight = params.get("highlight");

  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [period, setPeriod] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>(null);
  const phone = useIsPhone();
  const step = phone ? PHONE_STEP : STEP;
  const [shown, setShown] = useState(step);
  const [selected, setSelected] = useState<{ id: string; approving: boolean } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showBalances, setShowBalances] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [showOvertime, setShowOvertime] = useState(false);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
    setShown(step);
  };

  // coming from a notification or the home page: open that request
  useEffect(() => {
    if (!highlight || isLoading || approvalsLoading) return;

    const own = mine.some((item) => item.id === highlight);
    if (own || approvals.some((item) => item.id === highlight)) {
      setSelected({ id: highlight, approving: !own });
      update({ highlight: null, tab: own ? null : "approvals", kind: null });
    }
  }, [highlight, isLoading, approvalsLoading, mine, approvals]);

  if (isLoading) return <LoadingFull titleLines={2} cardLines={4} className="min-h-[60vh]" />;

  // the approvals tab is only for people who have something to approve
  const isApprover = approvals.length > 0;
  const approving = tab === "approvals" && isApprover;
  const waitingForMe = approvals.filter((item) => item.canAct).length;

  const source = approving ? approvals : mine;
  const ofKind = source.filter((item) => kind === "all" || item.kind === kind);

  // only the types that really appear in the list
  const types = Array.from(new Map(ofKind.map((item) => [`${item.kind}:${item.typeKey}`, typeName(t, item.kind, item.typeKey)])));
  const chosenType = types.some(([value]) => value === type) ? type : "all";

  const words = search.trim().toLowerCase();
  const matching = ofKind.filter(
    (item) =>
      (chosenType === "all" || `${item.kind}:${item.typeKey}` === chosenType) &&
      inPeriod(item, period) &&
      (!words ||
        [item.person, item.reason, typeName(t, item.kind, item.typeKey), t(`navigation.${item.kind}`), summaryLine(t, item)]
          .join(" ")
          .toLowerCase()
          .includes(words)),
  );

  // the bar counts everything that matches, before one status is picked
  const counts = Object.fromEntries(STATUSES.map((value) => [value, matching.filter((item) => item.status === value).length]));

  const sortValue = (item: RequestItem, key: SortKey) =>
    key === "who"
      ? (approving ? item.person : typeName(t, item.kind, item.typeKey)) || ""
      : key === "when"
        ? item.from ?? item.createdAt
        : key === "sent"
          ? item.createdAt
          : item.status;

  const list = matching.filter((item) => status === "all" || item.status === status);
  if (sort) list.sort((a, b) => sortValue(a, sort.key).localeCompare(sortValue(b, sort.key)) * (sort.ascending ? 1 : -1));

  const filtered = kind !== "all" || chosenType !== "all" || status !== "all" || period !== "all" || !!search;
  // phone: the status is already the strip above, so the sheet counts only the rest
  const sheetCount = [kind, chosenType, period].filter((value) => value !== "all").length;
  const clearFilters = () => {
    setStatus("all");
    setType("all");
    setPeriod("all");
    setSearch("");
    update({ kind: null });
  };
  const open = selected && (selected.approving ? approvals : mine).find((item) => item.id === selected.id);

  const annual = balances.find((balance) => balance.typeKey === "annual");

  const approvedOvertime = mine.filter((item) => item.kind === "overtime" && item.status === "approved");
  const overtimeHours = approvedOvertime.reduce((sum, item) => sum + (item.hours || 0), 0);

  const numbers = [
    { label: t("requests.numbers.leaveLeft"), value: annual ? annual.remainingDays : "—", onOpen: () => setShowBalances(true), title: t("requests.balancesTitle") },
    { label: t("requests.numbers.overtime"), value: hoursText(overtimeHours), onOpen: () => setShowOvertime(true), title: t("requests.numbers.overtime") },
  ];

  const send = async (item: RequestItem, action: "approve" | "reject", reason?: string) => {
    try {
      await answer(item, action, reason);
      toast({ title: t(action === "approve" ? "requests.toast.approved" : "requests.toast.rejected") });
      setSelected(null);
    } catch (error: any) {
      toast({ title: t("requests.toast.failed"), description: error?.data?.message, variant: "destructive" });
    }
  };

  const openItem = (item: RequestItem) => setSelected({ id: item.id, approving });

  const newButton = (
    <button
      type="button"
      onClick={() => setChoosing(true)}
      className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white shadow-pill transition hover:bg-portal-hover max-md:h-10 max-md:w-10 max-md:justify-center max-md:px-0"
    >
      <Plus className="h-5 w-5" />
      <span className="max-md:sr-only">{t("requests.new")}</span>
    </button>
  );

  return (
    <div className="space-y-3 py-1 md:space-y-4">
      <header className={cn("flex flex-wrap items-center justify-between gap-3", !isApprover && "max-md:hidden")}>
        <h1 className="page-title max-md:hidden">{t("requests.title")}</h1>
        <div className="lg:hidden max-md:hidden">{newButton}</div>

        {isApprover && (
          <div className="grid w-full grid-cols-2 gap-1 rounded-full bg-white p-1 sm:w-auto">
            {(["mine", "approvals"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => update({ tab: value === "mine" ? null : value })}
                className={cn(
                  "flex h-11 items-center justify-center gap-2 rounded-full px-6 text-label font-semibold transition max-md:h-9 max-md:px-3",
                  (value === "approvals") === approving ? "bg-primary text-white" : "text-muted-foreground",
                )}
              >
                {t(`requests.tabs.${value}`)}
                {value === "approvals" && waitingForMe > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1.5 text-caption text-foreground">
                    {waitingForMe}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* phone: the number that matters, the status pills and the balances */}
      <div className="space-y-3 md:hidden">
        <div className="flex items-end justify-between gap-3 px-1.5 pt-2">
          <div className="min-w-0">
            <p className="text-[40px] font-light leading-none tracking-[-0.02em] text-foreground">
              <bdi>{approving ? waitingForMe : mine.filter((item) => item.status === "pending").length}</bdi>
            </p>
            <p className="mt-1.5 truncate text-caption text-muted-foreground">{t(approving ? "requests.phone.waitingForYou" : "requests.phone.waiting")}</p>
          </div>
          {newButton}
        </div>

        <div className="flex gap-1.5">
          {STATUSES.map((value) => {
            const box = value === "pending" ? "bg-brand/30 text-foreground" : value === "approved" ? "bg-[hsl(223_52%_42%)] text-[#fff]" : "bg-destructive/15 text-destructive";
            return (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(status === value ? "all" : value)}
                aria-pressed={status === value}
                className="min-w-0 text-start"
                style={{ flex: `${Math.max(counts[value] ?? 0, 8)} 1 0%` }}
              >
                <span className="block truncate px-1 pb-1 text-caption text-muted-foreground">{t(`home.status.${value}`)}</span>
                <span className={cn("flex h-11 items-center rounded-full px-4 text-label font-semibold transition", box, status === value && "ring-2 ring-foreground")}>
                  <bdi>{counts[value] ?? 0}</bdi>
                </span>
              </button>
            );
          })}
        </div>

        {!approving && (
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { icon: LeaveIcon, value: annual ? annual.remainingDays : "—", label: t("requests.numbers.leaveLeft"), onOpen: () => setShowBalances(true) },
              { icon: OvertimeIcon, value: hoursText(overtimeHours), label: t("requests.numbers.overtime"), onOpen: () => setShowOvertime(true) },
            ].map(({ icon: Icon, value, label, onOpen }) => (
              <button key={label} type="button" onClick={onOpen} className="flex min-w-0 items-center gap-2.5 rounded-[20px] bg-white p-3 text-start transition active:scale-[0.98]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-body font-semibold leading-tight text-foreground"><bdi>{value}</bdi></span>
                  <span className="block truncate text-caption text-muted-foreground">{label}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 max-md:hidden md:gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="w-full xl:max-w-2xl">
          <StatusBar counts={counts} active={status} onPick={setStatus} />
        </div>

        {!approving && (
          // same shape as the status bar next to it: a label, then a round pill with the value
          <dl className="grid grid-cols-2 gap-2 sm:flex sm:gap-1.5">
            {numbers.map((number) => {
              const body = (
                <>
                  <span className="truncate text-label font-normal text-muted-foreground md:hidden">{number.label}</span>
                  <span className="flex items-center gap-2">
                    <span className="truncate">{number.value}</span>
                    {number.onOpen && <Info className="h-4 w-4 shrink-0 text-muted-foreground" />}
                  </span>
                </>
              );
              const pill = "flex h-12 items-center justify-between gap-3 rounded-full bg-white/60 px-5 text-body font-semibold text-foreground max-md:h-10 max-md:gap-2 max-md:bg-white max-md:px-3 max-md:text-label sm:min-w-[9.5rem]";
              return (
                <div key={number.label}>
                  <dt className="truncate px-3 pb-1.5 text-label text-muted-foreground max-md:hidden">{number.label}</dt>
                  <dd>
                    {number.onOpen ? (
                      <button type="button" onClick={number.onOpen} aria-label={number.title} className={cn(pill, "w-full transition hover:bg-white/80")}>
                        {body}
                      </button>
                    ) : (
                      <div className={pill}>{body}</div>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>

      <section>
        {/* the filters sit on a tab of the panel, the button in the cut-out next to it */}
        <div className="flex items-stretch">
          <div className="min-w-0 flex-1 rounded-t-[32px] bg-white/60 p-3 max-md:bg-transparent max-md:p-0 sm:p-4">
            <div className="flex items-center gap-2 md:hidden">
              <SearchBox value={search} onChange={setSearch} placeholder={t(approving ? "requests.filters.searchName" : "requests.filters.search")} />
              <FilterButton count={sheetCount} onClick={() => setSheet(true)} />
            </div>

            <div className="flex gap-2 overflow-x-auto max-md:hidden lg:flex-wrap lg:overflow-visible">
              <FilterPill
                label={t("requests.filters.request")}
                value={kind}
                options={KINDS.slice(1).map((value) => ({ value, label: t(`navigation.${value}`) }))}
                onChange={(value) => {
                  setType("all");
                  update({ kind: value === "all" ? null : value });
                }}
              />
              <FilterPill label={t("requests.filters.type")} value={chosenType} options={types.map(([value, label]) => ({ value, label }))} onChange={setType} />
              <FilterPill
                label={t("requests.status")}
                value={status}
                options={STATUSES.map((value) => ({ value, label: t(`home.status.${value}`) }))}
                onChange={setStatus}
              />
              <FilterPill
                label={t("requests.filters.period")}
                value={period}
                options={PERIODS.map((value) => ({ value, label: t(`requests.filters.${value}`) }))}
                onChange={setPeriod}
              />
              <SearchBox value={search} onChange={setSearch} placeholder={t(approving ? "requests.filters.searchName" : "requests.filters.search")} />
              {filtered && (
                <button type="button" onClick={clearFilters} className="h-12 shrink-0 rounded-full px-3 text-label font-semibold text-primary max-md:h-9">
                  {t("requests.filters.clear")}
                </button>
              )}
            </div>
          </div>

          <div className="relative hidden shrink-0 items-center gap-2 pb-3 ps-6 lg:flex">
            <span
              aria-hidden
              className="absolute bottom-0 start-0 h-6 w-6 bg-[radial-gradient(circle_at_top_right,transparent_23.5px,var(--glass-60)_24px)] rtl:bg-[radial-gradient(circle_at_top_left,transparent_23.5px,var(--glass-60)_24px)]"
            />
            <button
              type="button"
              onClick={() => setShowBalances(true)}
              title={t("requests.balancesTitle")}
              aria-label={t("requests.balancesTitle")}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white"
            >
              <LeaveIcon className="h-5 w-5" />
            </button>
            {newButton}
          </div>
        </div>

        <div className="rounded-b-[32px] bg-white/60 p-3 pt-0 max-md:bg-transparent max-md:p-0 max-md:pt-2 sm:p-4 sm:pt-0 lg:rounded-se-[32px] lg:pt-4">
          {!list.length && <Empty text={t(filtered ? "requests.filters.noMatch" : "requests.empty")} />}

          {list.length > 0 && (
            <>
              <ul className="stagger grid gap-2 md:grid-cols-2 lg:hidden">
                {list.slice(0, shown).map((item, index, all) => {
                  // phone: a small heading where "this week" ends
                  const group = (entry: RequestItem) => (Date.now() - new Date(entry.createdAt).getTime() < 7 * 864e5 ? "week" : "earlier");
                  const heading = phone && !sort && (index === 0 || group(all[index - 1]) !== group(item)) ? group(item) : null;
                  return (
                    <Fragment key={item.id}>
                      {heading && <li className="px-1.5 pt-2 text-caption font-medium uppercase tracking-wide text-muted-foreground">{t(`requests.phone.${heading}`)}</li>}
                      <RequestCard item={item} approving={approving} onOpen={() => openItem(item)} />
                    </Fragment>
                  );
                })}
              </ul>
              <div className="hidden lg:block">
                <RequestTable
                  items={list.slice(0, shown)}
                  approving={approving}
                  sort={sort}
                  onSort={(key) => setSort({ key, ascending: sort?.key === key ? !sort.ascending : key === "who" })}
                  onOpen={openItem}
                />
              </div>
            </>
          )}

          {list.length > shown && (
            <button
              type="button"
              onClick={() => setShown(shown + step)}
              className="mx-auto mt-3 block h-10 rounded-full bg-white px-5 text-label font-semibold text-primary max-md:h-12 max-md:w-full"
            >
              {t("requests.showMore")}
            </button>
          )}
        </div>
      </section>

      {open && selected && (
        <RequestDetails
          key={open.id}
          item={open}
          approving={selected.approving}
          answering={answering}
          onClose={() => setSelected(null)}
          onAnswer={(action, reason) => send(open, action, reason)}
        />
      )}

      {sheet && (
        <FilterSheet
          count={sheetCount}
          onClose={() => setSheet(false)}
          onClear={() => {
            setType("all");
            setPeriod("all");
            update({ kind: null });
          }}
          groups={[
            {
              label: t("requests.filters.request"),
              value: kind,
              options: KINDS.slice(1).map((value) => ({ value, label: t(`navigation.${value}`) })),
              onChange: (value) => {
                setType("all");
                update({ kind: value === "all" ? null : value });
              },
            },
            { label: t("requests.filters.type"), value: chosenType, options: types.map(([value, label]) => ({ value, label })), onChange: setType },
            {
              label: t("requests.filters.period"),
              value: period,
              options: PERIODS.map((value) => ({ value, label: t(`requests.filters.${value}`) })),
              onChange: setPeriod,
            },
          ]}
        />
      )}

      {showOvertime && <OvertimeModal items={approvedOvertime} onClose={() => setShowOvertime(false)} />}

      {showBalances && <LeaveBalancesModal balances={balances} onClose={() => setShowBalances(false)} />}

      {choosing && (
        <NewRequestModal
          onClose={() => setChoosing(false)}
          onPick={(picked) => {
            setChoosing(false);
            openModal(picked);
          }}
        />
      )}
    </div>
  );
};

export default Requests;
