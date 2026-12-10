// An employee's own requests: filters, history table, period summary and phone cards.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { TFunction } from "i18next";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  Plus,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import PortalCard from "@/components/portal/PortalCard";
import StatusBadge from "@/components/portal/StatusBadge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import LoadingFull from "@/components/ui/LoadingSkeleton";
import { MobileCard, MobileCardContent, MobileCardHeader, MobileCardValue } from "@/components/ui/MobileCard";
import UnifiedPagination from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Request = { _id: string; status?: any };
type Column<T> = { label: string; icon: LucideIcon; cell: (req: T) => React.ReactNode };
type Field = { label: string; value: React.ReactNode; wide?: boolean };

export type MyRequestListProps<T extends Request> = {
  embedded?: boolean;
  /** Translation block, e.g. "myOvertimeRequestsPage". */
  tKey: string;
  t: TFunction;
  icon: LucideIcon;
  createLabel: string;
  summaryTitle: string;
  totalLabel: string;
  searchPlaceholder: string;

  requests: T[];
  isLoading: boolean;
  statusFilter: string;
  setStatusFilter: (value: any) => void;
  page: number;
  setPage: (page: number) => void;
  limit: number;
  setLimit: (value: number) => void;
  totalPages: number;
  /** Statuses offered besides pending, approved and rejected. */
  extraStatuses?: { value: string; label: string }[];

  /** Date used by the period filter. */
  getDate: (req: T) => string;
  getType: (req: T) => string | undefined;
  /** Text the search box looks in, besides the type. */
  getSearchText: (req: T) => string;
  /** Hours, amount... summed in the summary card. */
  getValue: (req: T) => number;
  formatValue: (value: number) => string;

  columns: Column<T>[];
  getCardIcon: (req: T) => React.ReactNode;
  getCardSubtitle: (req: T) => React.ReactNode;
  getDetails: (req: T) => Field[];
  renderCreateModal: (close: () => void) => React.ReactNode;
};

export function MyRequestList<T extends Request>({
  embedded = false,
  tKey,
  t,
  icon: Icon,
  createLabel,
  summaryTitle,
  totalLabel,
  searchPlaceholder,
  requests,
  isLoading,
  statusFilter,
  setStatusFilter,
  page,
  setPage,
  limit,
  setLimit,
  totalPages,
  extraStatuses = [],
  getDate,
  getType,
  getSearchText,
  getValue,
  formatValue,
  columns,
  getCardIcon,
  getCardSubtitle,
  getDetails,
  renderCreateModal,
}: MyRequestListProps<T>) {
  const [isModalOpen, setModalOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"week" | "month" | "custom">("month");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const types = Array.from(new Set(requests.map(getType).filter(Boolean))) as string[];

  const filtered = useMemo(() => {
    let from: Date | null = null;
    let to: Date | null = null;

    if (viewMode === "week") {
      const now = new Date();
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
    } else if (viewMode === "month") {
      from = month;
      to = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    } else if (customStart && customEnd) {
      from = new Date(customStart);
      to = new Date(customEnd);
    }
    to?.setHours(23, 59, 59, 999);

    const query = search.toLowerCase();

    return requests.filter((req) => {
      const date = new Date(getDate(req));
      if (from && to && !(date >= from && date <= to)) return false;
      if (filterType && getType(req) !== filterType) return false;
      if (query && !`${getType(req) ?? ""}\n${getSearchText(req)}`.toLowerCase().includes(query)) return false;
      return !statusFilter || req.status === statusFilter;
    });
  }, [requests, viewMode, month, customStart, customEnd, search, filterType, statusFilter, getDate, getType, getSearchText]);

  const sum = (...statuses: string[]) =>
    filtered
      .filter((req) => !statuses.length || statuses.includes(req.status))
      .reduce((total, req) => total + (getValue(req) || 0), 0);

  const total = sum();
  const share = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
  const stats = [
    { label: "Approved", value: sum("approved", "paid"), color: "emerald" as const, icon: CheckCircle2 },
    { label: "Pending", value: sum("pending"), color: "amber" as const, icon: Clock },
    { label: "Rejected", value: sum("rejected"), color: "rose" as const, icon: X },
  ];

  const statusOptions = [
    { value: "", label: "All" },
    { value: "pending", label: t(`${tKey}.pending`) },
    { value: "approved", label: t(`${tKey}.approved`) },
    { value: "rejected", label: t(`${tKey}.rejected`) },
    ...extraStatuses,
  ];

  const activeFilters = [filterType, search, viewMode !== "month", statusFilter].filter(Boolean).length;

  const shiftMonth = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const goToCurrentMonth = () => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const resetFilters = () => {
    setFilterType(null);
    setSearch("");
    setViewMode("month");
    setCustomStart("");
    setCustomEnd("");
    setStatusFilter("");
    goToCurrentMonth();
  };

  const periodLabel =
    viewMode === "week"
      ? "This Week"
      : viewMode === "month"
        ? month.toLocaleString("en-US", { month: "long", year: "numeric" })
        : customStart && customEnd
          ? `${formatDate(customStart)} - ${formatDate(customEnd)}`
          : "All Time";

  if (isLoading) {
    const loader = <LoadingFull titleLines={1} cardLines={4} className="min-h-[40vh]" />;
    return embedded ? loader : <Layout>{loader}</Layout>;
  }

  const chip = (active: boolean) =>
    cn(
      "h-7 px-3 rounded-md text-xs font-medium transition",
      active ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50",
    );
  const dateInput =
    "h-7 rounded-md border border-slate-200 px-2 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 w-32";
  const emptyState = (
    <EmptyState icon={Icon} title={t(`${tKey}.noRequests`)} description={t(`${tKey}.noRequestsDesc`)} />
  );
  const pagination = (
    <UnifiedPagination
      currentPage={page}
      totalPages={totalPages}
      setCurrentPage={setPage}
      perPage={limit}
      setPerPage={setLimit}
      className="mt-2"
    />
  );
  const headClass = "text-center text-[10px] font-semibold text-slate-400 uppercase tracking-wider py-2.5";

  const content = (
    <>
      <div className="space-y-5">
        {!embedded && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" asChild className="rounded-lg hidden md:flex">
                <Link to="/">
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{t(`${tKey}.title`)}</h1>
                <p className="text-sm text-slate-500">{t(`${tKey}.subtitle`)}</p>
              </div>
            </div>

            <Button
              onClick={() => setModalOpen(true)}
              className="h-10 rounded-lg bg-blue-600 px-4 font-medium text-white shadow-lg hover:bg-blue-700 transition-all"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              {createLabel}
            </Button>
          </div>
        )}

        {/* Filters */}
        <PortalCard className="!p-0 overflow-hidden">
          <div className="flex items-center gap-2 pr-5">
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex flex-1 items-center gap-2 px-5 py-3 hover:bg-slate-50/50 transition-colors"
            >
              <Filter className={cn("h-4 w-4 transition-colors", activeFilters ? "text-blue-500" : "text-slate-400")} />
              <span className="text-sm font-medium text-slate-700">Filters</span>
              {activeFilters > 0 && (
                <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-blue-50 text-[10px] font-medium text-blue-600">
                  {activeFilters}
                </span>
              )}
              <ChevronDown
                className={cn("ml-auto h-4 w-4 text-slate-400 transition-transform duration-200", isFilterOpen && "rotate-180")}
              />
            </button>
            {activeFilters > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          {isFilterOpen && (
            <div className="border-t border-slate-100 px-5 py-4 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">Status</label>
                  <div className="flex flex-wrap gap-1">
                    {statusOptions.map((option) => (
                      <button
                        key={option.value || "all"}
                        type="button"
                        onClick={() => setStatusFilter(option.value)}
                        className={cn(chip(statusFilter === option.value), "h-8 flex-1 px-2")}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:w-64">
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">Search</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={searchPlaceholder}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              {types.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1.5">Type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {types.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFilterType(filterType === type ? null : type)}
                        className={chip(filterType === type)}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-slate-500 block mb-1.5">Period</label>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setViewMode("month")} className={chip(viewMode === "month")}>
                    Month
                  </button>
                  <button type="button" onClick={() => setViewMode("week")} className={chip(viewMode === "week")}>
                    This Week
                  </button>
                  <button type="button" onClick={() => setViewMode("custom")} className={chip(viewMode === "custom")}>
                    Custom
                  </button>

                  {viewMode === "month" && (
                    <div className="flex items-center gap-1 ml-1">
                      <button
                        type="button"
                        onClick={() => shiftMonth(-1)}
                        className="h-7 w-7 rounded-md hover:bg-slate-100 flex items-center justify-center transition"
                      >
                        <ChevronLeft className="h-4 w-4 text-slate-500" />
                      </button>
                      <span className="text-xs font-medium text-slate-700 min-w-[100px] text-center">
                        {month.toLocaleString("en-US", { month: "short", year: "numeric" })}
                      </span>
                      <button
                        type="button"
                        onClick={() => shiftMonth(1)}
                        className="h-7 w-7 rounded-md hover:bg-slate-100 flex items-center justify-center transition"
                      >
                        <ChevronRight className="h-4 w-4 text-slate-500" />
                      </button>
                      <button
                        type="button"
                        onClick={goToCurrentMonth}
                        className="h-6 px-2 rounded text-[10px] text-blue-600 hover:bg-blue-50 transition"
                      >
                        Today
                      </button>
                    </div>
                  )}

                  {viewMode === "custom" && (
                    <div className="flex items-center gap-1.5">
                      <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className={dateInput} />
                      <span className="text-xs text-slate-300">→</span>
                      <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className={dateInput} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </PortalCard>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Desktop table (phones use the cards below) */}
          <div className="hidden md:block lg:col-span-3">
            <PortalCard className="!p-0 overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5 bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800">{t(`${tKey}.history`)}</h3>
                </div>
              </div>

              {filtered.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 border-b border-slate-100">
                        {columns.map((column) => (
                          <TableHead key={column.label} className={headClass}>
                            <div className="flex items-center justify-center gap-1.5">
                              <column.icon className="h-3 w-3" />
                              {column.label}
                            </div>
                          </TableHead>
                        ))}
                        <TableHead className={headClass}>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((req) => (
                        <TableRow key={req._id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                          {columns.map((column) => (
                            <TableCell key={column.label} className="text-center text-sm text-slate-700 py-3">
                              {column.cell(req)}
                            </TableCell>
                          ))}
                          <TableCell className="text-center">
                            <StatusBadge status={req.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {pagination}
                </div>
              ) : (
                emptyState
              )}
            </PortalCard>
          </div>

          {/* Period summary */}
          <div className="lg:col-span-1">
            <PortalCard className="!p-0 overflow-hidden sticky top-4">
              <div className="p-4">
                <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{summaryTitle}</h3>
                    <p className="text-[10px] text-slate-400">{periodLabel}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-gradient-to-br from-blue-50 to-blue-100/60 p-4 border border-blue-100/60 mb-4">
                  <p className="text-[10px] font-medium text-blue-600 uppercase tracking-wider">{totalLabel}</p>
                  <p className="mt-1 text-3xl font-bold text-blue-700">{formatValue(total)}</p>
                  <div className="flex items-center gap-3 mt-2 pt-2 border-t border-blue-100/40 text-[10px] text-blue-500">
                    <span>
                      <span className="font-medium">{filtered.length}</span> entries
                    </span>
                    <span className="w-1 h-1 rounded-full bg-blue-300" />
                    <span>
                      Avg: <span className="font-medium">{formatValue(filtered.length ? total / filtered.length : 0)}</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {stats.map((stat) => (
                    <StatsCard
                      key={stat.label}
                      label={stat.label}
                      value={formatValue(stat.value)}
                      color={stat.color}
                      icon={<stat.icon className="h-3.5 w-3.5" />}
                      percentage={share(stat.value)}
                    />
                  ))}
                  <StatsCard
                    label="Requests"
                    value={filtered.length}
                    color="blue"
                    icon={<FileText className="h-3.5 w-3.5" />}
                    percentage={100}
                  />
                </div>
              </div>
            </PortalCard>
          </div>
        </div>

        {/* Phone cards */}
        <div className="space-y-3 md:hidden">
          {filtered.length > 0 ? (
            <>
              {filtered.map((req) => {
                const isExpanded = expandedId === req._id;

                return (
                  <MobileCard
                    key={req._id}
                    compact
                    interactive
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : req._id)}
                    className="overflow-hidden rounded-lg border-slate-200 bg-white p-0 shadow-sm"
                  >
                    <MobileCardHeader noBorder={!isExpanded} className="items-center gap-3 bg-white px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          {getCardIcon(req)}
                        </div>
                        <div className="min-w-0">
                          <MobileCardValue className="truncate leading-tight text-sm">
                            {getType(req) || "-"}
                          </MobileCardValue>
                          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                            {getCardSubtitle(req)}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={req.status} />
                        <ChevronDown
                          className={cn("h-4 w-4 text-slate-400 transition-transform duration-200", isExpanded && "rotate-180")}
                        />
                      </div>
                    </MobileCardHeader>

                    {isExpanded && (
                      <MobileCardContent className="px-4 py-4">
                        <div className="grid grid-cols-2 gap-2">
                          {getDetails(req).map((field) => (
                            <div key={field.label} className={cn("rounded-md bg-slate-50 p-2.5", field.wide && "col-span-2")}>
                              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{field.label}</p>
                              <p className="mt-0.5 text-sm font-medium text-slate-700">{field.value}</p>
                            </div>
                          ))}
                        </div>
                      </MobileCardContent>
                    )}
                  </MobileCard>
                );
              })}
              {pagination}
            </>
          ) : (
            emptyState
          )}
        </div>
      </div>

      {!embedded && isModalOpen && renderCreateModal(() => setModalOpen(false))}
    </>
  );

  return embedded ? content : <Layout>{content}</Layout>;
}

const STAT_COLORS = {
  blue: ["bg-blue-50/50 text-blue-600 border-blue-100", "bg-blue-100/40"],
  emerald: ["bg-emerald-50/50 text-emerald-600 border-emerald-100", "bg-emerald-100/40"],
  amber: ["bg-amber-50/50 text-amber-600 border-amber-100", "bg-amber-100/40"],
  rose: ["bg-rose-50/50 text-rose-600 border-rose-100", "bg-rose-100/40"],
};

const StatsCard = ({
  label,
  value,
  icon,
  color,
  percentage,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  color: keyof typeof STAT_COLORS;
  percentage: number;
}) => (
  <div className={cn("rounded-lg border p-2.5", STAT_COLORS[color][0])}>
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <div className={cn("p-1 rounded", STAT_COLORS[color][1])}>{icon}</div>
        <p className="text-[9px] font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      </div>
      <span className="text-[9px] font-medium text-slate-400">{percentage}%</span>
    </div>
    <p className="mt-0.5 text-base font-bold text-slate-800">{value}</p>
  </div>
);
