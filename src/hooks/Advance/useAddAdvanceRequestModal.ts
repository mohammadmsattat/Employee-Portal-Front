// hooks/useAddAdvanceRequestModal.ts
import { useState, useMemo, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import i18n from "@/i18n";
import { useCreateAdvanceRequestMutation } from "@/rtk/Advance/advanceRequestApi";
import { useGetAllAdvanceTypesQuery } from "@/rtk/Advance/advanceTypeApi";

interface FormState {
  advanceTypeId: string;
  amount: string;
  installments: string;
  split: boolean;
  reason: string;
  attachment: File | null;
}

/**
 * Custom hook for managing Add Advance Request modal
 */
export const useAddAdvanceRequestModal = ({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) => {
  const { toast } = useToast();

  // ===== Get user & group from localStorage =====
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  const group = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("group") || "null");
    } catch {
      return null;
    }
  }, []);

  // ===== Form state =====
  const [formData, setFormData] = useState<FormState>({
    advanceTypeId: "",
    amount: "",
    installments: "",
    split: false,
    reason: "",
    attachment: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ===== Lock body scroll when modal is open =====
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // ===== Fetch advance types =====
  const { data: advanceTypesData, isLoading: isAdvanceTypesLoading } =
    useGetAllAdvanceTypesQuery(
      {
        policyId: group?.advancePolicy?._id || "",
        page: 1,
        limit: 100,
      },
      { skip: !group?.advancePolicy?._id },
    );

  // ===== Selected advance type based on form =====
  const selectedAdvanceType = useMemo(() => {
    return advanceTypesData?.data?.find(
      (t: any) => t._id === formData.advanceTypeId,
    );
  }, [advanceTypesData, formData.advanceTypeId]);

  const salary = Number(user?.salary?.amount ?? user?.salary) || 0;
  const maxAmount = (salary * (Number((selectedAdvanceType as any)?.maxPercentageOfSalary) || 0)) / 100;

  const maxMonths = Number((selectedAdvanceType as any)?.maxMonthsInstallments) || 0;

  const [createAdvanceRequest] = useCreateAdvanceRequestMutation();

  // ===== Submit handler =====
  const handleSubmit = async () => {
    if (!user) return;

    //  Basic validation
    if (
      !formData?.advanceTypeId ||
      !formData?.amount ||
      !formData?.reason?.trim()
    ) {
      toast({
        title: i18n.t("requests.toast.missing"),
        variant: "destructive",
      });
      return;
    }

    if (Number(formData?.amount) <= 0) {
      toast({
        title: i18n.t("requests.toast.amount"),
        variant: "destructive",
      });
      return;
    }

    const requestedAmount = Number(formData.amount);

    //  Policy validations
    if (maxAmount > 0 && requestedAmount > maxAmount) {
      toast({
        title: i18n.t("requests.toast.maxAmount", { max: maxAmount }),
        variant: "destructive",
      });
      return;
    }

    // parts are only sent when the switch is on: no switch means the whole amount at once
    if (formData.split && selectedAdvanceType?.allowInstallments !== false) {
      const months = Number(formData.installments);
      if (!Number.isInteger(months) || months < 2) {
        toast({ title: i18n.t("requests.toast.monthsInvalid"), variant: "destructive" });
        return;
      }
      if (maxMonths > 0 && months > maxMonths) {
        toast({ title: i18n.t("requests.toast.maxMonths", { max: maxMonths }), variant: "destructive" });
        return;
      }
    }

    if (selectedAdvanceType?.requiresAttachment && !formData.attachment) {
      toast({
        title: i18n.t("requests.toast.attachment"),
        variant: "destructive",
      });
      return;
    }

    // ===== Submit request =====
    setIsSubmitting(true);
    try {
      const data = new FormData();
      data.append("advanceTypeId", formData.advanceTypeId);
      data.append("amount", formData.amount);
      // data.append("salarySnapshot", user.salary);
      data.append("userId", user._id);
      data.append("managerId", user.directManager);
      data.append("companyId", user.companyId);

      if (formData.split && selectedAdvanceType?.allowInstallments !== false && formData.installments)
        data.append("installments", formData.installments);
      data.append("reason", formData.reason);
      if (formData.attachment) data.append("attachment", formData.attachment);

      await createAdvanceRequest(data).unwrap();

      toast({
        title: i18n.t("requests.toast.sent"),
      });

      // Reset form & close modal
      setFormData({
        advanceTypeId: "",
        amount: "",
        installments: "",
        split: false,
        reason: "",
        attachment: null,
      });
      onClose();
    } catch (error: any) {
      // the backend sends a code for each rule: show it in the employee's language
      const code = error?.data?.code;
      const known = code && i18n.exists(`requests.advanceErrors.${code}`);
      toast({
        title: i18n.t("requests.toast.failed"),
        description: known
          ? i18n.t(`requests.advanceErrors.${code}`, {
              max: maxAmount,
              percent: Number((selectedAdvanceType as any)?.maxPercentageOfSalary) || 100,
              months: maxMonths,
              needed: Number((selectedAdvanceType as any)?.minMonthsAfterJoin) || 0,
            })
          : error?.data?.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    formData,
    setFormData,
    isSubmitting,
    advanceTypesData,
    isAdvanceTypesLoading,
    selectedAdvanceType,
    maxAmount,
    maxMonths,
    handleSubmit,
  };
};
