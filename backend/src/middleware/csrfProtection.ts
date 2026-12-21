import type { RequestHandler } from "express";
import { AppError } from "../lib/AppError";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * In production the session cookie is sent with SameSite=None, so browsers
 * attach it to cross-site requests. Reject state-changing requests whose
 * Origin is missing or not in the allowed client origins.
 */
export const csrfOriginCheck =
    (allowedOrigins: string[]): RequestHandler =>
    (req, _res, next) => {
        if (SAFE_METHODS.has(req.method)) {
            return next();
        }

        const origin = req.get("origin");
        if (origin && allowedOrigins.includes(origin)) {
            return next();
        }

        return next(AppError.forbidden("Request origin is not allowed"));
    };
