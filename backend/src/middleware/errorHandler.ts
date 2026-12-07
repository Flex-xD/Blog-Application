import type { NextFunction, Request, RequestHandler, Response } from "express";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { MulterError } from "multer";
import { AppError, isAppError } from "../lib/AppError";
import { sendFailure } from "../lib/response";
import { logger } from "../utils";

interface ResolvedError {
    statusCode: number;
    msg: string;
    details?: unknown;
    /** Logging level: operational failures are expected, the rest are bugs. */
    operational: boolean;
}

const resolveMongoError = (error: unknown): ResolvedError | null => {
    if (error instanceof mongoose.Error.ValidationError) {
        return {
            statusCode: StatusCodes.BAD_REQUEST,
            msg: "Validation failed",
            details: Object.entries(error.errors).map(([field, fieldError]) => ({
                field,
                message: fieldError.message,
            })),
            operational: true,
        };
    }

    if (error instanceof mongoose.Error.CastError) {
        return {
            statusCode: StatusCodes.BAD_REQUEST,
            msg: `Invalid value for ${error.path}`,
            operational: true,
        };
    }

    // Duplicate key: the driver reports it as a plain object with code 11000.
    const code = (error as { code?: unknown } | null)?.code;
    if (code === 11000) {
        const keys = Object.keys(
            (error as { keyValue?: Record<string, unknown> }).keyValue ?? {}
        );
        return {
            statusCode: StatusCodes.CONFLICT,
            msg: keys.length
                ? `This ${keys.join(", ")} is already taken`
                : "This record already exists",
            operational: true,
        };
    }

    return null;
};

const resolveError = (error: unknown): ResolvedError => {
    if (isAppError(error)) {
        return {
            statusCode: error.statusCode,
            msg: error.message,
            details: error.details,
            operational: true,
        };
    }

    const mongoError = resolveMongoError(error);
    if (mongoError) return mongoError;

    if (error instanceof MulterError) {
        return {
            statusCode: StatusCodes.BAD_REQUEST,
            msg: `Upload failed: ${error.message}`,
            operational: true,
        };
    }

    // express.json() rejects malformed bodies with a SyntaxError carrying `body`.
    if (error instanceof SyntaxError && "body" in error) {
        return {
            statusCode: StatusCodes.BAD_REQUEST,
            msg: "Malformed JSON in request body",
            operational: true,
        };
    }

    // Everything below is a bug. Its message is logged, never returned.
    return {
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        msg: "Something went wrong",
        operational: false,
    };
};

/** Terminal middleware: turns anything thrown or forwarded into one envelope. */
export const errorHandler = (
    error: unknown,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    // A response already started (stream, partial write) cannot be repaired by
    // writing another one; hand it back to Express to close the connection.
    if (res.headersSent) {
        return next(error);
    }

    const { statusCode, msg, details, operational } = resolveError(error);

    if (operational) {
        logger.warn(
            `❌ ${req.method} ${req.originalUrl} -> ${statusCode}: ${msg}`
        );
    } else {
        logger.error(
            `❌ ${req.method} ${req.originalUrl} -> ${statusCode}: ${
                error instanceof Error ? (error.stack ?? error.message) : String(error)
            }`
        );
    }

    return sendFailure(res, { statusCode, msg, details });
};

/** Terminal 404 for any request that matched no route. */
export const notFoundHandler: RequestHandler = (req, res) =>
    sendFailure(res, {
        statusCode: StatusCodes.NOT_FOUND,
        msg: `Route not found: ${req.method} ${req.originalUrl.split("?")[0]}`,
    });

export { AppError };
