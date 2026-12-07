import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice.js';
import ui from './uiSlice.js';
import notif from './notifSlice.js';

export const store = configureStore({ reducer: { auth, ui, notif } });
