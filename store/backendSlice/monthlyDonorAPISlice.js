import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const monthlyDonorAPISlice = createApi({
    reducerPath: "monthlyDonorApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["MonthlyDonor", "MonthlyDonorMore"],
    endpoints: (builder) => ({
        getAllMonthlyDonorList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
                url: "/MonthlyDonor/GetAllMonthlyDonorList",
                params: { pageSize, pageIndex, whereCondition, updatedBy }
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ MonthlyDonorID }) => ({ type: "MonthlyDonor", id: MonthlyDonorID })),
                        { type: "MonthlyDonor", id: "LIST" },
                    ]
                    : [{ type: "MonthlyDonor", id: "LIST" }],
        }),
        getMonthlyDonorByID: builder.query({
            query: (id) => `/MonthlyDonor/GetMonthlyDonorByID/${id}`,
            providesTags: (result, error, id) => [{ type: "MonthlyDonor", id }],
        }),
        saveMonthlyDonor: builder.mutation({
            query: (body) => ({
                url: "/MonthlyDonor/SaveMonthlyDonor",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "MonthlyDonor", id: "LIST" }],
        }),

        updateMonthlyDonor: builder.mutation({
            query: (body) => ({
                url: "/MonthlyDonor/UpdateMonthlyDonor",
                method: "PUT",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { monthlyDonorID }) => [
                { type: "MonthlyDonor", id: "LIST" },
                { type: "MonthlyDonor", id: monthlyDonorID },
            ],
        }),

        deleteMonthlyDonor: builder.mutation({
            query: (body) => ({
                url: "/MonthlyDonor/DeleteMonthlyDonor",
                method: "DELETE",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    const parsed = JSON.parse(response);
                    return parsed;
                } catch (e) {
                    return { success: true, message: response || "Monthly donor deleted successfully." };
                }
            },
            invalidatesTags: [{ type: "MonthlyDonor", id: "LIST" }],
        }),

        updateMonthlyDonorStatus: builder.mutation({
            query: (body) => ({
                url: "/MonthlyDonor/UpdateMonthlyDonorStatus",
                method: "PATCH",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    const parsed = JSON.parse(response);
                    return parsed;
                } catch (e) {
                    return { success: true, message: response || "Monthly donor status updated successfully." };
                }
            },
            invalidatesTags: [{ type: "MonthlyDonor", id: "LIST" }],
        }),

        getMoreDataByMonthlyDonorID: builder.query({
            query: (id) => `/MonthlyDonorMore/GetMoreDataByMonthlyDonorID/${id}`,
            providesTags: (result, error, id) => [{ type: "MonthlyDonorMore", id }],
        }),

        saveMonthlyDonorMore: builder.mutation({
            query: (body) => ({
                url: "/MonthlyDonorMore/SaveMonthlyDonorMore",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "MonthlyDonorMore", id: "LIST" }],
        }),

        deleteMonthlyDonorMores: builder.mutation({
            query: (id) => ({
                url: `/MonthlyDonorMore/DeleteMonthlyDonorMores/${id}`,
                method: "DELETE",
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "MonthlyDonorMore", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllMonthlyDonorListQuery,
    useGetMonthlyDonorByIDQuery,
    useSaveMonthlyDonorMutation,
    useUpdateMonthlyDonorMutation,
    useDeleteMonthlyDonorMutation,
    useUpdateMonthlyDonorStatusMutation,
    useGetMoreDataByMonthlyDonorIDQuery,
    useSaveMonthlyDonorMoreMutation,
    useDeleteMonthlyDonorMoresMutation,
} = monthlyDonorAPISlice;