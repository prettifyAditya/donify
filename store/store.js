import { configureStore } from "@reduxjs/toolkit";
import { persistReducer, persistStore } from "redux-persist";
import { setupListeners } from "@reduxjs/toolkit/query";
import storage from "redux-persist/lib/storage";
import { baseApi } from "./api/baseApi";
import { authAPISlice } from "./backendSlice/authAPISlice";

import { staticAPISlice } from "./backendSlice/staticAPISlice";
import { countryAPISlice } from "./backendSlice/countryAPISlice";
import { stateAPISlice } from "./backendSlice/stateAPISlice";
import { cityAPISlice } from "./backendSlice/cityAPISlice";
import { categoryAPISlice } from "./backendSlice/categoryAPISlice";
import { leadAPISlice } from "./backendSlice/leadAPISlice";
import { blogAPISlice } from "./backendSlice/blogAPISlice";
import { frontEndHomeAPISlice } from "./frontendSlice/frontEndHomeAPISlice";
import { testimonialAPISlice } from "./backendSlice/testimonialAPISlice";
import { customerAPISlice } from "./backendSlice/customerAPISlice";
import { galleryAPISlice } from "./backendSlice/galleryAPISlice";
import { photoAPISlice } from "./backendSlice/photoAPISlice";
import { monthlyDonorAPISlice } from "./backendSlice/monthlyDonorAPISlice";
import { ngoTypeAPISlice } from "./backendSlice/ngoTypeAPISlice";
import { ngoFundAPISlice } from "./backendSlice/ngoFundAPISlice";
import { ngoFundFaqAPISlice } from "./backendSlice/ngoFundFaqAPISlice";
import { ngoFundGalleryAPISlice } from "./backendSlice/ngoFundGalleryAPISlice";
import { ngoAPISlice } from "./backendSlice/ngoAPISlice";
import { ngoGalleryAPISlice } from "./backendSlice/ngoGalleryAPISlice";
import { ngoTestimonialAPISlice } from "./backendSlice/ngoTestimonialAPISlice";
import { requirementAPISlice } from "./backendSlice/requirementAPISlice";
import { supportTicketAPISlice } from "./backendSlice/supportTicketAPISlice";
import { supportTicketHistoryAPISlice } from "./backendSlice/supportTicketHistoryAPISlice";
import { customerDonateAPISlice } from "./backendSlice/customerDonateAPISlice";
import { customerMonthlyDonorAPISlice } from "./backendSlice/customerMonthlyDonorAPISlice";
import { reportSummaryAPISlice } from "./backendSlice/reportSummaryAPISlice";
import { customerNGOPaymentAPISlice } from "./backendSlice/customerNGOPaymentAPISlice";
import modalReducer from "./slices/modalSlice";
import adminAuthReducer from "./backendSlice/adminAuthReducer";
import authReducer from "./slices/authSlice";
import donateNowReducer from "./frontendSlice/donateNowReducer";
import { logoAPISlice } from "./backendSlice/logoAPISlice";
import { mailAPISlice } from "./backendSlice/mailAPISlice";

const authPersistConfig = {
  key: "frontendAuth",
  storage,
  // Only persist non-sensitive fields for the storefront/customer auth slice.
  // Adjust this whitelist to match the actual field names in authSlice.
  whitelist: ["user", "isLoggedIn", "accounts"],
};

const donateNowReducerPersistConfig = {
  key: "donateNowbtn",
  storage,
};

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    [authAPISlice.reducerPath]: authAPISlice.reducer,
    [staticAPISlice.reducerPath]: staticAPISlice.reducer,
    [countryAPISlice.reducerPath]: countryAPISlice.reducer,
    [stateAPISlice.reducerPath]: stateAPISlice.reducer,
    [cityAPISlice.reducerPath]: cityAPISlice.reducer,
    [categoryAPISlice.reducerPath]: categoryAPISlice.reducer,
    [leadAPISlice.reducerPath]: leadAPISlice.reducer,
    [blogAPISlice.reducerPath]: blogAPISlice.reducer,
    [testimonialAPISlice.reducerPath]: testimonialAPISlice.reducer,
    [customerAPISlice.reducerPath]: customerAPISlice.reducer,
    [galleryAPISlice.reducerPath]: galleryAPISlice.reducer,
    [photoAPISlice.reducerPath]: photoAPISlice.reducer,
    [monthlyDonorAPISlice.reducerPath]: monthlyDonorAPISlice.reducer,
    [ngoTypeAPISlice.reducerPath]: ngoTypeAPISlice.reducer,
    [ngoFundAPISlice.reducerPath]: ngoFundAPISlice.reducer,
    [ngoFundFaqAPISlice.reducerPath]: ngoFundFaqAPISlice.reducer,
    [ngoFundGalleryAPISlice.reducerPath]: ngoFundGalleryAPISlice.reducer,
    [ngoAPISlice.reducerPath]: ngoAPISlice.reducer,
    [ngoGalleryAPISlice.reducerPath]: ngoGalleryAPISlice.reducer,
    [ngoTestimonialAPISlice.reducerPath]: ngoTestimonialAPISlice.reducer,
    [requirementAPISlice.reducerPath]: requirementAPISlice.reducer,
    [supportTicketAPISlice.reducerPath]: supportTicketAPISlice.reducer,
    [supportTicketHistoryAPISlice.reducerPath]: supportTicketHistoryAPISlice.reducer,
    [customerDonateAPISlice.reducerPath]: customerDonateAPISlice.reducer,
    [customerMonthlyDonorAPISlice.reducerPath]:
      customerMonthlyDonorAPISlice.reducer,
    [reportSummaryAPISlice.reducerPath]: reportSummaryAPISlice.reducer,
    [frontEndHomeAPISlice.reducerPath]: frontEndHomeAPISlice.reducer,
    [logoAPISlice.reducerPath]: logoAPISlice.reducer,
    [customerNGOPaymentAPISlice.reducerPath]: customerNGOPaymentAPISlice.reducer,
    [mailAPISlice.reducerPath]: mailAPISlice.reducer,
    adminAuth: adminAuthReducer,

    auth: persistReducer(authPersistConfig, authReducer),
    donateNowbtn: persistReducer(donateNowReducerPersistConfig, donateNowReducer),
    modal: modalReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false,
    })
      .concat(baseApi.middleware)
      .concat(authAPISlice.middleware)
      .concat(staticAPISlice.middleware)
      .concat(countryAPISlice.middleware)
      .concat(cityAPISlice.middleware)
      .concat(stateAPISlice.middleware)
      .concat(categoryAPISlice.middleware)
      .concat(leadAPISlice.middleware)
      .concat(blogAPISlice.middleware)
      .concat(frontEndHomeAPISlice.middleware)
      .concat(testimonialAPISlice.middleware)
      .concat(customerAPISlice.middleware)
      .concat(galleryAPISlice.middleware)
      .concat(photoAPISlice.middleware)
      .concat(monthlyDonorAPISlice.middleware)
      .concat(ngoTypeAPISlice.middleware)
      .concat(ngoFundAPISlice.middleware)
      .concat(ngoFundFaqAPISlice.middleware)
      .concat(ngoFundGalleryAPISlice.middleware)
      .concat(ngoAPISlice.middleware)
      .concat(ngoGalleryAPISlice.middleware)
      .concat(ngoTestimonialAPISlice.middleware)
      .concat(requirementAPISlice.middleware)
      .concat(supportTicketAPISlice.middleware)
      .concat(supportTicketHistoryAPISlice.middleware)
      .concat(customerDonateAPISlice.middleware)
      .concat(reportSummaryAPISlice.middleware)
      .concat(customerMonthlyDonorAPISlice.middleware)
      .concat(mailAPISlice.middleware)
      .concat(logoAPISlice.middleware)
      .concat(customerNGOPaymentAPISlice.middleware),
  devTools: process.env.NODE_ENV !== "production",
});

export const persistor = persistStore(store);
setupListeners(store.dispatch);