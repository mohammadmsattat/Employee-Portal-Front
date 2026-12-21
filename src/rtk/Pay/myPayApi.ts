import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export type PayRow = {
  periodId: string;
  counter: string;
  startDate: string;
  endDate: string;
  netSalary: number;
  payable: number;
  paid: number;
  owed: number;
  state: "unpaid" | "partly_paid" | "paid";
};

export type MyPay = { currency: string; totalOwed: number; rows: PayRow[] };

export type PayItem = { violation: string; occurrence: number; date: string; amount: number };

export type PayLine = { type: string; kind?: string; items?: PayItem[]; label: string; description: string; lateUntil?: string; quantity: number | null; unit: string; amount: number };

export type MyPayslip = {
  period: { _id: string; startDate: string; endDate: string; status: string };
  payslip: {
    baseSalary: number;
    earnings: PayLine[];
    deductions: PayLine[];
    totalEarnings: number;
    totalDeductions: number;
    netSalary: number;
    payable: number;
    paid: number;
    owed: number;
    state: PayRow["state"];
    employee: { currency: string };
  };
};

export const myPayApi = createApi({
  reducerPath: "myPayApi",
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    getMyPay: builder.query<{ data: MyPay }, void>({ query: () => "/api/my-pay" }),
    getMyPayslip: builder.query<{ data: MyPayslip }, string>({ query: (periodId) => `/api/my-pay/${periodId}` }),
  }),
});

export const { useGetMyPayQuery, useGetMyPayslipQuery } = myPayApi;
