import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User, { IUser } from "../models/userModel";
import { StatusCodes } from "http-status-codes";
import { authControllerType } from "../types/index.js";
import { sendError, sendResponse, toPublicUser } from "../utils/helperFunction";

// Why: `maxage` was passed to jwt.sign as `expiresIn`, which is read in
// seconds — the tokens were living ~8 years instead of 3 days.
const SESSION_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const SESSION_TTL_SECONDS = SESSION_TTL_MS / 1000;

// The client is deployed on a different site in production, so the cookie must
// be cross-site there (SameSite=None requires Secure). Locally everything is
// same-site over plain http, so Lax works and the cookie is still set.
const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
    maxAge: SESSION_TTL_MS,
    path: "/",
};
// clearCookie must mirror the attributes the cookie was set with, otherwise the
// browser keeps it.
const { maxAge: _maxAge, ...clearCookieOptions } = cookieOptions;

const createtoken = async (userId: string, email: string) => {
    return jwt.sign({ userId, email }, process.env.JWT_SECRET as string, { expiresIn: SESSION_TTL_SECONDS });
}

export const registerController = async (req: Request, res: Response) => {
    try {

        const { email, username, password } = req.body as authControllerType;
        if (!email || !username || !password) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Please fill in all the fields !" });
        }
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            if (existingUser.email === email) {
                return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Email already exists!" });
            } else {
                return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Username already taken!" });
            }
        }
        const usernameRegex = /^[a-z_.]+$/;
        if (!usernameRegex.test(username)) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Username can only contain lowercase letters, underscores (_), and dots (.)" });
        }
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)/;
        if (!passwordRegex.test(password)) {
            return sendResponse(res, {
                statusCode: StatusCodes.BAD_REQUEST,
                success: false,
                msg: "Password must contain at least one letter and one number !"
            })
        }

        const user: IUser = await User.create({
            email,
            username,
            password,
            profilePicture: {
                url: "",
                width: 0,
                height: 0,
                publicId: "",
                format: ""
            },
            following: [],
            followers: [],
            bio: "",
            saves: [],
            userBlogs: [],
        });
        const token = await createtoken(user._id.toString(), user.email);
        res.cookie("token", token, cookieOptions);
        return sendResponse(res, {
            statusCode: StatusCodes.CREATED,
            success: true,
            msg: "User Registered !",
            data: toPublicUser(user.toObject())
        })
    } catch (error) {
        console.log(error);
        return sendError(res, { error });
    }
}

export const loginController = async (req: Request, res: Response) => {
    try {
        const { email, password, username } = req.body as authControllerType;
        if ((!email && !username) || !password) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Please fill in all the fields!" })
        }
        const user: IUser | null = await User.findOne({ $or: [{ email }, { username }] });
        if (!user) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: "User does not exist !" });
        }
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(StatusCodes.BAD_REQUEST).json({ msg: "Invalid credentials !" });
        }
        if (req.cookies.token) {
            res.clearCookie("token", clearCookieOptions);
        }
        const token = await createtoken(user._id.toString(), user.email);
        res.cookie("token", token, cookieOptions);
        return sendResponse(res, {
            statusCode: StatusCodes.OK,
            success: true,
            msg: "User logged In !",
            data: toPublicUser(user.toObject())
        })
    } catch (error) {

        console.log({ error });
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: "Internal Server Error !" });
    }
}

export const logoutController = async (req: Request, res: Response) => {
    try {
        res.clearCookie("token", clearCookieOptions);
        return res.status(StatusCodes.OK).json({ msg: "User Logged Out !" });
    } catch (error) {
        console.log({ error });
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ msg: "Internal Server Error !" });
    }
}
