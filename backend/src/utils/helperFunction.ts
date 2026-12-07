import { Response } from "express"
import { logger } from "../utils"
import { isAppError } from "../lib/AppError"
import { sendFailure, sendSuccess } from "../lib/response"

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

/**
 * Kept for endpoints that are not converted to `asyncHandler` yet. New code
 * should answer through `sendSuccess`/`sendFailure` in `lib/response`.
 */
export const sendResponse = <T>(res: Response, { statusCode, success, msg, data }: { statusCode: number, success: boolean, msg: string, data?: T | null }) => {
    if (success) {
        return sendSuccess<T>(res, { statusCode, msg, data });
    }
    return sendFailure(res, { statusCode, msg });
}


/**
 * Drops the password hash from a user document before it leaves the server.
 * Every response that carries a user must go through this.
 */
export const toPublicUser = <T extends { password?: string }>(user: T): Omit<T, "password"> => {
    const { password: _password, ...publicUser } = user;
    return publicUser;
}

/**
 * Last-resort responder for controllers that still own their try/catch.
 *
 * Only an `AppError` message is echoed back. Any other failure is a bug, so the
 * client gets a generic message while the real one goes to the log — driver and
 * stack details must not reach the browser.
 */
export const sendError = (res: Response, {
    statusCode = 500,
    message = "Something went wrong",
    error,
}: {
    statusCode?: number;
    message?: string;
    error?: unknown;
}) => {
    if (res.headersSent) return res;

    const appError = isAppError(error) ? error : null;
    const resolvedStatusCode = appError ? appError.statusCode : statusCode;
    const resolvedMessage = appError ? appError.message : message;
    const logMessage = error instanceof Error ? error.message : String(error);

    logger.error("❌ Error:", logMessage);

    return sendFailure(res, { statusCode: resolvedStatusCode, msg: resolvedMessage });
};
