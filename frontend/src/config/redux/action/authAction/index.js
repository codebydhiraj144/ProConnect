import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const clientServer = axios.create({
  baseURL: "http://localhost:9090",
});

export const loginUser = createAsyncThunk(
  "user/login",
  async (user, thunkAPI) => {
    try {
      const response = await clientServer.post("/login", {
        email: user.email,
        password: user.password,
      });

      if (response.data.token) {
        const role = response.data.role || response.data.user?.role || "student";
        const userObj = response.data.user || { email: user.email, role };

        localStorage.setItem("token", response.data.token);
        localStorage.setItem("role", role);
        localStorage.setItem("user", JSON.stringify(userObj));

        return {
          token: response.data.token,
          role,
          user: userObj,
        };
      } else {
        return thunkAPI.rejectWithValue({ message: "token not provided" });
      }
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  "user/register",
  async (user, thunkAPI) => {
    try {
      const normalizedRole = user.role === "recruiter" ? "recruiter" : "student";

      const response = await clientServer.post("/register", {
        name: user.name,
        email: user.email,
        password: user.password,
        username: user.username,
        role: normalizedRole,
        companyName: normalizedRole === "recruiter" ? (user.companyName || "").trim() : "",
      });

      return response.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);

export const getAboutUser = createAsyncThunk(
  "user/getAboutUser",
  async (user, thunkAPI) => {
    try {
      const response = await clientServer.get("/get_user_and_profile", {
        params: {
          token: user.token,
        },
      });
      return thunkAPI.fulfillWithValue(response.data);
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);

export const getAllUsers = createAsyncThunk(
  "user/getAllUsers",
  async (_, thunkAPI) => {
    try {
      const response = await clientServer.get("/user/get_all_users");
      return thunkAPI.fulfillWithValue(response.data);
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);

export const getMyConnectionRequests = createAsyncThunk(
  "user/getMyConnectionRequests",
  async (token, thunkAPI) => {
    try {
      const response = await clientServer.get("/user/user_connection_request", {
        params: { token },
      });
      return thunkAPI.fulfillWithValue(response.data.connections);
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);

export const acceptConnectionRequest = createAsyncThunk(
  "user/acceptConnectionRequest",
  async ({ token, requestId, action_type }, thunkAPI) => {
    try {
      const response = await clientServer.post("/user/accept_connection_request", {
        token,
        requestId,
        action_type,
      });
      return thunkAPI.fulfillWithValue({ requestId, action_type, data: response.data });
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data || { message: err.message }
      );
    }
  }
);