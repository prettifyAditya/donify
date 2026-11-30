import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const mailAPISlice = createApi({
    reducerPath: "mailApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            headers.set("Content-Type", "application/json");
            return headers;
        },
    }),

    endpoints: (builder) => ({
        sendMail: builder.mutation({
            query: (body) => ({
                url: "/Mail/SendMail",
                method: "POST",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    return JSON.parse(response);
                } catch (e) {
                    return {
                        success: true,
                        message: response || "Mail sent successfully.",
                    };
                }
            },
        }),
    }),
});

export const {
    useSendMailMutation,
} = mailAPISlice;