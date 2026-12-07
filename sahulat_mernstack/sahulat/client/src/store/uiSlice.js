import { createSlice } from '@reduxjs/toolkit';

const initialTheme = () => localStorage.getItem('sahulat_theme') || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

const slice = createSlice({
  name: 'ui',
  initialState: { theme: initialTheme(), lang: localStorage.getItem('sahulat_lang') || 'en' },
  reducers: {
    setTheme(state, { payload }) {
      state.theme = payload;
    },
    setLang(state, { payload }) {
      state.lang = payload;
    },
  },
});

export const { setTheme, setLang } = slice.actions;
export default slice.reducer;
