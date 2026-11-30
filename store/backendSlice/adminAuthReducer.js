import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  adminUser: null,
  isLoggedIn: false,
};

const adminAuthSlice = createSlice({
  name: "adminAuth",
  initialState,
  reducers: {
    setAdminUser(state, action) {
      state.adminUser = action.payload;
      state.isLoggedIn = true;
    },
    clearAdminUser(state) {
      state.adminUser = null;
      state.isLoggedIn = false;
    },
  },
});

export const { setAdminUser, clearAdminUser } = adminAuthSlice.actions;
export default adminAuthSlice.reducer;
