import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { TOKEN_KEY, errMsg } from '../lib/api.js';

// rejectWithValue → the thrown error carries the server's real message (not "Request failed with status code 401")
const post = (url) => async (body, { rejectWithValue }) => {
  try {
    return (await api.post(url, body)).data;
  } catch (e) {
    return rejectWithValue({ message: errMsg(e, 'Something went wrong. Please try again') });
  }
};
export const login = createAsyncThunk('auth/login', post('/auth/login'));
export const register = createAsyncThunk('auth/register', post('/auth/register'));
export const googleLogin = createAsyncThunk('auth/google', post('/auth/google'));
export const fetchMe = createAsyncThunk('auth/me', async () => (await api.get('/auth/me')).data);
export const refreshProvider = createAsyncThunk('auth/refreshProvider', async () => (await api.get('/providers/me')).data);

const initial = { token: localStorage.getItem(TOKEN_KEY), user: null, provider: null, booting: Boolean(localStorage.getItem(TOKEN_KEY)), unread: 0 };

const slice = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {
    logout(state) {
      localStorage.removeItem(TOKEN_KEY);
      Object.assign(state, { token: null, user: null, provider: null, booting: false, unread: 0 });
    },
    setUser(state, { payload }) {
      state.user = payload;
    },
    setBalance(state, { payload }) {
      if (state.user) state.user.walletBalance = payload;
    },
  },
  extraReducers: (b) => {
    const accept = (state, { payload }) => {
      localStorage.setItem(TOKEN_KEY, payload.token);
      state.token = payload.token;
      state.user = payload.user;
      state.provider = payload.provider;
      state.unread = payload.unread || 0;
      state.booting = false;
    };
    b.addCase(login.fulfilled, accept).addCase(register.fulfilled, accept).addCase(googleLogin.fulfilled, accept);
    b.addCase(fetchMe.fulfilled, (state, { payload }) => {
      state.user = payload.user;
      state.provider = payload.provider;
      state.unread = payload.unread || 0;
      state.booting = false;
    });
    b.addCase(fetchMe.rejected, (state) => {
      localStorage.removeItem(TOKEN_KEY);
      Object.assign(state, { token: null, user: null, provider: null, booting: false });
    });
    b.addCase(refreshProvider.fulfilled, (state, { payload }) => {
      state.provider = payload.provider;
    });
  },
});

export const { logout, setUser, setBalance } = slice.actions;
export default slice.reducer;
