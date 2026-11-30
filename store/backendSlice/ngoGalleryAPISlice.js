import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoGalleryAPISlice = createApi({
    reducerPath: "ngoGalleryApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["NGOGallery"],
    endpoints: (builder) => ({
        getNGOGalleryForFront: builder.query({
            query: (ngoID) => `/NGOGallery/NGOGalleryFroFront/${ngoID}`,
            providesTags: (result, error, ngoID) => [
                { type: "NGOGallery", id: ngoID },
            ],
        }),
        // NEW: admin-facing gallery list — includes NGOGalleryID, DisplayOrder, ActiveStatus
        getNGOGallery: builder.query({
            query: (ngoID) => `/NGOGallery/GetNGOGallery/${ngoID}`,
            providesTags: (result, error, ngoID) => [
                { type: "NGOGallery", id: ngoID },
            ],
        }),
        saveNGOGallery: builder.mutation({
            query: (body) => ({
                url: "/NGOGallery/SaveNGOGallery",
                method: "POST",
                body,
            }),
            invalidatesTags: [{ type: "NGOGallery", id: "LIST" }],
        }),
        updateNGOGallery: builder.mutation({
            query: (body) => ({
                url: "/NGOGallery/UpdateNGOGallery",
                method: "POST",
                body,
            }),
            invalidatesTags: (result, error, { ngoGalleryID }) => [
                { type: "NGOGallery", id: "LIST" },
                { type: "NGOGallery", id: ngoGalleryID },
            ],
        }),
        deleteNGOGalleryByID: builder.mutation({
            query: (ngoGalleryID) => ({
                url: `/NGOGallery/DeleteNGOGalleryByID/${ngoGalleryID}`,
                method: "POST",
            }),
            invalidatesTags: [{ type: "NGOGallery", id: "LIST" }],
        }),
        updateNGOGalleryStatusByID: builder.mutation({
            query: (ngoGalleryID) => ({
                url: `/NGOGallery/NGOGalleryStatusByID/${ngoGalleryID}`,
                method: "POST",
            }),
            invalidatesTags: [{ type: "NGOGallery", id: "LIST" }],
        }),
    }),
});

export const {
    useGetNGOGalleryForFrontQuery,
    useLazyGetNGOGalleryForFrontQuery,
    useGetNGOGalleryQuery,
    useLazyGetNGOGalleryQuery,
    useSaveNGOGalleryMutation,
    useUpdateNGOGalleryMutation,
    useDeleteNGOGalleryByIDMutation,
    useUpdateNGOGalleryStatusByIDMutation
} = ngoGalleryAPISlice;