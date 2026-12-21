import type { Response } from "express";
import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";
import { SESSION_TTL_MS, loginUser, registerUser, revokeSessionToken } from "../services/authService";
import type { AuthSession } from "../services/authService";
import type { authControllerType } from "../types";

const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
    maxAge: SESSION_TTL_MS,
    path: "/",
};

const { maxAge: _maxAge, ...clearCookieOptions } = cookieOptions;

const startSession = (res: Response, { user, token }: AuthSession) => {
    res.cookie("token", token, cookieOptions);
    return user;
};

export const registerController = asyncHandler(async (req, res) => {
    const session = await registerUser(req.body as authControllerType);

    return sendSuccess(res, {
        statusCode: StatusCodes.CREATED,
        msg: "User Registered !",
        data: startSession(res, session),
    });
});

export const loginController = asyncHandler(async (req, res) => {
    const session = await loginUser(req.body as authControllerType);

    // An old cookie is replaced only after the new credentials are accepted.
    if (req.cookies.token) {
        res.clearCookie("token", clearCookieOptions);
    }

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User logged In !",
        data: startSession(res, session),
    });
});

export const logoutController = asyncHandler(async (req, res) => {
    await revokeSessionToken(req.cookies.token);
    res.clearCookie("token", clearCookieOptions);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User Logged Out !",
    });
});
