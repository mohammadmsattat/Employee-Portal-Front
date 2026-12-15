export type FingerprintType = "Check-in" | "Check-out";

export interface AttendanceFingerprint {
  _id: string;
  name: string;
  userID: string;
  email: string;
  Time: string;
  date: string;
  // 1 for a check-out after midnight: it is listed under the day the shift started
  dayOffset?: number;
  type: FingerprintType;
  companyId: string;
  createdAt: string;
  updatedAt: string;
  latitude?: number;
  longitude?: number;
  fullName?: string;
}
