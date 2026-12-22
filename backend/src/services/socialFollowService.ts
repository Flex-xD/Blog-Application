import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import {
    findMutualFollowSuggestions,
    findPopularUsers,
    findRandomFollowSuggestions,
} from "../repositories/socialRepository";
import { findUserFollowing } from "../repositories/userRepository";

type UserId = string | Types.ObjectId;

/**
 * Follow suggestions, with persistence delegated to the repositories.
 */

const MUTUAL_SUGGESTION_LIMIT = 5;
const RANDOM_SUGGESTION_SIZE = 10;
const POPULAR_SUGGESTION_LIMIT = 5;

export const getFollowSuggestions = async (userId: UserId) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found !");
    }

    const excludedUserIds = [...user.following, user._id];

    const [mutualSuggestions, randomSuggestions] = await Promise.all([
        findMutualFollowSuggestions({
            userId: user._id,
            excludedUserIds,
            limit: MUTUAL_SUGGESTION_LIMIT,
        }),
        findRandomFollowSuggestions({
            excludedUserIds,
            size: RANDOM_SUGGESTION_SIZE,
        }),
    ]);

    // A random suggestion can also be a mutual one. Keep the first entry so the
    // client gets each user once.
    const seen = new Set<string>();
    return [...mutualSuggestions, ...randomSuggestions].filter((user) => {
        const id = String(user._id);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
};

export const getPopularUserSuggestions = async (userId: UserId) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found !");
    }

    return findPopularUsers({
        excludedUserIds: [...user.following, user._id],
        limit: POPULAR_SUGGESTION_LIMIT,
    });
};
