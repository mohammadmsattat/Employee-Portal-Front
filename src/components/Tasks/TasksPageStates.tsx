// Loading, empty and error states of the Tasks page.
import { Inbox, WifiOff, RefreshCw } from "@/components/icons";
import { Button } from "@/components/ui/button";

/* =========================
   SKELETONS
========================= */

export const SidebarSkeleton = () => (
  <div className="w-full min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="mb-4 h-8 w-32 animate-pulse rounded-xl bg-slate-200" />
    <div className="space-y-3">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-2xl bg-slate-100" />
      ))}
    </div>
  </div>
);

export const SidebarSkeletonMobile = () => (
  <div className="space-y-3 p-2">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
    ))}
  </div>
);

export const FiltersSkeleton = () => (
  <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex flex-wrap gap-3">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="h-10 w-32 animate-pulse rounded-2xl bg-slate-100"
        />
      ))}
    </div>
  </div>
);

export const FiltersSkeletonMobile = () => (
  <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
    <div className="flex items-center justify-between">
      <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-6 w-16 animate-pulse rounded-lg bg-slate-200" />
    </div>
  </div>
);

export const TableSkeleton = () => (
  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-100 p-4">
      <div className="flex items-center justify-between">
        <div className="h-6 w-44 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-10 w-28 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>

    <div className="space-y-3 p-4">
      {[...Array(7)].map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-2xl border border-slate-100 p-4"
        >
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 animate-pulse rounded-2xl bg-slate-200" />
            <div className="space-y-2">
              <div className="h-4 w-56 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-3 w-32 animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>

          <div className="flex gap-2">
            {[...Array(3)].map((_, j) => (
              <div
                key={j}
                className="h-9 w-9 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const TableSkeletonMobile = () => (
  <div className="space-y-4">
    {[...Array(4)].map((_, i) => (
      <div
        key={i}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="h-5 w-40 animate-pulse rounded-lg bg-slate-200" />
            <div className="flex gap-1">
              {[...Array(4)].map((_, j) => (
                <div
                  key={j}
                  className="h-8 w-8 animate-pulse rounded-lg bg-slate-200"
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[...Array(3)].map((_, j) => (
              <div
                key={j}
                className="h-6 w-16 animate-pulse rounded-full bg-slate-200"
              />
            ))}
          </div>
          <div className="h-2 w-full animate-pulse rounded-full bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);

/* =========================
   STATES
========================= */

export const EmptyState = ({ text }) => (
  <div className="flex min-h-[300px] sm:min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white text-slate-400">
    <div className="mb-4 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-slate-100">
      <Inbox className="h-8 w-8 sm:h-10 sm:w-10" />
    </div>
    <p className="text-sm font-medium px-4 text-center">{text}</p>
  </div>
);

export const ErrorState = ({ text, onRetry }) => (
  <div className="flex min-h-[300px] sm:min-h-[420px] flex-col items-center justify-center rounded-3xl border border-red-100 bg-white px-4 sm:px-6 text-center">
    <div className="mb-4 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-red-50">
      <WifiOff className="h-8 w-8 sm:h-10 sm:w-10 text-red-500" />
    </div>

    <h3 className="text-base font-semibold text-slate-800">
      Connection Problem
    </h3>

    <p className="mt-2 max-w-sm text-sm text-slate-500">{text}</p>

    {onRetry && (
      <Button
        onClick={onRetry}
        className="mt-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-sm sm:text-base"
      >
        <RefreshCw className="mr-2 h-4 w-4" />
        Retry
      </Button>
    )}
  </div>
);
