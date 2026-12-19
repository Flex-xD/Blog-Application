// store/slices/authSlice.ts
import type { StateCreator } from 'zustand';

export interface IAuthState {
    isAuthenticated: boolean;
    setIsAuthenticated: (isAuthenticated: boolean) => void;
    isHydrated: boolean;
    setHydrated: (hydrated: boolean) => void;
    logout: () => void;
}

export const authSlice: StateCreator<IAuthState> = (set) => ({
    isAuthenticated: false,
    isHydrated: false,

    setIsAuthenticated: (isAuthenticated) => {
        set({ isAuthenticated });
    },

    setHydrated: (hydrated) => {
        set({ isHydrated: hydrated });
    },

    logout: () => {
        // Clear everything on logout
        set({ isAuthenticated: false });
    },
});