import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const photoAPISlice = createApi({
  reducerPath: "photoApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Photo"],
  endpoints: (builder) => ({
    getPhotosByGallery: builder.query({
      query: (galleryID) => `/Photo/GetPhotosByGallery/${galleryID}`,
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ PhotoID }) => ({ type: "Photo", id: PhotoID })),
            { type: "Photo", id: "LIST" },
          ]
          : [{ type: "Photo", id: "LIST" }],
    }),

    savePhoto: builder.mutation({
      query: (body) => ({
        url: "/Photo/SavePhoto",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Photo", id: "LIST" }],
    }),

    saveMultiplePhotos: builder.mutation({
      query: (body) => ({
        url: "/Photo/SaveMultiplePhotos",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Photo", id: "LIST" }],
    }),

    deletePhoto: builder.mutation({
      query: (photoID) => ({
        url: `/Photo/DeletePhoto/${photoID}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Photo", id: "LIST" }],
    }),

    getActivePhotosByGallery: builder.query({
      query: (galleryID) => `/Photo/GetActivePhotosByGallery/${galleryID}`,
      providesTags: ["Photo"],
    }),
  }),
});

export const {
  useGetPhotosByGalleryQuery,
  useSavePhotoMutation,
  useSaveMultiplePhotosMutation,
  useDeletePhotoMutation,
  useGetActivePhotosByGalleryQuery,
} = photoAPISlice;
