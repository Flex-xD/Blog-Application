import type { AxiosError } from "axios";
import { useAppStore } from "@/store";

/** Clear local auth state when the API rejects the session. */
export const handleResponseError = (error: AxiosError) => {
    if (error.response?.status === 401) {
        useAppStore.getState().logout();
    }
    return Promise.reject(error);
};
