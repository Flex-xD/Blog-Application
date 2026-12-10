import mongoose, { ClientSession, Document, Types } from "mongoose";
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

/** The signed-in user's own profile, with their blogs, saves and people. */
export const findUserProfileById = async (
    userId?: string | Types.ObjectId
): Promise<IUser | null> =>
    User.findById(userId)
        .select("-password")
        .populate("userBlogs")
        .populate("saves")
        .populate({
            path: "following followers",
            select: "username bio profilePicture",
        });

/** A profile anyone can read: no password, no email. */
export const findPublicUserById = async (
    userId: string | Types.ObjectId
): Promise<IUser | null> =>
    User.findById(userId)
        .select("-password -email")
        .populate("userBlogs")
        .populate({
            path: "followers following",
            select: "username bio profilePicture",
        });

export const findUsersByIds = async (
    userIds: (string | Types.ObjectId)[],
    session: ClientSession
): Promise<(IUser | null)[]> => Promise.all(userIds.map((id) => findUserById(id, session)));

/** Only a transient transaction error is worth a second attempt. */
const isTransientTransactionError = (error: unknown): boolean => {
    if (typeof error !== "object" || error === null) return false;
    const labels = (error as { errorLabels?: unknown }).errorLabels;
    return Array.isArray(labels) && labels.includes("TransientTransactionError");
};

/**
 * Runs `fn` in one transaction and retries it while the driver reports the
 * failure as transient. The session always ends, and the caller writes its
 * response only after the commit, so a rollback never follows a success body.
 */
export const withTransactionRetry = async <T>(
    fn: (session: ClientSession) => Promise<T>,
    maxRetries = 3
): Promise<T> => {
    const session = await mongoose.startSession();

    try {
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                session.startTransaction();
                const result = await fn(session);
                await session.commitTransaction();
                return result;
            } catch (error) {
                await session.abortTransaction();

                if (!isTransientTransactionError(error) || attempt === maxRetries - 1) {
                    throw error;
                }
            }
        }

        // The loop either returns or throws, so this line is unreachable.
        throw new Error("Transaction retry loop ended without a result");
    } finally {
        await session.endSession();
    }
};
