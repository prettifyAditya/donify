import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const authAPISlice = createApi({
  reducerPath: "authApi",
  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,
    prepareHeaders: (headers) => {
      headers.set("Authorization", authHeader);
      return headers;
    },
  }),
  tagTypes: ["User"],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: "/User/Login",
        method: "POST",
        body: credentials,
      }),
    }),
    logout: builder.mutation({
      queryFn: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("user");
          localStorage.removeItem("loginTimestamp");
        }
        return { data: { success: true } };
      },
    }),
    checkLogin: builder.query({
      queryFn: () => {
        if (typeof window === "undefined") {
          return { data: { loggedIn: false } };
        }
        try {
          const user = localStorage.getItem("user");
          const loginTimestamp = localStorage.getItem("loginTimestamp");
          if (!user) {
            return { data: { loggedIn: false } };
          }
          if (loginTimestamp) {
            const oneDayInMs = 24 * 60 * 60 * 1000;
            if (Date.now() - parseInt(loginTimestamp, 10) > oneDayInMs) {
              localStorage.removeItem("user");
              localStorage.removeItem("loginTimestamp");
              return { data: { loggedIn: false, expired: true } };
            }
          }
          return { data: { loggedIn: true, user: JSON.parse(user) } };
        } catch {
          return { data: { loggedIn: false } };
        }
      },
    }),
    getUsers: builder.query({
      query: () => ({
        url: "/User/GetAllAdminUsers",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    getUserById: builder.query({
      query: (id) => `/User/GetAdminUserByID/${id}`,
      providesTags: (result, error, id) => [{ type: "User", id }],
    }),
    getUserPermissions: builder.query({
      query: (id) => `/PageUserPermission/GetPageIDBUserID?UserID=${id}`,
      providesTags: (result, error, id) => [{ type: "User", id }],
    }),
    saveAdminUser: builder.mutation({
      query: (body) => ({
        url: "/User/SaveAdminUser",
        method: "POST",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    updateAdminUser: builder.mutation({
      query: (body) => ({
        url: "/User/UpdateAdminUser",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    savePermission: builder.mutation({
      query: (body) => ({
        url: "/PageUserPermission/SavePermission",
        method: "POST",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    getPagePermission: builder.query({
      query: (params) => {
        let queryParams = params ? { ...params } : {};
        if (typeof window !== "undefined") {
          if (!queryParams.UserID) {
            try {
              const user = localStorage.getItem("user");
              if (user) {
                const parsed = JSON.parse(user);
                queryParams.UserID = parsed.UserID || parsed.userID || parsed.loginID;
              }
            } catch (e) { }
          }
          if (!queryParams.pageID) {
            try {
              const AdminStaticData = require("@/components/backendcomponents/AdminStaticData.json");
              const pathname = window.location.pathname;
              const getSlug = (url) => {
                if (!url) return "";
                const clean = url.split("?")[0].replace(/\/$/, "");
                return clean.split("/").pop() || "";
              };
              const currentSlug = getSlug(pathname);
              const findPageID = (items) => {
                for (const item of items) {
                  if (getSlug(item.url) === currentSlug || getSlug(item.addurl) === currentSlug) return item.PageID;
                  if (item.MoreItem) {
                    const subId = findPageID(item.MoreItem);
                    if (subId) return subId;
                  }
                }
                return null;
              };
              queryParams.pageID = findPageID(AdminStaticData.Menu.items);
            } catch (e) { }
          }
        }
        return {
          url: "/PageUserPermission/GetPermission",
          method: "GET",
          params: { UserID: queryParams.UserID, pageID: queryParams.pageID },
        };
      },
      providesTags: ["User"],
    }),
    updatePassword: builder.mutation({
      query: (body) => ({
        url: "/Customer/ChangePassword",
        method: "PUT",
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useCheckLoginQuery,
  useSaveAdminUserMutation,
  useUpdateAdminUserMutation,
  useSavePermissionMutation,
  useGetUsersQuery,
  useGetUserByIdQuery,
  useGetUserPermissionsQuery,
  useGetPagePermissionQuery,
  useUpdatePasswordMutation,
} = authAPISlice;
