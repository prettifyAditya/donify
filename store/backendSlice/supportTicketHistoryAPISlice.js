import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const supportTicketHistoryAPISlice = createApi({
    reducerPath: "supportTicketHistoryApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["SupportTicketHistory"],
    endpoints: (builder) => ({
        addSupportTicketHistory: builder.mutation({
            query: (body) => ({
                url: "/SupportTicketHistory/AddSupportTicketHistory",
                method: "PUT",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return { success: true, message: response || "Support ticket history added successfully." };
                }
            },
            invalidatesTags: (result, error, body) => [
                { type: "SupportTicketHistory", id: body?.supportTicketNo },
                { type: "SupportTicketHistory", id: "LIST" },
            ],
        }),

        updateSupportTicketHistory: builder.mutation({
            query: (body) => ({
                url: "/SupportTicketHistory/UpdateSupportTicketHistory",
                method: "PUT",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return { success: true, message: response || "Support ticket history updated successfully." };
                }
            },
            invalidatesTags: (result, error, body) => [
                { type: "SupportTicketHistory", id: body?.supportTicketNo },
                { type: "SupportTicketHistory", id: "LIST" },
            ],
        }),

        updateSupportTicketHistoryAdmin: builder.mutation({
            query: (body) => ({
                url: "/SupportTicketHistory/UpdateSupportTicketHistoryAdmin",
                method: "PUT",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return { success: true, message: response || "Reply saved successfully." };
                }
            },
            invalidatesTags: (result, error, body) => [
                { type: "SupportTicketHistory", id: body?.supportTicketNo },
                { type: "SupportTicketHistory", id: "LIST" },
            ],
        }),
    }),
});

export const {
    useAddSupportTicketHistoryMutation,
    useUpdateSupportTicketHistoryMutation,
    useUpdateSupportTicketHistoryAdminMutation,
} = supportTicketHistoryAPISlice;