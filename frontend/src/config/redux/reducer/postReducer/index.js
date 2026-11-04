import { createSlice } from '@reduxjs/toolkit';
import { getAllComments, getAllposts } from '../../action/postAction';

const initialState = {
  posts: [],
  isError: false,
  postfetched: false,
  isloggedin: false,
  comments: [],
  isLoading: false,
  message: '',
  postId: '',
};

const postSlice = createSlice({
  name: 'post',
  initialState,
  reducers: {
    reset: () => initialState,
    resetpostId: (state) => {
      state.postId = '';
      state.comments = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAllposts.pending, (state) => {
        state.isLoading = true;
        state.message = 'knocking the door';
      })
      .addCase(getAllposts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.postfetched = true;
        state.posts = action.payload.posts.reverse();
      })
      .addCase(getAllposts.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(getAllComments.fulfilled, (state, action) => {
        state.postId = action.payload.post_id;
        state.comments = action.payload.comments?.comments || action.payload.comments || [];
      });
  },
});

export const { reset, resetpostId } = postSlice.actions;
export default postSlice.reducer;