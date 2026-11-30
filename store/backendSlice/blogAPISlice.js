import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const blogAPISlice = createApi({
  reducerPath: "blogApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Blog"],
  endpoints: (builder) => ({
    getAllBlogList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/Blog/GetAllBlogList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ BlogID }) => ({ type: "Blog", id: BlogID })),
            { type: "Blog", id: "LIST" },
          ]
          : [{ type: "Blog", id: "LIST" }],
    }),

    getBlogByID: builder.query({
      query: (id) => `/Blog/GetBlogByID/${id}`,
      providesTags: (result, error, id) => [{ type: "Blog", id }],
    }),

    saveBlog: builder.mutation({
      query: (body) => ({
        url: "/Blog/SaveBlog",
        method: "POST",
        body,
        responseHandler: (r) => r.text(),
      }),
      transformResponse: (r) => {
        try { return JSON.parse(r); } catch { return { success: true, message: r }; }
      },
      invalidatesTags: [{ type: "Blog", id: "LIST" }],
    }),

    updateBlog: builder.mutation({
      query: (body) => ({
        url: "/Blog/UpdateBlog",
        method: "PUT",
        body,
        responseHandler: (r) => r.text(),
      }),
      transformResponse: (r) => {
        try { return JSON.parse(r); } catch { return { success: true, message: r }; }
      },
      invalidatesTags: (result, error, { blogID }) => [
        { type: "Blog", id: "LIST" },
        { type: "Blog", id: blogID },
      ],
    }),

    deleteBlog: builder.mutation({
      query: (body) => ({
        url: "/Blog/DeleteBlog",
        method: "DELETE",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Blog deleted successfully." };
        }
      },
      invalidatesTags: [{ type: "Blog", id: "LIST" }],
    }),

    updateBlogStatus: builder.mutation({
      query: (body) => ({
        url: "/Blog/UpdateBlogStatus",
        method: "PATCH",
        body,
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Blog status updated successfully." };
        }
      },
      invalidatesTags: [{ type: "Blog", id: "LIST" }],
    }),

    exportBlogs: builder.query({
      query: () => ({
        url: "/Blog/ExportBlogs",
        responseHandler: (response) => response.blob(),
      }),
    }),

    getAllActiveBlogs: builder.query({
      query: ({ pageSize = 10, pageIndex = 1, whereCondition = "" } = {}) => ({
        url: "/Blog/GetAllActiveBlogs",
        params: { pageSize, pageIndex, whereCondition }
      }),
      providesTags: ["Blog"],
    }),

    getBlogByUrl: builder.query({
      query: (blogNameUrl) => ({
        url: "/Blog/GetBlogByUrl",
        params: { blogNameUrl }
      }),
      providesTags: (result, error, blogNameUrl) => [{ type: "Blog", id: blogNameUrl }],
    }),

    getRelatedBlogs: builder.query({
      query: (blogID) => `/Blog/GetRelatedBlogs/${blogID}`,
      providesTags: (result, error, blogID) => [{ type: "Blog", id: `RELATED-${blogID}` }],
    }),
  }),
});

export const {
  useGetAllBlogListQuery,
  useGetBlogByIDQuery,
  useSaveBlogMutation,
  useUpdateBlogMutation,
  useDeleteBlogMutation,
  useUpdateBlogStatusMutation,
  useExportBlogsQuery,
  useGetAllActiveBlogsQuery,
  useGetBlogByUrlQuery,
  useGetRelatedBlogsQuery,
} = blogAPISlice;
