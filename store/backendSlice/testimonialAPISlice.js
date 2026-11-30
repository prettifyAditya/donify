import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const testimonialAPISlice = createApi({
  reducerPath: "testimonialApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["Testimonial"],
  endpoints: (builder) => ({
    getAllTestimonialList: builder.query({
      query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
        url: "/Testimonial/GetAllTestimonialList",
        params: { pageSize, pageIndex, whereCondition, updatedBy }
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ TestimonialID }) => ({ type: "Testimonial", id: TestimonialID })),
            { type: "Testimonial", id: "LIST" },
          ]
          : [{ type: "Testimonial", id: "LIST" }],
    }),

    getTestimonialByID: builder.query({
      query: (id) => `/Testimonial/GetTestimonialByID/${id}`,
      providesTags: (result, error, id) => [{ type: "Testimonial", id }],
    }),

    saveTestimonial: builder.mutation({
      query: (body) => ({
        url: "/Testimonial/SaveTestimonial",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Testimonial", id: "LIST" }],
    }),

    updateTestimonial: builder.mutation({
      query: (body) => ({
        url: "/Testimonial/UpdateTestimonial",
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { testimonialID }) => [
        { type: "Testimonial", id: "LIST" },
        { type: "Testimonial", id: testimonialID },
      ],
    }),

    deleteTestimonial: builder.mutation({
      query: ({ whereIDData, updatedBy }) => ({
        url: "/Testimonial/DeleteTestimonial",
        method: "DELETE",
        body: { whereIDData, updatedBy },
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Testimonial deleted successfully." };
        }
      },
      invalidatesTags: [{ type: "Testimonial", id: "LIST" }],
    }),

    updateTestimonialStatus: builder.mutation({
      query: ({ whereIDData, whereActiveStatus, updatedBy }) => ({
        url: "/Testimonial/UpdateTestimonialStatus",
        method: "PATCH",
        body: { whereIDData, whereActiveStatus, updatedBy },
        responseHandler: (response) => response.text(),
      }),
      transformResponse: (response) => {
        try {
          const parsed = JSON.parse(response);
          return parsed;
        } catch (e) {
          return { success: true, message: response || "Testimonial status updated successfully." };
        }
      },
      invalidatesTags: [{ type: "Testimonial", id: "LIST" }],
    }),

    updateDisplayOrderTestimonial: builder.mutation({
      query: (body) => ({
        url: "/Testimonial/UpdateDisplayOrder",
        method: "PATCH",
        body,
      }),
      invalidatesTags: (result, error, { testimonialID }) => [
        { type: "Testimonial", id: "LIST" },
        { type: "Testimonial", id: testimonialID },
      ],
    }),
  }),
});

export const {
  useGetAllTestimonialListQuery,
  useGetTestimonialByIDQuery,
  useSaveTestimonialMutation,
  useUpdateTestimonialMutation,
  useDeleteTestimonialMutation,
  useUpdateTestimonialStatusMutation,
  useUpdateDisplayOrderTestimonialMutation,
} = testimonialAPISlice;
