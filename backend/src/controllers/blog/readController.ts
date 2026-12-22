import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../../middleware/authMiddleware";
import { AppError } from "../../lib/AppError";
import { asyncHandler } from "../../lib/asyncHandler";
import { sendSuccess } from "../../lib/response";
import {
    getSingleBlog,
    getUserBlogs as getUserBlogsService,
    getUserSavedBlogs as getUserSavedBlogsService,
} from "../../services/blogReadService";

export const getUserBlogs = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized !");
    }

    const blogs = await getUserBlogsService(userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User Blogs found !",
        data: blogs,
    });
});

export const getUserSavedBlogs = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized !");
    }

    const savedBlogs = await getUserSavedBlogsService(userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: savedBlogs.length ? "User Blogs found !" : "You haven't saved any blogs yet !",
        data: savedBlogs,
    });
});

export const getSingleBlogController = asyncHandler(async (req, res) => {
    const blog = await getSingleBlog(String(req.params.blogId));

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Post fetched successfully",
        data: blog,
    });
});
