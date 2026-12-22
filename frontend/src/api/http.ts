import axios from "axios";
import type { AxiosRequestConfig } from "axios";
import { handleResponseError } from "@/api/responseInterceptor";

/**
 * The one response envelope every backend endpoint returns.
 */
export interface ApiEnvelope<T> {
    statusCode: number;
    success: boolean;
    msg: string;
    data: T;
}

/** Thrown when the server answered with an envelope whose `success` is false. */
export class ApiError extends Error {
    readonly statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = "ApiError";
        this.statusCode = statusCode;
    }
}

const API_BASE_URL =
    import.meta.env.VITE_BASE_URL?.trim() || "http://localhost:3000";

const apiClient = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    withCredentials: true,
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

apiClient.interceptors.response.use(
    (response) => response,
    handleResponseError
);

/** Performs a request and hands back the full envelope. */
export const apiRequest = async <T>(
    config: AxiosRequestConfig
): Promise<ApiEnvelope<T>> => {
    const response = await apiClient.request<ApiEnvelope<T>>(config);
    return response.data;
};

/** Performs a request and hands back only `envelope.data`. */
export const apiRequestData = async <T>(
    config: AxiosRequestConfig
): Promise<T> => {
    const envelope = await apiRequest<T>(config);

    if (envelope && envelope.success === false) {
        throw new ApiError(envelope.msg, envelope.statusCode);
    }

    return envelope.data;
};
