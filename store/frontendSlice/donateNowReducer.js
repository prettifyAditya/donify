import { createSlice } from "@reduxjs/toolkit";
const initialState = {
    CustomerDonate:null
};
const donateNowReducer = createSlice({
  name: "donateNowbtn",
  initialState,
  reducers: {
    setCustomerDonate(state, action) {
      state.CustomerDonate = action.payload;
    },
    clearCustomerDonate(state) {
      state.CustomerDonate = null;
    }
  },
});

export const { setCustomerDonate, clearCustomerDonate } = donateNowReducer.actions;
export default donateNowReducer.reducer;

