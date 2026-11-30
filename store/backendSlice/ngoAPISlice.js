import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const ngoAPISlice = createApi({
  reducerPath: "ngoApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["NGO"],
  endpoints: (builder) => ({
    getAllNGOList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/NGO/GetAllNGOList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ NGOID }) => ({ type: "NGO", id: NGOID })),
            { type: "NGO", id: "LIST" },
          ]
          : [{ type: "NGO", id: "LIST" }],
    }),

    getNGOByID: builder.query({
      query: (id) => `/NGO/GetNGOByID/${id}`,
      providesTags: (result, error, id) => [{ type: "NGO", id }],
    }),

    saveNGO: builder.mutation({
      query: (body) => ({
        url: "/NGO/SaveNGO",
        method: "POST",
        body,
        responseHandler: (r) => r.text(),
      }),
      transformResponse: (r) => {
        try { return JSON.parse(r); } catch { return { success: true, message: r }; }
      },
      invalidatesTags: [{ type: "NGO", id: "LIST" }],
    }),

    updateNGO: builder.mutation({
      query: (body) => ({
        url: "/NGO/UpdateNGO",
        method: "PUT",
        body,
        responseHandler: (r) => r.text(),
      }),
      transformResponse: (r) => {
        try { return JSON.parse(r); } catch { return { success: true, message: r }; }
      },
      invalidatesTags: (result, error, { ngoID }) => [
        { type: "NGO", id: "LIST" },
        { type: "NGO", id: ngoID },
      ],
    }),

    updateNGOOtherDetail: builder.mutation({
      query: (body) => ({
        url: "/NGO/UpdateNGOOtherDetail",
        method: "PUT",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          return JSON.parse(response);
        } catch {
          return { success: true, message: response };
        }
      },
      invalidatesTags: (result, error, { ngoid }) => [
        { type: "NGO", id: "LIST" },
        { type: "NGO", id: ngoid },
      ],
    }),

    deleteNGO: builder.mutation({
      query: (body) => ({
        url: "/NGO/DeleteNGO",
        method: "DELETE",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "NGO deleted successfully." };
        }
      },
      invalidatesTags: [{ type: "NGO", id: "LIST" }],
    }),

    updateNGOStatus: builder.mutation({
      query: (body) => ({
        url: "/NGO/UpdateNGOStatus",
        method: "PATCH",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "NGO status updated successfully." };
        }
      },
      invalidatesTags: [{ type: "NGO", id: "LIST" }],
    }),

    getAllNGOForDropdown: builder.query({
      query: ({ customerID = 0, countryID = 0, stateID = 0, cityID = 0 } = {}) => ({
        url: "/NGO/GetAllNGOForDropdown",
        params: { CustomerID: customerID, CountryID: countryID, StateID: stateID, CityID: cityID }
      }),
    }),

    getAdminNGOFilter: builder.query({
      query: () => "/NGO/GetAdminNGOFilter",
    }),

    updateNGODocument: builder.mutation({
      query: (body) => ({
        url: "/NGO/UpdateNGODocument",
        method: "PUT",
        body,
        responseHandler: (r) => r.text(),
      }),
      transformResponse: (r) => {
        try { return JSON.parse(r); } catch { return { success: true, message: r }; }
      },
      invalidatesTags: (result, error, { ngoid }) => [
        { type: "NGO", id: "LIST" },
        { type: "NGO", id: ngoid },
      ],
    }),
  }),
});

export const {
  useGetAllNGOListQuery,
  useGetNGOByIDQuery,
  useLazyGetNGOByIDQuery,
  useSaveNGOMutation,
  useUpdateNGOMutation,
  useUpdateNGOOtherDetailMutation,
  useDeleteNGOMutation,
  useUpdateNGOStatusMutation,
  useGetAllNGOForDropdownQuery,
  useGetAdminNGOFilterQuery,
  useUpdateNGODocumentMutation,
} = ngoAPISlice;