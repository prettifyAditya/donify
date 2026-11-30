import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const reportSummaryAPISlice = createApi({
    reducerPath: "reportSummaryApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["ReportSummary"],
    endpoints: (builder) => ({
        getAdminDashboard: builder.query({
            query: () => ({
                url: "/ReportSummary/GetAdminDashboard",
            }),
            providesTags: [{ type: "ReportSummary", id: "DASHBOARD" }],
        }),

        getMonthWiseReport: builder.query({
            query: () => ({
                url: "/ReportSummary/GetMonthWiseReport",
            }),
            providesTags: [{ type: "ReportSummary", id: "MONTHWISE" }],
        }),

        getNGOWiseReport: builder.query({
            query: () => ({
                url: "/ReportSummary/NGOWiseReport",
            }),
            providesTags: [{ type: "ReportSummary", id: "NGOWISE" }],
        }),
    }),
});

export const {
    useGetAdminDashboardQuery,
    useGetMonthWiseReportQuery,
    useGetNGOWiseReportQuery,
} = reportSummaryAPISlice;