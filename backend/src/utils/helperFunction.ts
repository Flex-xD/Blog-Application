import { Response } from "express"
import { logger } from "../utils"

interface ApiResponse<T> {
    statusCode: number,
    success: boolean,
    msg: string,
    data?: T | null
}

export const createApiResponse = <T>({ statusCode, success, msg, data }: { statusCode: number, success: boolean, msg: string, data?: T | null }): ApiResponse<T> => {

    return {
        statusCode,
        success,
        msg,
        data
    }
}



export const sendResponse = <T>(res: Response, { statusCode, success, msg, data }: { statusCode: number, success: boolean, msg: string, data?: T | null }) => {
    return res.status(statusCode).json({statusCode  , success , msg , data});
}


/**
 * Drops the password hash from a user document before it leaves the server.
 * Every response that carries a user must go through this.
 */
export const toPublicUser = <T extends { password?: string }>(user: T): Omit<T, "password"> => {
    const { password: _password, ...publicUser } = user;
    return publicUser;
}

export const sendError = (res: Response, {
    statusCode = 500,
    message = "Something went wrong",
    error,
}: {
    statusCode?: number;
    message?: string;
    error?: unknown;
}) => {
    const errorMessage = error instanceof Error ? error.message : message;
    console.log(error);
    logger.error("❌ Error:", errorMessage);

    return res.status(statusCode).json({
        statusCode,
        success: false,
        msg: errorMessage,
        data: null,
    });
};