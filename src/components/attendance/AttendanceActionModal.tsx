// The check-in / check-out window.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Fingerprint, MapPin } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { AttendanceTimes } from "./AttendanceTimes";
import { locationState } from "./locationState";
import type { AttendanceFingerprint } from "@/interfaces/attendance";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  workedTimeText: string;
  locationLoading: boolean;
  currentLocation: unknown;
  workLocation: unknown;
  isWithinDistance: boolean;
  canAction: boolean;
  isRemoteAttendance: boolean;
  handleFingerprint: () => Promise<void>;
  mode: "Check-in" | "Check-out";
  todayRecords?: AttendanceFingerprint[];
  status?: "success" | "error" | null;
};

// GeolocationPositionError codes
const LOCATION_ERRORS: Record<number, string> = { 1: "blocked", 2: "unavailable", 3: "timeout" };

// Where the "allow location" switch is on this device
const device = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "computer";

const AttendanceActionModal = (props: Props) => {
  const { isOpen, onClose, workedTimeText, locationLoading, currentLocation, isWithinDistance, canAction, isRemoteAttendance, handleFingerprint, mode, todayRecords = [], status } = props;
  const { t, i18n } = useTranslation();
  const [permissionError, setPermissionError] = useState("");

  const location = locationState(props);
  const disabled = isRemoteAttendance ? !canAction : !canAction || locationLoading || !isWithinDistance;
  const locationMissing = !isRemoteAttendance && !locationLoading && !currentLocation;
  const action = t(mode === "Check-in" ? "attendance.actions.checkIn" : "attendance.actions.checkOut");

  // A blocked browser never asks again, so say what to do as soon as the window opens.
  useEffect(() => {
    if (!isOpen || isRemoteAttendance) return;
    if (!window.isSecureContext) return setPermissionError("insecure");

    let permission: PermissionStatus | undefined;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((result) => {
        permission = result;
        if (result.state === "denied") setPermissionError("blocked");
        // allowed in the settings: load again to read the position
        result.onchange = () => result.state === "granted" && window.location.reload();
      })
      .catch(() => {});

    return () => {
      if (permission) permission.onchange = null;
    };
  }, [isOpen, isRemoteAttendance]);

  // Request browser location permission.
  const enableLocation = () => {
    if (!navigator.geolocation) return setPermissionError("unsupported");
    if (!window.isSecureContext) return setPermissionError("insecure");

    setPermissionError("");
    navigator.geolocation.getCurrentPosition(
      () => window.location.reload(),
      (error) => setPermissionError(LOCATION_ERRORS[error.code] ?? "unavailable"),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={action}
      eyebrow={new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" })}
      icon={<Fingerprint className="h-5 w-5" />}
      dismissible
      className="sm:max-w-md"
    >
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <p className={cn("flex items-center gap-1.5 text-label", location.ok ? "text-muted-foreground" : "text-destructive")}>
          <MapPin className="h-4 w-4 shrink-0" />
          {t(location.key)}
        </p>

        {locationMissing && permissionError !== "blocked" && (
          <button type="button" onClick={enableLocation} className="h-11 rounded-full border border-primary/30 px-5 text-label font-semibold text-primary transition hover:bg-primary/5">
            {t("attendance.actions.enableLocation")}
          </button>
        )}

        {permissionError && !isRemoteAttendance && (
          <p role="alert" className="max-w-xs text-label text-destructive">
            {t(`attendance.locationError.${permissionError}`)}
          </p>
        )}

        {permissionError === "blocked" && !isRemoteAttendance && (
          <div className="w-full rounded-3xl bg-slate-100 p-4 text-start">
            <ol className="list-decimal space-y-1.5 ps-4 text-label text-foreground">
              {["one", "two"].map((step) => (
                <li key={step}>{t(`attendance.locationSteps.${device()}.${step}`)}</li>
              ))}
            </ol>
            <button type="button" onClick={() => window.location.reload()} className="mt-3 h-10 w-full rounded-full bg-primary text-label font-semibold text-white hover:bg-portal-hover">
              {t("attendance.actions.tryAgain")}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleFingerprint}
          disabled={disabled}
          aria-label={action}
          className={cn(
            "flex h-32 w-32 items-center justify-center rounded-full text-white transition",
            status === "error"
              ? "bg-destructive"
              : disabled
                ? "cursor-not-allowed bg-slate-200 text-slate-400"
                : "bg-primary shadow-[0_14px_30px_rgba(10,102,232,0.35)] hover:bg-portal-hover",
          )}
        >
          <Fingerprint className="h-16 w-16" strokeWidth={1.4} />
        </button>

        <p className="text-label text-muted-foreground">
          {t("attendance.workTime")}: <bdi className="font-semibold text-foreground">{workedTimeText}</bdi>
        </p>

        <div className="rounded-3xl bg-slate-100 p-2 empty:hidden">
          <AttendanceTimes logs={todayRecords} />
        </div>
      </div>
    </Modal>
  );
};

export default AttendanceActionModal;
