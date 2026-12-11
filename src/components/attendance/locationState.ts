// The one message about location, the most useful one first.
type LocationInfo = {
  isRemoteAttendance: boolean;
  locationLoading: boolean;
  currentLocation: unknown;
  workLocation: unknown;
  isWithinDistance: boolean;
};

export const locationState = (info: LocationInfo) => {
  if (info.isRemoteAttendance) return { key: "attendance.location.remote", ok: true };
  if (info.locationLoading) return { key: "attendance.location.locating", ok: true };
  if (!info.workLocation) return { key: "attendance.location.noWorkLocation", ok: false };
  if (!info.currentLocation) return { key: "attendance.location.noLocation", ok: false };
  if (info.isWithinDistance) return { key: "attendance.location.inRange", ok: true };
  return { key: "attendance.location.outOfRange", ok: false };
};
