import { HandCoins } from "lucide-react";
import StatusBadge from "@/components/portal/StatusBadge";
import { ManagerRequestList } from "@/components/requests/ManagerRequestList";
import { useManagerAdvances } from "@/hooks/Advance/useManagerAdvances";
import { formatDate } from "@/lib/format";
import type { AdvanceRequest } from "@/rtk/interfaces";
import ManagerAdvanceRequestModal from "./ManagerAdvanceRequestModal";

interface ManagerAdvanceRequestsProps {
  embedded?: boolean;
  highlightId?: string | null;
}

const getDate = (req: AdvanceRequest) => req.createdAt;
const amount = (req: AdvanceRequest) => `$${req.amount?.toFixed(2) || "-"}`;

const ManagerAdvanceRequests = (props: ManagerAdvanceRequestsProps) => {
  const {
    data,
    limit,
    setLimit,
    mobileLimit,
    isMobile,
    selectedRequest,
    setSelectedRequest,
    updating,
    handleApprove,
    handleReject,
    ...list
  } = useManagerAdvances();

  return (
    <ManagerRequestList<AdvanceRequest>
      {...props}
      {...list}
      tKey="managerAdvanceRequestsPage"
      noun="advance"
      icon={HandCoins}
      requests={data?.data ?? []}
      onClearFilters={() => {
        list.setStatusFilter("");
        list.setSearchInput("");
      }}
      perPage={isMobile ? mobileLimit : limit}
      setPerPage={isMobile ? undefined : setLimit}
      onSelect={setSelectedRequest}
      getDate={getDate}
      columns={[
        {
          label: "Amount",
          icon: HandCoins,
          cell: (req) => <span className="text-sm font-medium text-slate-700">{amount(req)}</span>,
        },
      ]}
      renderDetails={(req) => (
        <>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
              <HandCoins className="h-4 w-4 text-blue-600" />
              <span>Request Details</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Amount</span>
                <span className="text-sm font-semibold text-slate-700">{amount(req)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Date</span>
                <span className="text-sm text-slate-600">{formatDate(getDate(req))}</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Status</p>
            <div className="mt-1">
              <StatusBadge status={req.status as any} />
            </div>
          </div>
        </>
      )}
    >
      {selectedRequest && (
        <ManagerAdvanceRequestModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          submitting={updating}
        />
      )}
    </ManagerRequestList>
  );
};

export default ManagerAdvanceRequests;
