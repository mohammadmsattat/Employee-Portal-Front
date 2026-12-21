import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export type ViolationType = "late" | "severe_late" | "absence" | "early_leave" | "no_punch";

export type RecordAction = {
  actionType: "warning" | "deduction" | "escalation";
  unit: "day" | "hour" | "minutes" | "fixed" | null;
  value: number | null;
  status?: string;
};

export type RecordItem = {
  id: string;
  violationType: ViolationType;
  violationDate: string;
  minutesLate: number;
  excused: boolean;
  /** the 1st, 2nd, 3rd... counting violation of its type in the period; null when it does not count */
  occurrence: number | null;
  resetFrequency: "daily" | "weekly" | "monthly" | "yearly" | "never" | null;
  actions: RecordAction[];
};

export type RecordStanding = {
  violationType: ViolationType;
  resetFrequency: string;
  count: number;
  next: { at: number; actions: RecordAction[] } | null;
};

export type MyRecord = { standing: RecordStanding[]; data: RecordItem[] };

// Read only: the employee's own violations and what the rules did about them.
export const myRecordApi = createApi({
  reducerPath: "myRecordApi",
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    getMyRecord: builder.query<MyRecord, void>({
      query: () => "/api/my-violations",
    }),
  }),
});

export const { useGetMyRecordQuery } = myRecordApi;
