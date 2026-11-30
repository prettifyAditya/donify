import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoFundFaqAPISlice = createApi({
    reducerPath: "ngoFundFaqApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["NGOFundFaq"],
    endpoints: (builder) => ({
        getNGOFundFaqByID: builder.query({
            query: (id) => `/NGOFundFaq/GetNGOFundFaqID/${id}`,
            providesTags: (result, error, id) => [{ type: "NGOFundFaq", id }],
        }),

        saveNGOFundFaqs: builder.mutation({
            query: (body) => ({
                url: "/NGOFundFaq/SaveNGOFundFaqs",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { ngoFundID }) => [
                { type: "NGOFundFaq", id: ngoFundID },
            ],
        }),
    }),
});

export const {
    useGetNGOFundFaqByIDQuery,
    useSaveNGOFundFaqsMutation,
} = ngoFundFaqAPISlice;
