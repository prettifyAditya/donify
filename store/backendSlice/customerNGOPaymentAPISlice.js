import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const customerNGOPaymentAPISlice = createApi({
    reducerPath: "customerNGOPaymentApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["CustomerNGOPayment"],
    endpoints: (builder) => ({
        getAdminFilter: builder.query({
            query: () => "/CustomerNGOPayment/GetAdminFilter",
            providesTags: [{ type: "CustomerNGOPayment", id: "FILTER" }],
        }),

        getAllCustomerNGOPayment: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", search = "" } = {}) => ({
                url: "/CustomerNGOPayment/GetAllCustomerNGOPayment",
                params: { pageSize, pageIndex, whereCondition, search },
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ CustomerNGOPaymentID }) => ({
                            type: "CustomerNGOPayment",
                            id: CustomerNGOPaymentID,
                        })),
                        { type: "CustomerNGOPayment", id: "LIST" },
                    ]
                    : [{ type: "CustomerNGOPayment", id: "LIST" }],
        }),

        paymentForNGO: builder.mutation({
            query: (body) => ({
                url: "/CustomerNGOPayment/PaymnetForNGO",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "CustomerNGOPayment", id: "LIST" }],
        }),

        updateNGOPaymentStatus: builder.mutation({
            query: (body) => ({
                url: "/CustomerNGOPayment/UpdateNGOPaymentStatus",
                method: "PATCH",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "CustomerNGOPayment", id: "LIST" }],
        }),

        getDonateByCustomer: builder.query({
            query: (NGOID) => `/CustomerNGOPayment/GetDonateByCustomer/${NGOID}`,
            providesTags: (result, error, NGOID) => [{ type: "CustomerNGOPayment", id: `DONATE_${NGOID}` }],
        }),
    }),
});

export const {
    useGetAdminFilterQuery,
    useGetAllCustomerNGOPaymentQuery,
    usePaymentForNGOMutation,
    useUpdateNGOPaymentStatusMutation,
    useGetDonateByCustomerQuery,
    useLazyGetDonateByCustomerQuery,
} = customerNGOPaymentAPISlice;
