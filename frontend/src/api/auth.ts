import { apiRequest, apiRequestData } from "@/api/http";
import type { ApiEnvelope } from "@/api/http";
import { AUTH_ENDPOINTS } from "@/constants/constants";
import type { IUser } from "@/types";

export interface AuthPayload {
    email: string;
    password: string;
    username?: string;
}

export const login = (payload: AuthPayload): Promise<ApiEnvelope<IUser>> =>
    apiRequest<IUser>({
        method: "POST",
        url: AUTH_ENDPOINTS.LOGIN,
        data: payload,
    });

export const register = (payload: AuthPayload): Promise<ApiEnvelope<IUser>> =>
    apiRequest<IUser>({
        method: "POST",
        url: AUTH_ENDPOINTS.REGISTER,
        data: payload,
    });

export const getUserData = (): Promise<IUser> =>
    apiRequestData<IUser>({
        method: "GET",
        url: AUTH_ENDPOINTS.GET_USER_DATA,
    });

export const logoutUser = (): Promise<ApiEnvelope<null>> =>
    apiRequest<null>({
        method: "POST",
        url: AUTH_ENDPOINTS.LOGOUT,
    });
