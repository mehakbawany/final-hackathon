import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../lib/api.js';

export const fetchNotifications = createAsyncThunk('notif/fetch', async () => (await api.get('/notifications', { params: { limit: 30 } })).data);
export const markRead = createAsyncThunk('notif/read', async (id) => (await api.patch(`/notifications/${id}/read`)).data);
export const markAllRead = createAsyncThunk('notif/readAll', async () => (await api.patch('/notifications/read-all')).data);

const slice = createSlice({
  name: 'notif',
  initialState: { items: [], unread: 0, loaded: false },
  reducers: {
    pushLive(state, { payload }) {
      state.items = [payload.notification, ...state.items.filter((n) => n._id !== payload.notification._id)].slice(0, 60);
      state.unread = payload.unread;
    },
    clear(state) {
      state.items = [];
      state.unread = 0;
      state.loaded = false;
    },
    setUnread(state, { payload }) {
      state.unread = payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchNotifications.fulfilled, (s, { payload }) => {
      s.items = payload.items;
      s.unread = payload.unread;
      s.loaded = true;
    });
    b.addCase(markRead.fulfilled, (s, { payload }) => {
      s.items = s.items.map((n) => (n._id === payload.notification._id ? payload.notification : n));
      s.unread = payload.unread;
    });
    b.addCase(markAllRead.fulfilled, (s) => {
      s.items = s.items.map((n) => ({ ...n, read: true }));
      s.unread = 0;
    });
  },
});

export const { pushLive, clear, setUnread } = slice.actions;
export default slice.reducer;
