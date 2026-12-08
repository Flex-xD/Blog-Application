import { ClientSession, Document, Types } from "mongoose";
import User, { IUser } from "../models/userModel";
import type { IBlog } from "../models/blogModel";

/**
 * User reads that blog flows need.
 *
 * Populated references are typed with the generic `populate<T>` overload so the
 * caller sees blog documents instead of raw ObjectIds, which the previous
 * `unknown` casts hid.
 */

export const findUserById = async (
    userId: string | Types.ObjectId,
    session?: ClientSession,
    select?: string
): Promise<IUser | null> => {
    let query = User.findById(userId);
    if (select) query = query.select(select);
    if (session) query = query.session(session);
    return query;
};

export const findUserWithBlogs = async (
    userId: string | Types.ObjectId
) => User.findById(userId).populate<{ userBlogs: IBlog[] }>("userBlogs");

export const findUserWithSaves = async (
    userId: string | Types.ObjectId
) => User.findById(userId).populate<{ saves: IBlog[] }>("saves");

export const findUserFollowing = async (userId: string | Types.ObjectId): Promise<IUser | null> =>
    User.findById(userId).select("following");

export const saveUserDocument = async <T extends Document>(
    user: T,
    session?: ClientSession
): Promise<T> => {
    await user.save(session ? { session } : undefined);
    return user;
};
