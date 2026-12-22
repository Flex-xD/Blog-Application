import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";
import { countUsersByUsername, findUsersByUsername } from "../repositories/socialRepository";

type UserId = string | Types.ObjectId;

/**
 * User search, with persistence delegated to the repositories.
 */

export const searchUsers = async ({
    userId,
    query,
    page,
    limit,
}: {
    userId?: UserId;
    query?: string;
    page?: string;
    limit?: string;
}) => {
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    if (!query || query.trim() === "") {
        throw AppError.badRequest("Search query is required");
    }

    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit }, { strict: true });
    const excludedUserId = new Types.ObjectId(userId);

    // Escape special characters in query for regex
    const escapedQuery = query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
    const regexQuery = new RegExp(escapedQuery, "i"); // Case-insensitive search

    // Username only: matching on email lets anyone probe which addresses are
    // registered, and the address is not returned anyway.
    const users = await findUsersByUsername({
        regex: regexQuery,
        excludedUserId,
        skip: (pageNum - 1) * limitNum,
        limit: limitNum,
    });

    if (users.length === 0) {
        return {
            users: [],
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: 0,
                totalPages: 0,
                hasMore: false,
                nextPage: null,
                prevPage: null,
            },
        };
    }

    const totalUsers = await countUsersByUsername({ regex: regexQuery, excludedUserId });
    const totalPages = Math.ceil(totalUsers / limitNum);

    return {
        users,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalUsers,
            totalPages,
        }),
    };
};
