import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../lib/AppError";
import { toPublicUser } from "../utils/helperFunction";
import type { IUser } from "../models/userModel";
import type { authControllerType } from "../types";
import { createUser, findUserByEmailOrUsername } from "../repositories/authRepository";

/**
 * Auth rules, with persistence delegated to the repository.
 *
 * The service returns the public user and the session token; the controller
 * owns the cookie, so nothing here needs an Express type.
 */

export const SESSION_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const SESSION_TTL_SECONDS = SESSION_TTL_MS / 1000;

const USERNAME_REGEX = /^[a-z_.]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)/;

const createToken = (userId: string, email: string) =>
    jwt.sign({ userId, email }, process.env.JWT_SECRET as string, {
        expiresIn: SESSION_TTL_SECONDS,
    });

export interface AuthSession {
    user: Omit<IUser, "password">;
    token: string;
}

export const registerUser = async ({
    email,
    username,
    password,
}: authControllerType): Promise<AuthSession> => {
    if (!email || !username || !password) {
        throw AppError.badRequest("Please fill in all the fields !");
    }

    const existingUser = await findUserByEmailOrUsername({ email, username });
    if (existingUser) {
        if (existingUser.email === email) {
            throw AppError.badRequest("Email already exists!");
        }
        throw AppError.badRequest("Username already taken!");
    }

    if (!USERNAME_REGEX.test(username)) {
        throw AppError.badRequest(
            "Username can only contain lowercase letters, underscores (_), and dots (.)"
        );
    }
    if (!PASSWORD_REGEX.test(password)) {
        throw AppError.badRequest("Password must contain at least one letter and one number !");
    }

    const user = await createUser({
        email,
        username,
        password,
        profilePicture: {
            url: "",
            width: 0,
            height: 0,
            publicId: "",
            format: "",
        },
        following: [],
        followers: [],
        bio: "",
        saves: [],
        userBlogs: [],
    });

    return {
        user: toPublicUser(user.toObject()),
        token: createToken(user._id.toString(), user.email),
    };
};

export const loginUser = async ({
    email,
    username,
    password,
}: authControllerType): Promise<AuthSession> => {
    if ((!email && !username) || !password) {
        throw AppError.badRequest("Please fill in all the fields!");
    }

    const user = await findUserByEmailOrUsername({ email, username });
    if (!user) {
        throw AppError.badRequest("User does not exist !");
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
        throw AppError.badRequest("Invalid credentials !");
    }

    return {
        user: toPublicUser(user.toObject()),
        token: createToken(user._id.toString(), user.email),
    };
};
