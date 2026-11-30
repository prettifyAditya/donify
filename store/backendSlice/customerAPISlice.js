import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;

const authHeader =
  username && password ? `Basic ${btoa(`${username}:${password}`)}` : "";

export const customerAPISlice = createApi({
  reducerPath: "customerApi",

  baseQuery: fetchBaseQuery({
    baseUrl: apiUrl,

    prepareHeaders: (headers) => {
      if (authHeader) {
        headers.set("Authorization", authHeader);
      }

      headers.set("Content-Type", "application/json");

      return headers;
    },
  }),

  tagTypes: ["Customer"],

  endpoints: (builder) => ({
    // ============================================================
    // ADMIN PANEL APIs
    // ============================================================

    getAllCustomerList: builder.query({
      query: ({
        pageSize = 25,
        pageIndex = 1,
        whereCondition = "",
        search = "",
      } = {}) => ({
        url: "/Customer/GetAllCustomerList",
        params: {
          pageSize,
          pageIndex,
          whereCondition,
          search,
        },
      }),

      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map(({ CustomerID }) => ({
              type: "Customer",
              id: CustomerID,
            })),
            { type: "Customer", id: "LIST" },
          ]
          : [{ type: "Customer", id: "LIST" }],
    }),

    getCustomerByID: builder.query({
      query: (id) => `/Customer/GetCustomerByID/${id}`,

      providesTags: (result, error, id) => [
        {
          type: "Customer",
          id,
        },
      ],
    }),

    getTop5Customers: builder.query({
      query: () => "/Customer/GetTop5Customers",

      providesTags: [{ type: "Customer", id: "LIST" }],
    }),

    getAllCustomersForDropdown: builder.query({
      query: () => "/Customer/GetAllCustomersForDropdown",
    }),

    saveCustomer: builder.mutation({
      query: (body) => ({
        url: "/Customer/SaveCustomer",
        method: "POST",
        body,
      }),

      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    updateCustomer: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateCustomer",
        method: "PUT",
        body,
      }),

      invalidatesTags: (result, error, { CustomerID }) => [
        { type: "Customer", id: "LIST" },
        { type: "Customer", id: CustomerID },
      ],
    }),

    deleteCustomer: builder.mutation({
      query: (id) => ({
        url: `/Customer/DeleteCustomer/${id}`,
        method: "DELETE",
      }),

      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    updateCustomerStatus: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateCustomerStatus",
        method: "PATCH",
        body,
      }),

      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    exportCustomers: builder.query({
      query: ({ search = "" } = {}) => ({
        url: "/Customer/ExportCustomers",
        params: {
          search,
        },
        responseHandler: (response) => response.blob(),
      }),
    }),

    // ============================================================
    // FRONT END - LOGIN / SIGNUP APIs
    // ============================================================

    checkLogin: builder.mutation({
      query: (body) => ({
        url: "/Customer/CheckEmailOrPhoneAlredyExists",
        method: "POST",
        body,
      }),
    }),
    ngoCheckEmailOrPhoneAlreadyExists: builder.mutation({
      query: (body) => ({
        url: "/Customer/NGOCheckEmailOrPhoneAlredyExists",
        method: "POST",
        body,
      }),
    }),

    signup: builder.mutation({
      query: (body) => ({
        url: "/Customer/RegisterCustomer",
        method: "POST",
        body,
      }),

      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    registerCustomerByDonateNowPage: builder.mutation({
      query: (body) => ({
        url: "/Customer/RegisterCustomerByDonateNowPage",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    loginwithotp: builder.mutation({
      query: (body) => ({
        url: "/Customer/LogInWithOTP",
        method: "POST",
        body,
      }),
    }),

    Logwithpassword: builder.mutation({
      query: (body) => ({
        url: "/Customer/Login",
        method: "POST",
        body,
      }),
    }),

    getCustomerDashboardReport: builder.query({
      query: (id) => `/Customer/DashboardReport/${id}`,
      providesTags: (result, error, id) => [
        {
          type: "Customer",
          id,
        },
      ],
    }),

    updateCustomerProfile: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateCustomerProfile",
        method: "PUT",
        body,
      }),
    }),

    // ============================================================
    // NEW ENDPOINTS (added from updated file)
    // ============================================================

    getProfile: builder.query({
      query: ({ mobileNo = "", emailID = "", registerBy = "User" } = {}) => ({
        url: "/Customer/GetProfile",
        params: { mobileNo, emailID, registerBy },
      }),
      providesTags: ["Customer"],
    }),

    updateProfile: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateProfile",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Customer", { type: "Customer", id: "LIST" }],
    }),

    getDashboardSummary: builder.query({
      query: (customerID) => `/Customer/DashboardSummry/${customerID}`,
      providesTags: ["Customer"],
    }),

    loginWithFacebook: builder.mutation({
      query: (body) => ({
        url: "/Customer/LoginWithFacebook",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    loginWithGoogle: builder.mutation({
      query: (body) => ({
        url: "/Customer/LoginWithGoogle",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    checkTraderExists: builder.mutation({
      query: (body) => ({
        url: "/Customer/CheckTraderExists",
        method: "POST",
        body,
      }),
    }),

    registerTrader: builder.mutation({
      query: (body) => ({
        url: "/Customer/RegisterTrader",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    getOrdersByCustomer: builder.query({
      query: (customerID) =>
        `/CustomerPredictor/GetOrdersByCustomer/${customerID}`,
    }),

    updateNGOCustomer: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateNGOCustomer",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Customer", { type: "Customer", id: "LIST" }],
    }),

    bankNGOCustomer: builder.mutation({
      query: (body) => ({
        url: "/Customer/BankNGOCustomer",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Customer", { type: "Customer", id: "LIST" }],
    }),

    getAllNGODocuments: builder.query({
      query: (ngoID) => ({
        url: "/CustomerNGODocument/GetAllNGODocument",
        params: { NGOID: ngoID },
      }),
      providesTags: [{ type: "Customer", id: "NGO_DOCUMENTS" }],
    }),

    saveNGODocument: builder.mutation({
      query: (body) => ({
        url: "/CustomerNGODocument/SaveNGODocument",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Customer", id: "LIST" },
        { type: "Customer", id: "NGO_DOCUMENTS" },
      ],
    }),

    deleteNGODocument: builder.mutation({
      query: (body) => ({
        url: "/CustomerNGODocument/DeleteNGODocument",
        method: "DELETE",
        body,
      }),
      invalidatesTags: [
        { type: "Customer", id: "LIST" },
        { type: "Customer", id: "NGO_DOCUMENTS" },
      ],
    }),

    updateNGODocumentStatus: builder.mutation({
      query: (body) => ({
        url: "/CustomerNGODocument/UpdateNGODocumentStatus",
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        { type: "Customer", id: "LIST" },
        { type: "Customer", id: "NGO_DOCUMENTS" },
      ],
    }),
    updateAutoRenewStatus: builder.mutation({
      query: (body) => ({
        url: "/CustomerMonthlyDonor/UpdateAutoRenewStatus",
        method: "PATCH",
        body,
      }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),
    updateCustomerDP: builder.mutation({
      query: (body) => ({
        url: "/Customer/UpdateCustomerDP",
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { customerID }) => [
        { type: "Customer", id: "LIST" },
        { type: "Customer", id: customerID },
      ],
    }),
    getMyDonation: builder.query({
      query: (customerID) => `/CustomerDonate/MyDonation/${customerID}`,
      providesTags: (result, error, customerID) => [
        { type: "Customer", id: customerID },
      ],
    }),
    getLocationPageByPincode: builder.query({
      query: (pincode) => `/FrontEndHome/GetLocatioPageByPincode/${pincode}`,
    }),
    forgotPassword: builder.mutation({
      query: (body) => ({
        url: "/Customer/ForgotPassword",
        method: "POST",
        body,
      }),
    }),
    saveNewCustomerPushNotification: builder.mutation({
      query: (body) => ({
        url: "/CustomerPushNotification/SaveNewCustomerPushNotification",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Customer", id: "PUSH_NOTIFICATIONS_TODAY" },
        { type: "Customer", id: "PUSH_NOTIFICATIONS_ALL" },
      ],
    }),
    markNotificationAsRead: builder.mutation({
      query: (body) => ({
        url: "/CustomerPushNotification/MarkNotificationAsRead",
        method: "PUT",
        body,
      }),
      async onQueryStarted({ customerPushNotificationID }, { dispatch, queryFulfilled }) {
        const updateReadState = (draft) => {
          const notification = draft?.notification?.find(
            (item) =>
              String(item.CustomerPushNotificationID ?? item.customerPushNotificationID) ===
              String(customerPushNotificationID),
          );
          if (notification) {
            notification.IsRead = 1;
            notification.isRead = 1;
          }
        };

        const todayPatch = dispatch(
          customerAPISlice.util.updateQueryData(
            "getTodayPushNotificationForCustomer",
            0,
            updateReadState,
          ),
        );
        const allPatch = dispatch(
          customerAPISlice.util.updateQueryData(
            "getAllPushNotificationForCustomer",
            0,
            updateReadState,
          ),
        );

        try {
          await queryFulfilled;
        } catch {
          todayPatch.undo();
          allPatch.undo();
        }
      },
      invalidatesTags: [
        { type: "Customer", id: "PUSH_NOTIFICATIONS_TODAY" },
        { type: "Customer", id: "PUSH_NOTIFICATIONS_ALL" },
      ],
    }),
    getTodayPushNotificationForCustomer: builder.query({
      query: (customerID = 0) => ({
        url: "/CustomerPushNotification/GetTodayPushNotificationForCustomer",
        params: { customerID },
      }),
      providesTags: [{ type: "Customer", id: "PUSH_NOTIFICATIONS_TODAY" }],
    }),
    getAllPushNotificationForCustomer: builder.query({
      query: (customerID = 0) => ({
        url: "/CustomerPushNotification/GetAllPushNotificationForCustomer",
        params: { customerID },
      }),
      providesTags: [{ type: "Customer", id: "PUSH_NOTIFICATIONS_ALL" }],
    }),
  }),
});

// ============================================================
// EXPORT HOOKS
// ============================================================

export const {
  useGetAllCustomerListQuery,
  useGetCustomerByIDQuery,
  useLazyGetCustomerByIDQuery,
  useGetTop5CustomersQuery,
  useGetAllCustomersForDropdownQuery,

  useSaveCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  useUpdateCustomerStatusMutation,

  useLazyExportCustomersQuery,

  useCheckLoginMutation,
  useNgoCheckEmailOrPhoneAlreadyExistsMutation,
  useSignupMutation,
  useRegisterCustomerByDonateNowPageMutation,
  useLoginwithotpMutation,
  useGetCustomerDashboardReportQuery,
  useUpdateCustomerProfileMutation,
  useLogwithpasswordMutation,

  // new hooks
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useUpdateProfileMutation,
  useGetDashboardSummaryQuery,
  useLoginWithFacebookMutation,
  useLoginWithGoogleMutation,
  useCheckTraderExistsMutation,
  useRegisterTraderMutation,
  useGetOrdersByCustomerQuery,
  useUpdateNGOCustomerMutation,
  useBankNGOCustomerMutation,
  useLazyGetAllNGODocumentsQuery,
  useSaveNGODocumentMutation,
  useDeleteNGODocumentMutation,
  useUpdateNGODocumentStatusMutation,
  useUpdateAutoRenewStatusMutation,
  useUpdateCustomerDPMutation,
  useGetMyDonationQuery,
  useLazyGetMyDonationQuery,
  useGetLocationPageByPincodeQuery,
  useLazyGetLocationPageByPincodeQuery,
  useForgotPasswordMutation,
  useSaveNewCustomerPushNotificationMutation,
  useMarkNotificationAsReadMutation,
  useGetTodayPushNotificationForCustomerQuery,
  useLazyGetTodayPushNotificationForCustomerQuery,
  useGetAllPushNotificationForCustomerQuery,
  useLazyGetAllPushNotificationForCustomerQuery,
} = customerAPISlice;
