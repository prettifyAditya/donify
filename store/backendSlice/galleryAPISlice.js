import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const galleryAPISlice = createApi({
  reducerPath: "galleryApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Gallery"],
  endpoints: (builder) => ({
    getAllGallery: builder.query({
      query: () => "/Gallery/GetAllGallery",
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ GalleryID }) => ({ type: "Gallery", id: GalleryID })),
            { type: "Gallery", id: "LIST" },
          ]
          : [{ type: "Gallery", id: "LIST" }],
    }),

    saveGalleryItem: builder.mutation({
      query: (body) => ({
        url: "/Gallery/SaveGalleryItem",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Gallery", id: "LIST" }],
    }),

    saveMultipleGalleryItems: builder.mutation({
      query: (body) => ({
        url: "/Gallery/SaveMultipleGalleryItems",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Gallery", id: "LIST" }],
    }),

    deleteGalleryItem: builder.mutation({
      query: (galleryID) => ({
        url: `/Gallery/DeleteGalleryItem/${galleryID}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Gallery", id: "LIST" }],
    }),

    updateGalleryItem: builder.mutation({
      query: (body) => ({
        url: "/Gallery/UpdateGalleryItem",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Gallery", id: "LIST" }],
    }),

    getActiveGallery: builder.query({
      query: () => "/Gallery/GetActiveGallery",
      providesTags: ["Gallery"],
    }),
  }),
});

export const {
  useGetAllGalleryQuery,
  useSaveGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useSaveMultipleGalleryItemsMutation,
  useDeleteGalleryItemMutation,
  useGetActiveGalleryQuery,
} = galleryAPISlice;
