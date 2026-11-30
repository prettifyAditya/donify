import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const frontEndHomeAPISlice = createApi({
  reducerPath: "frontEndHomeApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }
      return headers;
    },
  }),
  tagTypes: ["FrontEndHome"],
  endpoints: (builder) => ({
    // ---------------- Home Page ----------------
    getHomePage: builder.query({
      query: () => "/FrontEndHome/GetHomePage",
      providesTags: ["FrontEndHome"],
    }),

    // ---------------- Monthly Donor ----------------
    getMonthlyDonorPage: builder.query({
      query: () => "/FrontEndHome/GetMonthlyDonorPage",
      providesTags: ["FrontEndHome"],
    }),
    getMonthlyDonorDetails: builder.query({
      query: (SlugURL) => `/FrontEndHome/GetMonthlyDonorDetails/${SlugURL}`,
      providesTags: ["FrontEndHome"],
    }),
    getMonthlyDonorRelated: builder.query({
      query: (DataID) => `/FrontEndHome/GetMonthlyDonorRelated/${DataID}`,
      providesTags: ["FrontEndHome"],
    }),

    // ---------------- NGO ----------------
    getNGOPage: builder.query({
      query: () => "/FrontEndHome/GetNGOPage",
      providesTags: ["FrontEndHome"],
    }),
    getNGODetails: builder.query({
      query: (SlugURL) => `/FrontEndHome/GetNGODetails/${SlugURL}`,
      providesTags: ["FrontEndHome"],
    }),
    getNGORelated: builder.query({
      query: (DataID) => `/FrontEndHome/GetNGORelated/${DataID}`,
      providesTags: ["FrontEndHome"],
    }),

    // ---------------- NGO Fund ----------------
    getNGOFundPage: builder.query({
      query: () => "/FrontEndHome/GetNGOFundPage",
      providesTags: ["FrontEndHome"],
    }),
    getNGOFundDetails: builder.query({
      query: (SlugURL) => `/FrontEndHome/GetNGOFundDetails/${SlugURL}`,
      providesTags: ["FrontEndHome"],
    }),
    getNGOFundRelated: builder.query({
      query: (DataID) => `/FrontEndHome/GetNGOFundRelated/${DataID}`,
      providesTags: ["FrontEndHome"],
    }),
    getEnrollNGOPage: builder.query({
      query: () => "/FrontEndHome/GetEnrollNGOPage",
      providesTags: ["FrontEndHome"],
    }),
    submitLead: builder.mutation({
      query: (body) => ({
        url: "/Lead/SubmitLead",
        method: "POST",
        body,
      }),
    }),

    // ---------------- Testimonials ----------------
    getTestimonialPage: builder.query({
      query: () => "/FrontEndHome/GetTestimonialPage",
      providesTags: ["FrontEndHome"],
    }),
  }),
});

export const {
  useGetHomePageQuery,

  useGetMonthlyDonorPageQuery,
  useGetMonthlyDonorDetailsQuery,
  useLazyGetMonthlyDonorDetailsQuery,
  useGetMonthlyDonorRelatedQuery,
  useLazyGetMonthlyDonorRelatedQuery,

  useGetNGOPageQuery,
  useGetNGODetailsQuery,
  useLazyGetNGODetailsQuery,
  useGetNGORelatedQuery,
  useLazyGetNGORelatedQuery,

  useGetNGOFundPageQuery,
  useGetNGOFundDetailsQuery,
  useLazyGetNGOFundDetailsQuery,
  useGetNGOFundRelatedQuery,
  useLazyGetNGOFundRelatedQuery,


  useGetEnrollNGOPageQuery,

  useSubmitLeadMutation,

  useGetTestimonialPageQuery,
} = frontEndHomeAPISlice;