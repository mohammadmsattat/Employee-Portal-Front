import { Calendar, FileText, HandCoins } from "lucide-react";
import { MyRequestList } from "@/components/requests/MyRequestList";
import { useMyAdvanceRequests } from "@/hooks/Advance/useMyAdvanceRequests";
import { formatDate } from "@/lib/format";
import AddAdvanceRequestModal from "./AddAdvanceRequestModal";

type Advance = ReturnType<typeof useMyAdvanceRequests>["requests"][number];

const getDate = (r: Advance) => r.createdAt;
const getType = (r: Advance) => r.advanceTypeId?.typeKey;
const getSearchText = (r: Advance) => String(r.amount ?? "");
const getValue = (r: Advance) => r.amount || 0;
const formatValue = (amount: number) => `$${amount.toFixed(2)}`;
const EXTRA_STATUSES = [{ value: "paid", label: "Paid" }];

const MyAdvanceRequests = ({ embedded = false }: { embedded?: boolean }) => {
  const list = useMyAdvanceRequests();
  const { t } = list;

  return (
    <MyRequestList<Advance>
      embedded={embedded}
      {...list}
      tKey="myAdvanceRequestsPage"
      icon={HandCoins}
      createLabel={t("myAdvanceRequestsPage.newRequest")}
      summaryTitle="Advance Summary"
      totalLabel="Total Amount"
      searchPlaceholder="Search by type or amount..."
      extraStatuses={EXTRA_STATUSES}
      getDate={getDate}
      getType={getType}
      getSearchText={getSearchText}
      getValue={getValue}
      formatValue={formatValue}
      columns={[
        { label: "Type", icon: FileText, cell: (r) => getType(r) || "-" },
        { label: "Amount", icon: HandCoins, cell: (r) => formatValue(getValue(r)) },
        { label: "Installments", icon: Calendar, cell: (r) => r.installments || "-" },
        { label: "Date", icon: Calendar, cell: (r) => formatDate(r.createdAt) },
      ]}
      getCardIcon={() => <HandCoins className="h-5 w-5" />}
      getCardSubtitle={(r) => (
        <>
          <span className="font-medium">{formatValue(getValue(r))}</span>
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span>{r.installments} installments</span>
        </>
      )}
      getDetails={(r) => [
        { label: "Amount", value: formatValue(getValue(r)) },
        { label: "Installments", value: r.installments || "-" },
        { label: "Date", value: formatDate(r.createdAt), wide: true },
      ]}
      renderCreateModal={(close) => <AddAdvanceRequestModal isOpen onClose={close} />}
    />
  );
};

export default MyAdvanceRequests;
