import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const categoryAPISlice = createApi({
  reducerPath: "categoryApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Category"],
  endpoints: (builder) => ({
    getAllCategoryList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/Category/GetAllCategoryList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ CategoryID }) => ({ type: "Category", id: CategoryID })),
            { type: "Category", id: "LIST" },
          ]
          : [{ type: "Category", id: "LIST" }],
    }),

    getCategoryById: builder.query({
      query: (id) => `/Category/GetCategoryByID/${id}`,
      providesTags: (result, error, id) => [{ type: "Category", id }],
    }),

    saveCategory: builder.mutation({
      query: (body) => ({
        url: "/Category/SaveCategory",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Category", id: "LIST" }],
    }),

    updateCategory: builder.mutation({
      query: (body) => ({
        url: "/Category/UpdateCategory",
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { categoryID }) => [
        { type: "Category", id: "LIST" },
        { type: "Category", id: categoryID },
      ],
    }),

    updateDisplayOrderCategory: builder.mutation({
      query: (body) => ({
        url: "/Category/UpdateDisplayOrderCategory",
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { categoryID }) => [
        { type: "Category", id: "LIST" },
        { type: "Category", id: categoryID },
      ],
    }),

    deleteCategory: builder.mutation({
      query: ({ whereIDData, updatedBy }) => ({
        url: "/Category/DeleteCategory",
        method: "DELETE",
        body: { whereIDData, updatedBy },
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Deleted successfully" };
        }
      },
      invalidatesTags: [{ type: "Category", id: "LIST" }],
    }),

    updateCategoryStatus: builder.mutation({
      query: ({ whereIDData, whereActiveStatus, updatedBy }) => ({
        url: "/Category/UpdateCategoryStatus",
        method: "PATCH",
        body: { whereIDData, whereActiveStatus, updatedBy },
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Category status updated successfully." };
        }
      },
      invalidatesTags: [{ type: "Category", id: "LIST" }],
    }),

    getAllCategoryForDropdown: builder.query({
      query: () => "/Category/GetAllCategoryForDropdown",
    }),
  }),
});

export const {
  useGetAllCategoryListQuery,
  useGetCategoryByIdQuery,
  useSaveCategoryMutation,
  useUpdateCategoryMutation,
  useUpdateDisplayOrderCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryStatusMutation,
  useGetAllCategoryForDropdownQuery,
} = categoryAPISlice;
