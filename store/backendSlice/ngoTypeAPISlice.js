import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoTypeAPISlice = createApi({
    reducerPath: "ngoTypeApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["NGOType"],
    endpoints: (builder) => ({
        getAllNGOTypeList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "" } = {}) => ({
                url: "/NGOType/GetAllNGOTypeList",
                params: { pageSize, pageIndex, whereCondition },
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ NGOTypeID }) => ({ type: "NGOType", id: NGOTypeID })),
                        { type: "NGOType", id: "LIST" },
                    ]
                    : [{ type: "NGOType", id: "LIST" }],
        }),

        getNGOTypeByID: builder.query({
            query: (id) => `/NGOType/GetNGOTypeByID/${id}`,
            providesTags: (result, error, id) => [{ type: "NGOType", id }],
        }),

        getAllNGOTypeForDropdown: builder.query({
            query: () => "/NGOType/GetAllNGOTypeForDropdown",
            providesTags: [{ type: "NGOType", id: "DROPDOWN" }],
        }),

        saveNGOType: builder.mutation({
            query: (body) => ({
                url: "/NGOType/SaveNGOType",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOType", id: "LIST" }],
        }),

        updateNGOType: builder.mutation({
            query: (body) => ({
                url: "/NGOType/UpdateNGOType",
                method: "PUT",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { nGOTypeID }) => [
                { type: "NGOType", id: "LIST" },
                { type: "NGOType", id: nGOTypeID },
            ],
        }),

        deleteNGOType: builder.mutation({
            query: (body) => ({
                url: "/NGOType/DeleteNGOType",
                method: "DELETE",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOType", id: "LIST" }],
        }),

        updateNGOTypeStatus: builder.mutation({
            query: (body) => ({
                url: "/NGOType/UpdateNGOTypeStatus",
                method: "PATCH",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "NGOType", id: "LIST" }],
        }),
        getNGOCategoryByID: builder.query({
            query: (id) => `/NGOCategory/GetNGOCategoryByID/${id}`,
            providesTags: (result, error, id) => [{ type: "NGOType", id: `CATEGORY_${id}` }],
        }),

        saveNGOCategories: builder.mutation({
            query: (body) => ({
                url: "/NGOCategory/SaveNGOCategorys",
                method: "POST",
                body,
            }),
            invalidatesTags: [{ type: "NGOType", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllNGOTypeListQuery,
    useGetNGOTypeByIDQuery,
    useGetAllNGOTypeForDropdownQuery,
    useSaveNGOTypeMutation,
    useUpdateNGOTypeMutation,
    useDeleteNGOTypeMutation,
    useUpdateNGOTypeStatusMutation,
    useGetNGOCategoryByIDQuery,
    useLazyGetNGOCategoryByIDQuery,
    useSaveNGOCategoriesMutation,

} = ngoTypeAPISlice;