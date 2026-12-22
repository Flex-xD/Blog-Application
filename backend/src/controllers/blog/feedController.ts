import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../../middleware/authMiddleware";
import { AppError } from "../../lib/AppError";
import { asyncHandler } from "../../lib/asyncHandler";
import { sendSuccess } from "../../lib/response";
import {
    getFeed,
    getFollowingBlogs,
    searchBlogs,
} from "../../services/blogFeedService";
import {
    getPopularBlogs,
    getFeaturedBlogs as getFeaturedBlogsService,
} from "../../services/blogReadService";
import type { IFeedQuery } from "../../types";

export const getFeedController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const { page, limit } = req.query as IFeedQuery;
    const data = await getFeed({ userId, page, limit });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Feed fetched successfully",
        data,
    });
});

export const userFollowingBlogsController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const { page, limit } = req.query as IFeedQuery;
    const data = await getFollowingBlogs({ userId, page, limit });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Following blogs fetched successfully",
        data,
    });
});

export const searchBlogsController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const { query, page, limit } = req.query as IFeedQuery & { query?: string };
    const data = await searchBlogs({ userId, query, page, limit });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: data.blogs.length ? "Search results fetched successfully" : "No blogs found",
        data,
    });
});

export const getPopularBlogsController = asyncHandler<IAuthRequest>(async (_req, res) => {
    const { page, limit } = _req.query as IFeedQuery;
    const data = await getPopularBlogs({ page, limit });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Popular blogs fetched successfully",
        data,
    });
});

export const getFeaturedBlogs = asyncHandler(async (req, res) => {
    const { limit } = req.query as { limit?: string };
    const blogs = await getFeaturedBlogsService(limit);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Featured blogs fetched successfully",
        data: { blogs },
    });
});
