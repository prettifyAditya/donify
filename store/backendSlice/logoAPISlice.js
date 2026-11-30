import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const logoAPISlice = createApi({
    reducerPath: "logoApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["Logo"],
    endpoints: (builder) => ({
        getAllLogoList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "" } = {}) => ({
                url: "/Logo/GetAllLogoList",
                params: { pageSize, pageIndex, whereCondition },
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ LogoID }) => ({ type: "Logo", id: LogoID })),
                        { type: "Logo", id: "LIST" },
                    ]
                    : [{ type: "Logo", id: "LIST" }],
        }),

        getLogoByID: builder.query({
            query: (id) => `/Logo/GetLogoByID/${id}`,
            providesTags: (result, error, id) => [{ type: "Logo", id }],
        }),

        getAllLogoForDropdown: builder.query({
            query: () => "/Logo/GetAllLogoForDropdown",
            providesTags: [{ type: "Logo", id: "DROPDOWN" }],
        }),

        saveLogo: builder.mutation({
            query: (body) => ({
                url: "/Logo/SaveLogo",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "Logo", id: "LIST" }],
        }),

        updateLogo: builder.mutation({
            query: (body) => ({
                url: "/Logo/UpdateLogo",
                method: "PUT",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { logoID }) => [
                { type: "Logo", id: "LIST" },
                { type: "Logo", id: logoID },
            ],
        }),

        deleteLogo: builder.mutation({
            query: (body) => ({
                url: "/Logo/DeleteLogo",
                method: "DELETE",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "Logo", id: "LIST" }],
        }),

        updateLogoStatus: builder.mutation({
            query: (body) => ({
                url: "/Logo/UpdateLogoStatus",
                method: "PATCH",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "Logo", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllLogoListQuery,
    useGetLogoByIDQuery,
    useGetAllLogoForDropdownQuery,
    useSaveLogoMutation,
    useUpdateLogoMutation,
    useDeleteLogoMutation,
    useUpdateLogoStatusMutation,
} = logoAPISlice;