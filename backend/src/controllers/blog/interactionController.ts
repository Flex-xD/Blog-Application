import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../../middleware/authMiddleware";
import { AppError } from "../../lib/AppError";
import { asyncHandler } from "../../lib/asyncHandler";
import { sendSuccess } from "../../lib/response";
import {
    commentOnBlog as commentOnBlogService,
    likeBlog,
    saveBlog as saveBlogService,
    unlikeBlog as unlikeBlogService,
    unsaveBlog as unsaveBlogService,
} from "../../services/blogInteractionService";

export const likeOnBlog = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const data = await likeBlog({ userId, blogId: String(req.params.blogToBeLikedId) });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog liked successfully",
        data,
    });
});

export const unlikeBlog = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const data = await unlikeBlogService({ userId, blogId: String(req.params.blogToUnlikeId) });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog unliked successfully!",
        data,
    });
});

export const commentOnBlog = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const { commentBody } = req.body as { commentBody?: string };
    const comment = await commentOnBlogService({
        userId,
        blogId: String(req.params.blogId),
        commentBody,
    });

    return sendSuccess(res, {
        statusCode: StatusCodes.CREATED,
        msg: "Comment posted successfully !",
        data: comment,
    });
});

export const saveBlog = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const data = await saveBlogService({ userId, blogId: String(req.params.blogId) });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog saved successfully",
        data,
    });
});

export const unsaveBlogController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const data = await unsaveBlogService({ userId, blogId: String(req.params.blogId) });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog unsaved successfully",
        data,
    });
});
