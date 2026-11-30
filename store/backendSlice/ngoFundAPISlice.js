import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoFundAPISlice = createApi({
    reducerPath: "ngoFundApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["NGOFund"],
    endpoints: (builder) => ({
        getAllNGOFundList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "" } = {}) => ({
                url: "/NGOFund/GetAllNGOFundList",
                params: { pageSize, pageIndex, whereCondition },
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ NGOFundID }) => ({ type: "NGOFund", id: NGOFundID })),
                        { type: "NGOFund", id: "LIST" },
                    ]
                    : [{ type: "NGOFund", id: "LIST" }],
        }),

        getNGOFundByID: builder.query({
            query: (id) => `/NGOFund/GetNGOFundByID/${id}`,
            providesTags: (result, error, id) => [{ type: "NGOFund", id }],
        }),

        saveNGOFund: builder.mutation({
            query: (body) => ({
                url: "/NGOFund/SaveNGOFund",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOFund", id: "LIST" }],
        }),

        updateNGOFund: builder.mutation({
            query: (body) => ({
                url: "/NGOFund/UpdateNGOFund",
                method: "PUT",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { nGOFundID }) => [
                { type: "NGOFund", id: "LIST" },
                { type: "NGOFund", id: nGOFundID },
            ],
        }),

        deleteNGOFund: builder.mutation({
            query: (body) => ({
                url: "/NGOFund/DeleteNGOFund",
                method: "DELETE",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOFund", id: "LIST" }],
        }),

        updateNGOFundStatus: builder.mutation({
            query: (body) => ({
                url: "/NGOFund/UpdateNGOFundStatus",
                method: "PATCH",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOFund", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllNGOFundListQuery,
    useGetNGOFundByIDQuery,
    useLazyGetNGOFundByIDQuery,
    useSaveNGOFundMutation,
    useUpdateNGOFundMutation,
    useDeleteNGOFundMutation,
    useUpdateNGOFundStatusMutation,
} = ngoFundAPISlice;
