// store/index.ts
import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { authSlice, type IAuthState } from "./slices/authSlice"
import { blogSlice, type IBlogState } from "./slices/blogSlice";

type IAppState = IAuthState & IBlogState;

export const useAppStore = create<IAppState>()(
  persist(
    (set, get, store) => ({
      ...authSlice(set, get, store),
      ...blogSlice(set, get, store)
    }),
    {
      name: "app-storage", // Key for localStorage
      storage: createJSONStorage(() => localStorage), // Use localStorage
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
      }),
      version: 1,
    }
  )
);
