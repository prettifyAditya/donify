import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const cityAPISlice = createApi({
  reducerPath: "cityApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) headers.set("Authorization", authHeader);
      return headers;
    },
  }),
  tagTypes: ["City"],
  endpoints: (builder) => ({
    getAllCityList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/City/GetAllCityList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: [{ type: "City", id: "LIST" }],
    }),
    getCityById: builder.query({
      query: (id) => `/City/GetCityByID/${id}`,
      providesTags: (result, error, id) => [{ type: "City", id }],
    }),
    saveCity: builder.mutation({
      query: (body) => ({ url: "/City/SaveCity", method: "POST", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "City", id: "LIST" }],
    }),
    updateCity: builder.mutation({
      query: (body) => ({ url: "/City/UpdateCity", method: "PUT", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "City", id: "LIST" }],
    }),
    deleteCity: builder.mutation({
      query: (body) => ({ url: "/City/DeleteCity", method: "DELETE", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Deleted" }; } },
      invalidatesTags: [{ type: "City", id: "LIST" }],
    }),
    updateCityStatus: builder.mutation({
      query: (body) => ({ url: "/City/UpdateCityStatus", method: "PATCH", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Status updated" }; } },
      invalidatesTags: [{ type: "City", id: "LIST" }],
    }),
    getAllCityForDropdown: builder.query({
      query: ({ countryID, stateID }) => ({
        url: "/City/GetAllCityForDropdown",
        params: { countryID, stateID }
      }),
    }),
  }),
});

export const {
  useGetAllCityListQuery,
  useGetCityByIdQuery,
  useSaveCityMutation,
  useUpdateCityMutation,
  useDeleteCityMutation,
  useUpdateCityStatusMutation,
  useGetAllCityForDropdownQuery,
} = cityAPISlice;
