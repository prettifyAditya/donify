import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoTestimonialAPISlice = createApi({
    reducerPath: "ngoTestimonialApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["NGOTestimonial"],
    endpoints: (builder) => ({
        getAllNGOTestimonialList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "" } = {}) => {
                const params = new URLSearchParams({
                    pageSize: String(pageSize),
                    pageIndex: String(pageIndex),
                    whereCondition: whereCondition || "",
                });
                return `/NGOTestimonial/GetAllNGOTestimonialList?${params.toString()}`;
            },
            providesTags: [{ type: "NGOTestimonial", id: "LIST" }],
        }),
        getNGOTestimonialByID: builder.query({
            query: (ngoTestimonialID) => `/NGOTestimonial/NGOTestimonialByID/${ngoTestimonialID}`,
            providesTags: (result, error, ngoTestimonialID) => [
                { type: "NGOTestimonial", id: ngoTestimonialID },
            ],
        }),
        saveNGOTestimonial: builder.mutation({
            query: (body) => ({
                url: "/NGOTestimonial/SaveNGOTestimonial",
                method: "POST",
                body,
            }),
            invalidatesTags: [{ type: "NGOTestimonial", id: "LIST" }],
        }),
        updateNGOTestimonial: builder.mutation({
            query: (body) => ({
                url: "/NGOTestimonial/UpdateNGOTestimonial",
                method: "PUT",
                body,
            }),
            invalidatesTags: (result, error, { ngoTestimonialID }) => [
                { type: "NGOTestimonial", id: "LIST" },
                { type: "NGOTestimonial", id: ngoTestimonialID },
            ],
        }),
        deleteNGOTestimonial: builder.mutation({
            query: (body) => ({
                url: "/NGOTestimonial/DeleteNGOTestimonial",
                method: "DELETE",
                body,
            }),
            invalidatesTags: [{ type: "NGOTestimonial", id: "LIST" }],
        }),
        updateNGOTestimonialStatus: builder.mutation({
            query: (body) => ({
                url: "/NGOTestimonial/UpdateNGOTestimonialStatus",
                method: "PATCH",
                body,
            }),
            invalidatesTags: [{ type: "NGOTestimonial", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllNGOTestimonialListQuery,
    useLazyGetAllNGOTestimonialListQuery,
    useGetNGOTestimonialByIDQuery,
    useLazyGetNGOTestimonialByIDQuery,
    useSaveNGOTestimonialMutation,
    useUpdateNGOTestimonialMutation,
    useDeleteNGOTestimonialMutation,
    useUpdateNGOTestimonialStatusMutation,
} = ngoTestimonialAPISlice;