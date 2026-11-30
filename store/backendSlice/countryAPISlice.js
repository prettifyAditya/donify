import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const countryAPISlice = createApi({
  reducerPath: "countryApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) headers.set("Authorization", authHeader);
      return headers;
    },
  }),
  tagTypes: ["Country"],
  endpoints: (builder) => ({
    getAllCountryList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/Country/GetAllCountryList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: [{ type: "Country", id: "LIST" }],
    }),
    getCountryById: builder.query({
      query: (id) => `/Country/GetCountryByID/${id}`,
      providesTags: (result, error, id) => [{ type: "Country", id }],
    }),
    saveCountry: builder.mutation({
      query: (body) => ({ url: "/Country/SaveCountry", method: "POST", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "Country", id: "LIST" }],
    }),
    updateCountry: builder.mutation({
      query: (body) => ({ url: "/Country/UpdateCountry", method: "PUT", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "Country", id: "LIST" }],
    }),
    deleteCountry: builder.mutation({
      query: (body) => ({ url: "/Country/DeleteCountry", method: "DELETE", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Deleted" }; } },
      invalidatesTags: [{ type: "Country", id: "LIST" }],
    }),
    updateCountryStatus: builder.mutation({
      query: (body) => ({ url: "/Country/UpdateCountryStatus", method: "PATCH", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Status updated" }; } },
      invalidatesTags: [{ type: "Country", id: "LIST" }],
    }),
    getAllCountryForDropdown: builder.query({
      query: () => "/Country/GetAllCountryForDropdown",
    }),
  }),
});

export const {
  useGetAllCountryListQuery,
  useGetCountryByIdQuery,
  useSaveCountryMutation,
  useUpdateCountryMutation,
  useDeleteCountryMutation,
  useUpdateCountryStatusMutation,
  useGetAllCountryForDropdownQuery,
} = countryAPISlice;
