import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const customerDonateAPISlice = createApi({
    reducerPath: "customerDonateApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["CustomerDonate"],
    endpoints: (builder) => ({
        getAdminFilter: builder.query({
            query: () => ({
                url: "/CustomerDonate/GetAdminFilter",
            }),
            providesTags: [{ type: "CustomerDonate", id: "FILTER" }],
        }),

        getAllCustomerDonateOrders: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", search = "" } = {}) => ({
                url: "/CustomerDonate/GetAllCustomerDonateOrders",
                params: { pageSize, pageIndex, whereCondition, search }
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ CustomerDonateListID }) => ({ type: "CustomerDonate", id: CustomerDonateListID })),
                        { type: "CustomerDonate", id: "LIST" },
                    ]
                    : [{ type: "CustomerDonate", id: "LIST" }],
        }),
        getDonateByCustomer: builder.query({
            query: (customerID) => ({
                url: `/CustomerDonate/GetDonateByCustomer/${customerID}`,
            }),
            providesTags: (result, error, customerID) => [
                { type: "CustomerDonate", id: customerID },
            ],
        }),
        getDonateByOrderNo: builder.query({
            query: (orderNo) => ({
                url: `/CustomerDonate/GetDonateByOrderNo/${encodeURIComponent(orderNo)}`,
            }),
            providesTags: (result, error, orderNo) => [
                { type: "CustomerDonate", id: `ORDER_${orderNo}` },
            ],
        }),
        placeCustomerDonate: builder.mutation({
            query: (body) => ({
                url: "/CustomerDonate/PlaceCustomerDonate",
                method: "POST",
                body,
            }),
            invalidatesTags: [{ type: "CustomerDonate", id: "LIST" }],
        }),
        updatePaymentStatus: builder.mutation({
            query: (body) => ({
                url: "/CustomerDonate/UpdatePaymentStatus",
                method: "PATCH",
                body,
            }),
            invalidatesTags: [{ type: "CustomerDonate", id: "LIST" }],
        }),
        updatePaymentID: builder.mutation({
            query: (body) => ({
                url: "/CustomerDonate/UpdatePaymentID",
                method: "PATCH",
                body,
            }),
            invalidatesTags: [{ type: "CustomerDonate", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAdminFilterQuery,
    useGetAllCustomerDonateOrdersQuery,
    useLazyGetAllCustomerDonateOrdersQuery,
    useGetDonateByCustomerQuery,
    useGetDonateByOrderNoQuery,
    useLazyGetDonateByOrderNoQuery,
    usePlaceCustomerDonateMutation,
    useUpdatePaymentStatusMutation,
    useUpdatePaymentIDMutation,
} = customerDonateAPISlice;



