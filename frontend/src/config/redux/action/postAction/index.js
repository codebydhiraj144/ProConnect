import { createAsyncThunk } from "@reduxjs/toolkit";
import { clientServer } from "@/config";

export const getAllposts = createAsyncThunk(
  "post/getAllposts",
  async (_, thunkAPI) => {
    try {
      const response = await clientServer.get("/posts");
      return response.data;
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);

export const createPost = createAsyncThunk(
  "post/createPost",
  async (post, thunkAPI) => {
    const { file, body } = post;

    try {
      const formData = new FormData();
      formData.append("token", localStorage.getItem("token"));
      formData.append("body", body);
      if (file) {
        formData.append("media", file);
      }

      const response = await clientServer.post("/post", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.status === 200 || response.status === 201) {
        return response.data;
      } else {
        return thunkAPI.rejectWithValue("Something went wrong");
      }
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);

export const deletePost = createAsyncThunk(
  "post/deletePost",
  async (postData, thunkAPI) => {
    try {
      const response = await clientServer.delete("/delete_post", {
        data: {
          token: localStorage.getItem("token"),
          post_id: postData.post_id,
        },
      });
      return response.data;
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);

export const incrementLikes = createAsyncThunk(
  "post/incrementLike",
  async (post, thunkAPI) => {
    try {
      const response = await clientServer.post("/increment_post_like", {
        token: localStorage.getItem("token"),
        post_id: post.post_id,
      });
      return thunkAPI.fulfillWithValue(response.data);
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);

export const getAllComments = createAsyncThunk(
  "post/getAllComments",
  async (postData, thunkAPI) => {
    try {
      const response = await clientServer.get("/get_comments", {
        params: {
          post_id: postData.post_id,
        },
      });
      return thunkAPI.fulfillWithValue({
        comments: response.data,
        post_id: postData.post_id,
      });
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);

export const postComment = createAsyncThunk(
  "post/postComment",
  async ({ post_id, commentBody, parentCommentId = null }, thunkAPI) => {
    try {
      const response = await clientServer.post("/comment", {
        token: localStorage.getItem("token"),
        post_id,
        commentBody,
        ...(parentCommentId ? { parentCommentId } : {}),
      });
      return response.data;
    } catch (e) {
      return thunkAPI.rejectWithValue(
        e.response?.data?.message || e.message || "Something went wrong"
      );
    }
  }
);