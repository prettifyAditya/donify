import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoFundGalleryAPISlice = createApi({
  reducerPath: "ngoFundGalleryApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) headers.set("Authorization", authHeader);
      return headers;
    },
  }),
  tagTypes: ["NGOFundGallery"],
  endpoints: (builder) => ({
    getNGOFundGallery: builder.query({
      query: (ngoFundID) => `/NGOFundGallery/GetNGOFundGallery/${ngoFundID}`,
      providesTags: (result, error, ngoFundID) => [
        { type: "NGOFundGallery", id: ngoFundID },
      ],
    }),
    getNGOFundGalleryByID: builder.query({
      query: (galleryID) =>
        `/NGOFundGallery/NGOFundGalleryByBD/${galleryID}`,
      providesTags: (result, error, galleryID) => [
        { type: "NGOFundGallery", id: galleryID },
      ],
    }),
    getNGOFundGalleryForFront: builder.query({
      query: (ngoFundID) =>
        `/NGOFundGallery/NGOFundGalleryFroFront/${ngoFundID}`,
      providesTags: (result, error, ngoFundID) => [
        { type: "NGOFundGallery", id: `front-${ngoFundID}` },
      ],
    }),
    saveNGOFundGallery: builder.mutation({
      query: (body) => ({
        url: "/NGOFundGallery/SaveNGOFundGallery",
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { ngoFundID }) => [
        { type: "NGOFundGallery", id: ngoFundID },
      ],
    }),
    updateNGOFundGallery: builder.mutation({
      query: (body) => ({
        url: "/NGOFundGallery/UpdateNGOFundGallery",
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { ngoFundID, ngoFundGalleryID }) => [
        { type: "NGOFundGallery", id: ngoFundID },
        { type: "NGOFundGallery", id: ngoFundGalleryID },
      ],
    }),
    deleteNGOFundGalleryByID: builder.mutation({
      query: (galleryID) => ({
        url: `/NGOFundGallery/DeleteNGOFundGalleryByID/${galleryID}`,
        method: "POST",
      }),
      invalidatesTags: ["NGOFundGallery"],
    }),
    updateNGOFundGalleryStatusByID: builder.mutation({
      query: (galleryID) => ({
        url: `/NGOFundGallery/NGOFundGalleryStatusByID/${galleryID}`,
        method: "POST",
      }),
      invalidatesTags: ["NGOFundGallery"],
    }),
  }),
});

export const {
  useGetNGOFundGalleryQuery,
  useGetNGOFundGalleryByIDQuery,
  useGetNGOFundGalleryForFrontQuery,
  useSaveNGOFundGalleryMutation,
  useUpdateNGOFundGalleryMutation,
  useDeleteNGOFundGalleryByIDMutation,
  useUpdateNGOFundGalleryStatusByIDMutation,
} = ngoFundGalleryAPISlice;
