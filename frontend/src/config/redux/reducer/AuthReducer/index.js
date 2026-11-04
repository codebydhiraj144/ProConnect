import { createSlice } from '@reduxjs/toolkit'
import {
  loginUser,
  registerUser,
  getAboutUser,
  getAllUsers,
  getMyConnectionRequests,
  acceptConnectionRequest,
} from '@/config/redux/action/authAction'

const initialState = {
  user: null,
  isTokenThere: false,
  profileFetched: false,
  connections: [],
  connectionRequest: [],
  all_users: [],
  isLoading: false,
  isError: false,
  isSuccess: false,
  loggedIn: false,
  message: '',
  all_profiles_fetched: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    reset: () => initialState,
    handleLoginUser: (state) => {
      state.message = 'hello'
    },
    emptyMessage: (state) => {
      state.message = ''
    },
    setTokenIsThere: (state) => {
      state.isTokenThere = true
    },
    setTokenIsNotThere: (state) => {
      state.isTokenThere = false
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true
        state.isError = false
        state.message = 'knocking the door'
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.isError = false
        state.isSuccess = true
        state.loggedIn = true
        state.user = action.payload
        state.message = 'login success'
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })

      // Register
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true
        state.isError = false
        state.message = 'Registering you'
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.isLoading = false
        state.isError = false
        state.isSuccess = true
        state.loggedIn = false
        state.message = 'Registered is successfull, please login'
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })

      // Get User Profile
      .addCase(getAboutUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.isError = false
        state.profileFetched = true
        state.user = action.payload.profile
        state.connections = action.payload.connections || []
        state.connectionRequest = action.payload.connectionRequest || []
      })

      // Get All Users
      .addCase(getAllUsers.fulfilled, (state, action) => {
        state.isLoading = false
        state.isError = false
        state.all_profiles_fetched = true
        state.all_users = action.payload?.profiles || action.payload || []
      })

      // Get Incoming Connection Requests
      .addCase(getMyConnectionRequests.pending, (state) => {
        state.isLoading = true
        state.isError = false
      })
      .addCase(getMyConnectionRequests.fulfilled, (state, action) => {
        state.isLoading = false
        state.isError = false
        // Filter out already accepted requests
        state.connectionRequest = (action.payload || []).filter(
          (req) => !req.status_accepted
        )
      })
      .addCase(getMyConnectionRequests.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })

      // Accept / Ignore Connection Request
      .addCase(acceptConnectionRequest.fulfilled, (state, action) => {
        state.isLoading = false
        state.isError = false
        // Remove the processed request from the pending list
        state.connectionRequest = state.connectionRequest.filter(
          (req) => req._id !== action.payload.requestId
        )
      })
  },
})

export const {
  reset,
  handleLoginUser,
  emptyMessage,
  setTokenIsThere,
  setTokenIsNotThere,
} = authSlice.actions

export default authSlice.reducer