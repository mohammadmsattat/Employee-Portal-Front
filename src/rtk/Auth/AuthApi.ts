import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "./baseQuery";

import {
  HrLogInEndPoint,
  HrSignOutEndPoint,
  HrResetPasswordEndPoint,
  HrVerifyResetCodeEndPoint,
  HrForgotPasswordEndPoint,
  HrSwitchCompanyEndPoint,
  HrMyGroupEndPoint,
  HrChangePasswordEndPoint,
} from "@/Api/GlobalData";
import { saveGroup } from "@/rtk/session";

import {
  LoginRequest,
  LoginResponse,
  SignOutRequest,
  SignOutResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  VerifyResetCodeRequest,
  VerifyResetCodeResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  SwitchCompanyRequest,
  SwitchCompanyResponse,
} from "@/rtk/interfaces";

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Auth"],

  endpoints: (builder) => ({
    hrLogin: builder.mutation<LoginResponse, LoginRequest>({
      query: (loginData) => ({
        url: HrLogInEndPoint,
        method: "POST",
        body: loginData,
      }),
      invalidatesTags: ["Auth"],
    }),

    hrSwitchCompany: builder.mutation<
      SwitchCompanyResponse,
      SwitchCompanyRequest
    >({
      query: (data) => ({
        url: HrSwitchCompanyEndPoint,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Auth"],
    }),

    getMyGroup: builder.query<{ status: boolean; data: any }, void>({
      query: () => HrMyGroupEndPoint,
      providesTags: ["Auth"],
      // other screens read the saved copy, so keep it up to date
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveGroup(data.data);
        } catch {
          // offline or signed out: the saved copy stays
        }
      },
    }),

    hrSignOut: builder.mutation<SignOutResponse, SignOutRequest>({
      query: (data) => ({
        url: HrSignOutEndPoint,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Auth"],
    }),

    forgotPassword: builder.mutation<
      ForgotPasswordResponse,
      ForgotPasswordRequest
    >({
      query: ({ email }) => ({
        url: HrForgotPasswordEndPoint,
        method: "POST",
        body: { email },
      }),
    }),

    verifyResetCode: builder.mutation<
      VerifyResetCodeResponse,
      VerifyResetCodeRequest
    >({
      query: ({ email, resetCode }) => ({
        url: HrVerifyResetCodeEndPoint,
        method: "POST",
        body: { email, resetCode },
      }),
    }),

    resetPassword: builder.mutation<
      ResetPasswordResponse,
      ResetPasswordRequest
    >({
      query: ({ email, resetCode, newPassword }) => ({
        url: HrResetPasswordEndPoint,
        method: "POST",
        body: { email, resetCode, newPassword },
      }),
      invalidatesTags: ["Auth"],
    }),

    // the signed-in employee changes his own password
    changePassword: builder.mutation<{ status: string }, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: HrChangePasswordEndPoint,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useHrLoginMutation,
  useHrSwitchCompanyMutation,
  useHrSignOutMutation,
  useGetMyGroupQuery,
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
} = authApi;
