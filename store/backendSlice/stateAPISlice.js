import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const stateAPISlice = createApi({
  reducerPath: "stateApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) headers.set("Authorization", authHeader);
      return headers;
    },
  }),
  tagTypes: ["State"],
  endpoints: (builder) => ({
    getAllStateList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/State/GetAllStateList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: [{ type: "State", id: "LIST" }],
    }),
    getStateById: builder.query({
      query: (id) => `/State/GetStateByID/${id}`,
      providesTags: (result, error, id) => [{ type: "State", id }],
    }),
    saveState: builder.mutation({
      query: (body) => ({ url: "/State/SaveState", method: "POST", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "State", id: "LIST" }],
    }),
    updateState: builder.mutation({
      query: (body) => ({ url: "/State/UpdateState", method: "PUT", body }),
      transformResponse: (r) => typeof r === "string" ? (() => { try { return JSON.parse(r); } catch { return { success: true, message: r }; } })() : r,
      invalidatesTags: [{ type: "State", id: "LIST" }],
    }),
    deleteState: builder.mutation({
      query: (body) => ({ url: "/State/DeleteState", method: "DELETE", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Deleted" }; } },
      invalidatesTags: [{ type: "State", id: "LIST" }],
    }),
    updateStateStatus: builder.mutation({
      query: (body) => ({ url: "/State/UpdateStateStatus", method: "PATCH", body, responseHandler: (r) => r.text() }),
      transformResponse: (r) => { try { return JSON.parse(r); } catch { return { success: true, message: r || "Status updated" }; } },
      invalidatesTags: [{ type: "State", id: "LIST" }],
    }),
    getAllStateForDropdown: builder.query({
      query: (countryID) => ({
        url: "/State/GetAllStateForDropdown",
        params: { countryID }
      }),
    }),
  }),
});

export const {
  useGetAllStateListQuery,
  useGetStateByIdQuery,
  useSaveStateMutation,
  useUpdateStateMutation,
  useDeleteStateMutation,
  useUpdateStateStatusMutation,
  useGetAllStateForDropdownQuery,
} = stateAPISlice;
