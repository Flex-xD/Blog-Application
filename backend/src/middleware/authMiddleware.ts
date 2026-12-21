import jwt from "jsonwebtoken";
import { Request } from "express";
import { StatusCodes } from "http-status-codes";
import { isValidObjectId } from "../utils";
import mongoose from "mongoose";
import { AppError } from "../lib/AppError";
import { asyncHandler } from "../lib/asyncHandler";
import { isSessionTokenRevoked } from "../services/authService";

export interface IAuthRequest extends Request {
    userId?: string | null | mongoose.Types.ObjectId;
}

const verifyToken = asyncHandler<IAuthRequest>(async (req, _res, next) => {
    const { token } = req.cookies;
    if (!token) {
        return next(
            new AppError("Unauthorized access , please try again !", StatusCodes.UNAUTHORIZED)
        );
    }

    let decoded: { userId: string };
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    } catch {
        // Expired or tampered token is an authentication failure, not a server
        // fault: report 401 and keep the jsonwebtoken detail in the log.
        return next(
            new AppError("Session is invalid or has expired , please log in again !", StatusCodes.UNAUTHORIZED)
        );
    }

    if (!decoded.userId || !isValidObjectId(decoded.userId)) {
        return next(new AppError("UserId not found !", StatusCodes.UNAUTHORIZED));
    }

    if (await isSessionTokenRevoked(token)) {
        return next(
            new AppError("Session is invalid or has expired , please log in again !", StatusCodes.UNAUTHORIZED)
        );
    }

    req.userId = decoded.userId;
    return next();
});

export default verifyToken;
