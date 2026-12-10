import { CalendarDays, Clock3, TimerReset } from "lucide-react";
import StatusBadge from "@/components/portal/StatusBadge";
import { ManagerRequestList } from "@/components/requests/ManagerRequestList";
import { useManagerOvertimeRequests } from "@/hooks/Overtime/useManagerOvertimeRequests";
import { formatDate } from "@/lib/format";
import type { OvertimeRequest } from "@/rtk/interfaces";
import ManagerOvertimeRequestModal from "./ManagerOvertimeRequestModal";

interface ManagerOvertimeRequestsProps {
  embedded?: boolean;
  highlightId?: string | null;
}

const getDate = (req: OvertimeRequest) => req.workDate || req.createdAt;

const ManagerOvertimeRequests = (props: ManagerOvertimeRequestsProps) => {
  const {
    data,
    limit,
    setLimit,
    selectedRequest,
    setSelectedRequest,
    updating,
    handleApprove,
    handleReject,
    resetFilters,
    ...list
  } = useManagerOvertimeRequests();

  return (
    <ManagerRequestList<OvertimeRequest>
      {...props}
      {...list}
      tKey="managerOvertimeRequestsPage"
      noun="overtime"
      icon={TimerReset}
      requests={data?.data ?? []}
      onClearFilters={resetFilters}
      perPage={limit}
      setPerPage={setLimit}
      onSelect={setSelectedRequest}
      getDate={getDate}
      columns={[
        {
          label: "Hours",
          icon: TimerReset,
          cell: (req) => (
            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-medium text-slate-600">
              {req.hours || "-"}h
            </span>
          ),
        },
      ]}
      renderDetails={(req) => (
        <>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
              <CalendarDays className="h-4 w-4 text-blue-600" />
              <span>Date & Time</span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-700">{formatDate(getDate(req))}</p>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock3 className="h-3.5 w-3.5" />
                <span>
                  {req.startTime} - {req.endTime}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Hours</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-700">{req.hours || "-"}h</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Status</p>
              <div className="mt-1">
                <StatusBadge status={req.status as any} />
              </div>
            </div>
          </div>
        </>
      )}
    >
      {selectedRequest && (
        <ManagerOvertimeRequestModal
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

export default ManagerOvertimeRequests;
