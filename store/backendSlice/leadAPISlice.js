import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const leadAPISlice = createApi({
  reducerPath: "leadApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Lead"],
  endpoints: (builder) => ({
    getAllLeadList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/Lead/GetAllLeadList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ LeadID }) => ({ type: "Lead", id: LeadID })),
            { type: "Lead", id: "LIST" },
          ]
          : [{ type: "Lead", id: "LIST" }],
    }),

    getLeadByID: builder.query({
      query: (id) => `/Lead/GetLeadByID/${id}`,
      providesTags: (result, error, id) => [{ type: "Lead", id }],
    }),

    deleteLead: builder.mutation({
      query: (body) => ({
        url: "/Lead/DeleteLead",
        method: "DELETE",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Lead deleted successfully." };
        }
      },
      invalidatesTags: [{ type: "Lead", id: "LIST" }],
    }),

    updateLead: builder.mutation({
      query: (body) => ({
        url: "/Lead/UpdateLead",
        method: "POST",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Lead updated successfully." };
        }
      },
      invalidatesTags: [{ type: "Lead", id: "LIST" }],
    }),

    exportLeads: builder.query({
      query: () => ({
        url: "/Lead/ExportLeads",
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
});

export const {
  useGetAllLeadListQuery,
  useGetLeadByIDQuery,
  useDeleteLeadMutation,
  useUpdateLeadMutation,
  useExportLeadsQuery,
} = leadAPISlice;