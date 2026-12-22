import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../../middleware/authMiddleware";
import { AppError } from "../../lib/AppError";
import { asyncHandler } from "../../lib/asyncHandler";
import { sendSuccess } from "../../lib/response";
import { createBlog, deleteUserBlog as deleteUserBlogService } from "../../services/blogWriteService";

export const createBlogController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized !");
    }

    const { title, body } = req.body as { title?: string; body?: string };

    const blog = await createBlog({ userId, title, body, file: req.file });

    return sendSuccess(res, {
        statusCode: StatusCodes.CREATED,
        msg: "Blog successfully created !",
        data: blog,
    });
});

export const deleteUserBlog = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    await deleteUserBlogService({ userId, blogId: String(req.params.blogId) });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog deleted successfully",
    });
});
