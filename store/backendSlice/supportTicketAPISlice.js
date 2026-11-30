import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const supportTicketAPISlice = createApi({
    reducerPath: "supportTicketApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["SupportTicket"],
    endpoints: (builder) => ({
        getAllSupportTicketFilter: builder.query({
            query: () => ({
                url: "/SupportTicket/GetAllSupportTicketFilter",
            }),
            providesTags: [{ type: "SupportTicket", id: "FILTER" }],
        }),

        getAllSupportTicketList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
                url: "/SupportTicket/GetAllSupportTicketList",
                params: { pageSize, pageIndex, whereCondition, updatedBy }
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ SupportTicketID }) => ({ type: "SupportTicket", id: SupportTicketID })),
                        { type: "SupportTicket", id: "LIST" },
                    ]
                    : [{ type: "SupportTicket", id: "LIST" }],
        }),

        deleteSupportTicket: builder.mutation({
            query: (body) => ({
                url: "/SupportTicket/DeleteSupportTicket",
                method: "DELETE",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return { success: true, message: response || "Support ticket deleted successfully." };
                }
            },
            invalidatesTags: [{ type: "SupportTicket", id: "LIST" }],
        }),

        updateSupportTicketStatus: builder.mutation({
            query: (body) => ({
                url: "/SupportTicket/UpdateSupportTicketStatus",
                method: "PATCH",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return { success: true, message: response || "Support ticket status updated successfully." };
                }
            },
            invalidatesTags: [{ type: "SupportTicket", id: "LIST" }],
        }),

        getAllSupportBySupportTicketNo: builder.query({
            query: (supportTicketNo) => ({
                url: "/SupportTicket/GetAllSupportBySupportTicketNo",
                params: { SupportTicketNo: supportTicketNo }
            }),
            providesTags: (result, error, supportTicketNo) => [
                { type: "SupportTicket", id: `TICKETNO-${supportTicketNo}` },
                { type: "SupportTicketHistory", id: supportTicketNo },
                { type: "SupportTicketHistory", id: "LIST" },
            ],
        }),

        addSupportTicketNo: builder.mutation({
            query: (updatedBy) => ({
                url: "/SupportTicket/AddSupportTicketNo",
                method: "PUT",
                params: { UpdatedBy: updatedBy },
            }),
        }),

        addSupportTicket: builder.mutation({
            query: (body) => ({
                url: "/SupportTicket/AddeSupportTicket",
                method: "PUT",
                body,
            }),
            invalidatesTags: [{ type: "SupportTicket", id: "LIST" }, { type: "SupportTicket" }],
        }),
        getAllSupportTicketByCustomerID: builder.query({
            query: (customerID) => ({
                url: "/SupportTicket/GetAllSupportTicketByCustomerID",
                params: { CustomerID: customerID },
            }),
            providesTags: (result, error, customerID) =>
                result?.data
                    ? [
                        ...result.data.map(({ SupportTicketID }) => ({ type: "SupportTicket", id: SupportTicketID })),
                        { type: "SupportTicket", id: `CUSTOMER-${customerID}` },
                        { type: "SupportTicket", id: "LIST" },
                    ]
                    : [
                        { type: "SupportTicket", id: `CUSTOMER-${customerID}` },
                        { type: "SupportTicket", id: "LIST" },
                    ],
        }),
    }),
});



export const {
    useGetAllSupportTicketFilterQuery,
    useGetAllSupportTicketListQuery,
    useDeleteSupportTicketMutation,
    useUpdateSupportTicketStatusMutation,
    useGetAllSupportBySupportTicketNoQuery,
    useAddSupportTicketNoMutation,
    useAddSupportTicketMutation,
    useGetAllSupportTicketByCustomerIDQuery,
    useLazyGetAllSupportTicketByCustomerIDQuery
} = supportTicketAPISlice;                                           