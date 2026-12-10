import { Calendar, CalendarDays, Clock3, FileText, TimerReset } from "lucide-react";
import { MyRequestList } from "@/components/requests/MyRequestList";
import { useMyOvertimes } from "@/hooks/Overtime/useMyOvertimes";
import { formatDate, formatDateTime } from "@/lib/format";
import AddOvertimeRequestModal from "./RequestOvertimeModal";

type Overtime = ReturnType<typeof useMyOvertimes>["requests"][number];

const getDate = (r: Overtime) => r.workDate;
const getType = (r: Overtime) => r.overtimeTypeId?.typeKey;
const getSearchText = (r: Overtime) => formatDate(r.workDate);
const getValue = (r: Overtime) => r.hours || 0;
const formatValue = (hours: number) => `${hours.toFixed(1)} hrs`;

const typeIcon = (typeKey = "") => {
  const type = typeKey.toLowerCase();
  if (type.includes("weekend") || type.includes("عطلة")) return <Calendar className="h-5 w-5" />;
  if (type.includes("holiday") || type.includes("عيد")) return <CalendarDays className="h-5 w-5" />;
  if (type.includes("emergency") || type.includes("طارئ")) return <Clock3 className="h-5 w-5" />;
  return <TimerReset className="h-5 w-5" />;
};

const MyOvertimeRequests = ({ embedded = false }: { embedded?: boolean }) => {
  const list = useMyOvertimes();
  const { t } = list;

  return (
    <MyRequestList<Overtime>
      embedded={embedded}
      {...list}
      tKey="myOvertimeRequestsPage"
      icon={TimerReset}
      createLabel={t("buttons.newOvertimeRequest")}
      summaryTitle="Overtime Summary"
      totalLabel="Total Hours"
      searchPlaceholder="Search by type or date..."
      getDate={getDate}
      getType={getType}
      getSearchText={getSearchText}
      getValue={getValue}
      formatValue={formatValue}
      columns={[
        { label: "Date", icon: CalendarDays, cell: (r) => formatDate(r.workDate) },
        { label: "Type", icon: FileText, cell: (r) => getType(r) || "-" },
        { label: "Start", icon: Clock3, cell: (r) => formatDateTime(r.startTime) },
        { label: "End", icon: Clock3, cell: (r) => formatDateTime(r.endTime) },
        { label: "Hours", icon: TimerReset, cell: (r) => `${r.hours?.toFixed(1)}h` },
      ]}
      getCardIcon={(r) => typeIcon(getType(r))}
      getCardSubtitle={(r) => (
        <>
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{formatDate(r.workDate)}</span>
        </>
      )}
      getDetails={(r) => [
        { label: "Date", value: formatDate(r.workDate) },
        { label: "Hours", value: formatValue(getValue(r)) },
        { label: "Start", value: formatDateTime(r.startTime) },
        { label: "End", value: formatDateTime(r.endTime) },
      ]}
      renderCreateModal={(close) => <AddOvertimeRequestModal isOpen onClose={close} />}
    />
  );
};

export default MyOvertimeRequests;
