import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";
import {
    countAllBlogs,
    findBlogById,
    findFeaturedBlogCards,
    findPopularBlogCards,
} from "../repositories/blogRepository";
import { findUserWithBlogs, findUserWithSaves } from "../repositories/userRepository";

type UserId = string | Types.ObjectId;

/**
 * Blog read rules for single posts, user lists, featured and popular blogs.
 *
 * Everything here either returns the data the controller should send or throws
 * an `AppError`; no Express types, so the same function can be called from a
 * test or another service.
 */

export const getUserBlogs = async (userId: UserId) => {
    const user = await findUserWithBlogs(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }
    return user.userBlogs;
};

export const getUserSavedBlogs = async (userId: UserId) => {
    const user = await findUserWithSaves(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }
    return user.saves;
};

export const getPopularBlogs = async ({ page, limit }: { page?: string; limit?: string }) => {
    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit }, { strict: true });

    const blogs = await findPopularBlogCards({
        skip: (pageNum - 1) * limitNum,
        limit: limitNum,
    });

    const totalBlogs = await countAllBlogs();
    const totalPages = Math.ceil(totalBlogs / limitNum);

    return {
        blogs,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalBlogs,
            totalPages,
        }),
    };
};

export const getFeaturedBlogs = async (limit?: string) => {
    const limitNum = parseInt(limit ?? "3", 10);

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 6) {
        throw AppError.badRequest("Invalid limit parameter");
    }

    return findFeaturedBlogCards(limitNum);
};

export const getSingleBlog = async (blogId: string) => {
    if (!Types.ObjectId.isValid(blogId)) {
        throw AppError.badRequest("Invalid post id");
    }

    const blog = await findBlogById(blogId);

    if (!blog) {
        throw AppError.notFound("Post not found");
    }

    return blog;
};
