import { createAsyncThunk } from '@reduxjs/toolkit';
import { clientServer } from '@/config';

export const toggleSavedJob = createAsyncThunk(
  'job/toggleSavedJob',
  async ({ token, jobId }, thunkAPI) => {
    try {
      const response = await clientServer.post('/toggle_saved_job', {
        token,
        jobId,
      });
      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: 'Failed to toggle saved job' }
      );
    }
  }
);

export const getSavedJobs = createAsyncThunk(
  'job/getSavedJobs',
  async ({ token }, thunkAPI) => {
    try {
      const response = await clientServer.get('/get_saved_jobs', {
        params: { token },
      });
      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || { message: 'Failed to fetch saved jobs' }
      );
    }
  }
);