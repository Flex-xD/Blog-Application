import { StatusCodes } from "http-status-codes";

/**
 * An error the API is allowed to show to the client.
 *
 * Anything thrown that is NOT an AppError is treated as a bug: the error
 * handler logs it with its stack and answers a generic 500, so driver
 * messages, stack traces and query details never reach the browser.
 */
export class AppError extends Error {
    readonly statusCode: number;
    readonly isOperational = true;
    readonly details?: unknown;

    constructor(
        message: string,
        statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR,
        details?: unknown
    ) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.details = details;
        Error.captureStackTrace?.(this, AppError);
    }

    static badRequest(message: string, details?: unknown) {
        return new AppError(message, StatusCodes.BAD_REQUEST, details);
    }

    static unauthorized(message = "Unauthorized access , please try again !") {
        return new AppError(message, StatusCodes.UNAUTHORIZED);
    }

    static forbidden(message = "You are not allowed to perform this action") {
        return new AppError(message, StatusCodes.FORBIDDEN);
    }

    static notFound(message = "Resource not found") {
        return new AppError(message, StatusCodes.NOT_FOUND);
    }

    static conflict(message: string) {
        return new AppError(message, StatusCodes.CONFLICT);
    }
}

export const isAppError = (error: unknown): error is AppError =>
    error instanceof AppError;
