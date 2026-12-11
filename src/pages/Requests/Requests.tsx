// One place for leave, overtime and advance: my requests, and the ones waiting for me.
import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Info, Plus } from "@/components/icons";
import LoadingFull from "@/components/ui/LoadingSkeleton";
import { Empty } from "@/components/home/HomeCard";
import { hoursText } from "@/components/home/dates";
import { RequestCard } from "@/components/requests/RequestCard";
import { RequestDetails } from "@/components/requests/RequestDetails";
import { NewRequestModal } from "@/components/requests/NewRequestModal";
import { LeaveBalancesModal } from "@/components/requests/LeaveBalancesModal";
import type { LayoutContext } from "@/components/layout/Layout";
import { useRequests, type RequestItem } from "@/hooks/requests/useRequests";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const KINDS = ["all", "leave", "overtime", "advance"] as const;
const STATUSES = ["all", "pending", "approved", "rejected"] as const;
const STEP = 10;

const Requests = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { openModal } = useOutletContext<LayoutContext>();
  const [params, setParams] = useSearchParams();
  const { mine, approvals, balances, isLoading, approvalsLoading, answer, answering } = useRequests();

  const tab = params.get("tab") === "approvals" ? "approvals" : "mine";
  const kind = params.get("kind") ?? "all";
  const highlight = params.get("highlight");

  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [shown, setShown] = useState(STEP);
  const [selected, setSelected] = useState<{ id: string; approving: boolean } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [showBalances, setShowBalances] = useState(false);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
    setShown(STEP);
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

  const list = (approving ? approvals : mine).filter(
    (item) => (kind === "all" || item.kind === kind) && (status === "all" || item.status === status),
  );
  const open = selected && (selected.approving ? approvals : mine).find((item) => item.id === selected.id);

  const annual = balances.find((balance) => balance.typeKey === "annual");

  const overtimeHours = mine
    .filter((item) => item.kind === "overtime" && item.status === "approved")
    .reduce((sum, item) => sum + (item.hours || 0), 0);

  const numbers = [
    { label: t("requests.numbers.leaveLeft"), value: annual ? annual.remainingDays : "—", onOpen: () => setShowBalances(true) },
    { label: t("requests.numbers.overtime"), value: hoursText(overtimeHours) },
    { label: t("requests.numbers.waiting"), value: mine.filter((item) => item.status === "pending").length },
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

  return (
    <div className="mx-auto max-w-3xl space-y-3 py-1 sm:space-y-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[32px] font-light leading-tight tracking-tight text-foreground sm:text-display">{t("requests.title")}</h1>
        <button
          type="button"
          onClick={() => setChoosing(true)}
          className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white shadow-[0_10px_20px_rgba(10,102,232,0.28)] transition hover:bg-portal-hover"
        >
          <Plus className="h-5 w-5" />
          {t("requests.new")}
        </button>
      </header>

      {isApprover && (
        <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1">
          {(["mine", "approvals"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => update({ tab: value === "mine" ? null : value })}
              className={cn(
                "flex h-11 items-center justify-center gap-2 rounded-full text-label font-semibold transition",
                (value === "approvals") === approving ? "bg-primary text-white" : "text-muted-foreground",
              )}
            >
              {t(`requests.tabs.${value}`)}
              {value === "approvals" && waitingForMe > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-caption text-foreground">
                  {waitingForMe}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {!approving && (
        <dl className="grid grid-cols-3 gap-2 sm:gap-4">
          {numbers.map((number) => (
            <div key={number.label} className="relative flex flex-col items-center justify-start rounded-[28px] bg-white/75 px-2 py-3 text-center sm:py-4">
              <dt className="text-caption leading-tight text-muted-foreground">{number.label}</dt>
              <dd className="mt-1 text-[26px] font-light leading-tight text-foreground sm:text-title">{number.value}</dd>
              {number.onOpen && (
                <button type="button" onClick={number.onOpen} aria-label={t("requests.balancesTitle")} className="absolute inset-0 rounded-[28px]">
                  <Info className="absolute end-2 top-2 h-4 w-4 text-primary" />
                </button>
              )}
            </div>
          ))}
        </dl>
      )}

      <section className="rounded-[28px] bg-white/75 p-3 sm:p-6">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {KINDS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => update({ kind: value === "all" ? null : value })}
              className={cn(
                "h-10 shrink-0 rounded-full px-4 text-label font-semibold transition",
                kind === value ? "bg-primary text-white" : "bg-white text-foreground hover:bg-secondary",
              )}
            >
              {value === "all" ? t("requests.all") : t(`navigation.${value}`)}
            </button>
          ))}
          <select
            aria-label={t("requests.status")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setShown(STEP);
            }}
            className="ms-auto h-10 shrink-0 rounded-full border-0 bg-white px-3 text-label font-semibold text-foreground"
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value === "all" ? t("requests.anyStatus") : t(`home.status.${value}`)}
              </option>
            ))}
          </select>
        </div>

        {list.length ? (
          <ul className="space-y-2">
            {list.slice(0, shown).map((item) => (
              <RequestCard key={item.id} item={item} approving={approving} onOpen={() => setSelected({ id: item.id, approving })} />
            ))}
          </ul>
        ) : (
          <Empty text={t("requests.empty")} />
        )}

        {list.length > shown && (
          <button
            type="button"
            onClick={() => setShown(shown + STEP)}
            className="mx-auto mt-3 block h-10 rounded-full bg-white px-5 text-label font-semibold text-primary"
          >
            {t("requests.showMore")}
          </button>
        )}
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
