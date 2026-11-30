import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const customerMonthlyDonorAPISlice = createApi({
    reducerPath: "customerMonthlyDonorApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["CustomerMonthlyDonor"],
    endpoints: (builder) => ({
        getAdminFilter: builder.query({
            query: () => ({
                url: "/CustomerMonthlyDonor/GetAdminFilter",
            }),
            providesTags: [{ type: "CustomerMonthlyDonor", id: "FILTER" }],
        }),
        getAllCustomerMonthlyDonorOrders: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", search = "" } = {}) => ({
                url: "/CustomerMonthlyDonor/GetAllCustomerMonthlyDonorOrders",
                params: { pageSize, pageIndex, whereCondition, search }
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ CustomerMonthlyDonorID }) => ({ type: "CustomerMonthlyDonor", id: CustomerMonthlyDonorID })),
                        { type: "CustomerMonthlyDonor", id: "LIST" },
                    ]
                    : [{ type: "CustomerMonthlyDonor", id: "LIST" }],
        }),
        getDonateByCustomer: builder.query({
            query: (customerID) => ({
                url: `/CustomerMonthlyDonor/GetDonateByCustomer/${customerID}`,
            }),
            providesTags: (result, error, customerID) => [
                { type: "CustomerMonthlyDonor", id: customerID },
            ],
        }),
        placeCustomerMonthlyDonor: builder.mutation({
            query: (body) => ({
                url: "/CustomerMonthlyDonor/PlaceCustomerMonthlyDonor",
                method: "POST",
                body,
            }),
            invalidatesTags: [{ type: "CustomerMonthlyDonor", id: "LIST" }],
        }),
        updateRazorpayStatus: builder.mutation({
            query: (body) => ({
                url: "/CustomerMonthlyDonor/UpdateRazorpayStatus",
                method: "PATCH",
                body,
            }),
            invalidatesTags: [{ type: "CustomerMonthlyDonor", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAdminFilterQuery,
    useGetAllCustomerMonthlyDonorOrdersQuery,
    useGetDonateByCustomerQuery,
    usePlaceCustomerMonthlyDonorMutation,
    useLazyGetAllCustomerMonthlyDonorOrdersQuery ,
    useUpdateRazorpayStatusMutation,
} = customerMonthlyDonorAPISlice;