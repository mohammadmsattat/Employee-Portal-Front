import { useTranslation } from "react-i18next";
import { Wallet } from "@/components/icons";
import { amountText } from "@/lib/payFormat";
import { useGetMyPayQuery } from "@/rtk/Pay/myPayApi";
import HomeCard, { Empty } from "./HomeCard";

// A small card: what the company still owes the employee. The month list is on the pay page.
export default function PayCard({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { data, isError } = useGetMyPayQuery(undefined, { refetchOnMountOrArgChange: true });
  const pay = data?.data;
  const owed = amountText(pay?.totalOwed ?? 0, pay?.currency);

  return (
    <HomeCard title={t("pay.card")} to="/pay" id="pay" icon={Wallet} summary={<bdi>{pay ? owed : "—"}</bdi>} className={className}>
      {isError || !pay ? (
        <Empty text={t("pay.failed")} />
      ) : (
        <>
          <p className="text-[32px] font-light leading-none text-foreground">
            <bdi>{owed}</bdi>
          </p>
          <p className="mt-2 text-caption text-muted-foreground">{pay.totalOwed > 0 ? t("pay.owedHint") : t("pay.nothingOwed")}</p>
        </>
      )}
    </HomeCard>
  );
}
