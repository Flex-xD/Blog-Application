import { StatusCodes } from "http-status-codes";
import type { Response } from "express";

/**
 * The one body shape every endpoint answers with.
 *
 * The frontend reads `data` for payloads and `msg` for both success and
 * failure toasts, so both keys must always be present on success and on
 * failure.
 */
export interface ApiEnvelope<T = null> {
    statusCode: number;
    success: boolean;
    msg: string;
    data: T | null;
    details?: unknown;
}

export const sendSuccess = <T>(
    res: Response,
    {
        msg,
        data = null,
        statusCode = StatusCodes.OK,
    }: { msg: string; data?: T | null; statusCode?: number }
): Response => {
    const body: ApiEnvelope<T> = { statusCode, success: true, msg, data };
    return res.status(statusCode).json(body);
};

export const sendFailure = (
    res: Response,
    {
        msg,
        statusCode = StatusCodes.INTERNAL_SERVER_ERROR,
        details,
    }: { msg: string; statusCode?: number; details?: unknown }
): Response => {
    const body: ApiEnvelope<null> = { statusCode, success: false, msg, data: null };
    if (details !== undefined) body.details = details;
    return res.status(statusCode).json(body);
};
