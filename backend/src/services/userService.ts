import type { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { isValidObjectId, logger } from "../utils";
import {
    findPublicUserById,
    findUserProfileById,
    findUsersByIds,
    saveUserDocument,
    withTransactionRetry,
} from "../repositories/userRepository";

/**
 * User profile and follow rules, with persistence delegated to the repository.
 *
 * Every function either returns the data the controller should send or throws
 * an `AppError`; none of them needs an Express type.
 */

type UserId = string | Types.ObjectId;

const requireSignedInUser = (userId?: UserId): UserId => {
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }
    return userId;
};

export const getMyProfile = async (userId?: UserId) => {
    const user = await findUserProfileById(requireSignedInUser(userId));

    if (!user) {
        throw AppError.badRequest("There was an issue fetching user data !");
    }

    return user;
};

export const getPublicProfile = async (param?: unknown) => {
    const userId = typeof param === "string" ? param : "";

    if (!userId || !isValidObjectId(userId)) {
        throw AppError.badRequest("Invalid user id");
    }

    const user = await findPublicUserById(userId);

    if (!user) {
        throw AppError.notFound("User not found");
    }

    return user;
};

export const followUser = async ({
    userId,
    targetUserId,
}: {
    userId?: UserId;
    targetUserId: string;
}) => {
    const currentUserId = requireSignedInUser(userId);

    if (!targetUserId || !isValidObjectId(targetUserId)) {
        throw AppError.notFound("User to follow ID is required!");
    }

    if (String(currentUserId) === targetUserId) {
        throw AppError.conflict("You cannot follow yourself!");
    }

    await withTransactionRetry(async (session) => {
        const [user, userToFollow] = await findUsersByIds(
            [currentUserId, targetUserId],
            session
        );

        if (!user || !userToFollow) {
            throw AppError.notFound("User not found");
        }

        if (user.following.some((id) => id.equals(userToFollow._id))) {
            throw AppError.conflict("Already following this user");
        }

        user.following.push(userToFollow._id);
        userToFollow.followers.push(user._id);

        await Promise.all([
            saveUserDocument(user, session),
            saveUserDocument(userToFollow, session),
        ]);

        logger.info(`User ${currentUserId} followed user ${targetUserId}`);
    });
};

export const unfollowUser = async ({
    userId,
    targetUserId,
}: {
    userId?: UserId;
    targetUserId: string;
}) => {
    const currentUserId = requireSignedInUser(userId);

    if (!targetUserId || !isValidObjectId(targetUserId)) {
        throw AppError.notFound("User to unfollow ID is required!");
    }

    if (String(currentUserId) === targetUserId) {
        throw AppError.conflict("You cannot unfollow yourself!");
    }

    await withTransactionRetry(async (session) => {
        const [user, userToUnfollow] = await findUsersByIds(
            [currentUserId, targetUserId],
            session
        );

        if (!user || !userToUnfollow) {
            throw AppError.notFound("User not found");
        }

        if (!user.following.some((id) => id.equals(userToUnfollow._id))) {
            throw AppError.conflict("You are not following this user");
        }

        user.following = user.following.filter((id) => !id.equals(userToUnfollow._id));
        userToUnfollow.followers = userToUnfollow.followers.filter(
            (id) => !id.equals(user._id)
        );

        await Promise.all([
            saveUserDocument(user, session),
            saveUserDocument(userToUnfollow, session),
        ]);

        logger.info(`User ${currentUserId} unfollowed user ${targetUserId}`);
    });
};
