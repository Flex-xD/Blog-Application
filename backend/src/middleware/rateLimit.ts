import { rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../lib/AppError";

interface RateLimitOptions {
    windowMs: number;
    limit: number;
    message?: string;
}

/**
 * Per-IP request limiter. Over the limit, the request fails through the
 * shared error handler with the usual 429 envelope.
 */
export const createRateLimiter = ({
    windowMs,
    limit,
    message = "Too many requests , please try again later !",
}: RateLimitOptions): RequestHandler =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler: (_req, _res, next) => {
            next(new AppError(message, StatusCodes.TOO_MANY_REQUESTS));
        },
    });

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** Slows password guessing on login and account spam on register. */
export const authRateLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 10,
});

/** Caps AI calls per IP so one user cannot run up the AI bill. */
export const aiRateLimiter = createRateLimiter({
    windowMs: ONE_HOUR,
    limit: 30,
});
