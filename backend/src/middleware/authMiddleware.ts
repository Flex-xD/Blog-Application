import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { isValidObjectId } from "../utils";
import mongoose from "mongoose";
import { AppError } from "../lib/AppError";

export interface IAuthRequest extends Request {
    userId?: string | null | mongoose.Types.ObjectId;
}

const verifyToken = (req: IAuthRequest, res: Response, next: NextFunction) => {
    const { token } = req.cookies;
    if (!token) {
        return next(
            new AppError("Unauthorized access , please try again !", StatusCodes.UNAUTHORIZED)
        );
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
        if (!decoded.userId || !isValidObjectId(decoded.userId)) {
            return next(new AppError("UserId not found !", StatusCodes.UNAUTHORIZED));
        }
        req.userId = decoded.userId;
        return next();
    } catch (error) {
        // Expired or tampered token is an authentication failure, not a server
        // fault: report 401 and keep the jsonwebtoken detail in the log.
        return next(
            new AppError("Session is invalid or has expired , please log in again !", StatusCodes.UNAUTHORIZED)
        );
    }
}

export default verifyToken;
