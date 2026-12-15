import { createSlice } from "@reduxjs/toolkit";
import {
  getSavedJobs,
  toggleSavedJob,
} from "@/config/redux/action/jobAction";

const initialState = {
  jobs: [],
  savedJobs: [],
  loading: false,
  error: null,
};

const jobSlice = createSlice({
  name: "job",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getSavedJobs.fulfilled, (state, action) => {
        state.savedJobs = action.payload.savedJobs || [];
      })
      .addCase(toggleSavedJob.fulfilled, (state, action) => {
        const updatedIds = (action.payload.savedJobs || []).map((id) =>
          String(id)
        );
        const allKnownJobs = [
          ...(state.jobs || []),
          ...(state.savedJobs || []),
        ];
        const uniqueMap = new Map();
        allKnownJobs.forEach((job) => {
          if (job && job._id && updatedIds.includes(String(job._id))) {
            uniqueMap.set(String(job._id), job);
          }
        });
        state.savedJobs = Array.from(uniqueMap.values());
      });
  },
});

export default jobSlice.reducer;