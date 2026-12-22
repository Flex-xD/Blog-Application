import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../middleware/authMiddleware";
import { AppError } from "../lib/AppError";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";
import { getFollowSuggestions, getPopularUserSuggestions } from "../services/socialFollowService";
import { updateProfilePicture as updateProfilePictureService } from "../services/socialProfileService";
import { getTrendingTopics } from "../services/socialTrendingService";
import { searchUsers } from "../services/socialSearchService";

export const followSuggestionForUser = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const suggestedUsers = await getFollowSuggestions(userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Suggested Users fetched !",
        data: suggestedUsers,
    });
});

export const followPopularUsersSuggestion = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const suggestedUsers = await getPopularUserSuggestions(userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Popular Users fetched !",
        data: suggestedUsers,
    });
});

export const updateProfilePicture = asyncHandler<IAuthRequest>(async (req, res) => {
    const data = await updateProfilePictureService({ userId: req.userId, file: req.file });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Profile picture updated successfully",
        data,
    });
});

export const llmTrendingTopics = asyncHandler<IAuthRequest>(async (_req, res) => {
    const trendingTopics = await getTrendingTopics();

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Trending topics fetched successfully",
        data: trendingTopics,
    });
});

export const searchUsersController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { query, page, limit } = req.query as {
        query?: string;
        page?: string;
        limit?: string;
    };

    const data = await searchUsers({ userId: req.userId, query, page, limit });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: data.users.length === 0 ? "No users found" : "Search results fetched successfully",
        data,
    });
});
