import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./reducer/AuthReducer";
import postReducer from "./reducer/postReducer";
import jobReducer from "./reducer/jobReducer";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    post: postReducer,
    job: jobReducer,
  },
});

export default store;