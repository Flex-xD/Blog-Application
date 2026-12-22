import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";
import {
    countBlogCardsByAuthors,
    countSearchBlogCards,
    findBlogCardsByAuthors,
    findRandomFeedBlogCards,
    findSearchBlogCards,
} from "../repositories/blogRepository";
import { findUserFollowing } from "../repositories/userRepository";

type UserId = string | Types.ObjectId;

/**
 * Blog feed, following and search rules, with persistence delegated to the
 * repositories.
 *
 * Everything here either returns the data the controller should send or throws
 * an `AppError`; no Express types, so the same function can be called from a
 * test or another service.
 */

export const getFeed = async ({
    userId,
    page,
    limit,
}: {
    userId: UserId;
    page?: string;
    limit?: string;
}) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit });

    const followingIds = [
        ...user.following.map((id) => new Types.ObjectId(id)),
        new Types.ObjectId(userId),
    ];
    const followLimit = Math.ceil(limitNum * 0.3);

    const followBlogs = await findBlogCardsByAuthors({
        authorIds: followingIds,
        skip: (pageNum - 1) * followLimit,
        limit: followLimit,
    });

    const neededRandom = limitNum - followBlogs.length;
    const randomBlogs =
        neededRandom > 0
            ? await findRandomFeedBlogCards({ excludedAuthorIds: followingIds, size: neededRandom })
            : [];

    const blogs = [...followBlogs, ...randomBlogs].sort(() => Math.random() - 0.5);

    const totalFollowBlogs = await countBlogCardsByAuthors({ authorIds: followingIds });
    const totalPages = Math.max(1, Math.ceil(totalFollowBlogs / limitNum));

    return {
        blogs,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalFollowBlogs,
            totalPages,
        }),
    };
};

export const searchBlogs = async ({
    userId,
    query,
    page,
    limit,
}: {
    userId: UserId;
    query?: string;
    page?: string;
    limit?: string;
}) => {
    if (!query || query.trim() === "") {
        throw AppError.badRequest("Search query is required");
    }

    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit }, { strict: true });

    const following: Types.ObjectId[] = [
        ...user.following,
        new Types.ObjectId(userId),
    ];

    const escapedQuery = query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
    const regexQuery = new RegExp(`\\b${escapedQuery}\\b`, "i");

    const [blogs, totalBlogs] = await Promise.all([
        findSearchBlogCards({
            followingIds: following,
            regex: regexQuery,
            skip: (pageNum - 1) * limitNum,
            limit: limitNum,
        }),
        countSearchBlogCards(regexQuery),
    ]);

    if (blogs.length === 0) {
        return {
            blogs: [],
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

    return {
        blogs,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalBlogs,
            totalPages: Math.ceil(totalBlogs / limitNum),
        }),
    };
};

export const getFollowingBlogs = async ({
    userId,
    page,
    limit,
}: {
    userId: UserId;
    page?: string;
    limit?: string;
}) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit }, { strict: true });

    const following: Types.ObjectId[] = [...user.following];

    const followBlogs = await findBlogCardsByAuthors({
        authorIds: following,
        skip: (pageNum - 1) * limitNum,
        limit: limitNum,
        nullImageFallback: true,
    });

    const totalFollowBlogs = await countBlogCardsByAuthors({ authorIds: following });
    const totalPages = Math.ceil(totalFollowBlogs / limitNum);

    return {
        blogs: followBlogs,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalFollowBlogs,
            totalPages,
        }),
    };
};
