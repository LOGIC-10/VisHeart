import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import analysisReducer from './slices/analysisSlice'
import communityReducer from './slices/communitySlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    analysis: analysisReducer,
    community: communityReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch