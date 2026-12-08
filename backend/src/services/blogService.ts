import mongoose, { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../lib/cloudinary";
import {
    addLike,
    blogExists,
    countAllBlogs,
    countBlogCardsByAuthors,
    deleteBlogById,
    findBlogById,
    findBlogCardsByAuthors,
    findBlogDocumentById,
    findFeaturedBlogCards,
    findLikedBlog,
    findPopularBlogCards,
    findRandomFeedBlogCards,
    findRandomSearchBlogCards,
    pushComment,
    removeLike,
    saveNewBlog,
} from "../repositories/blogRepository";
import {
    findUserById,
    findUserFollowing,
    findUserWithBlogs,
    findUserWithSaves,
    saveUserDocument,
} from "../repositories/userRepository";
import type { IImageInfo, TUserComment } from "../models/blogModel";

type UserId = string | Types.ObjectId;

/**
 * Blog rules, with persistence delegated to the repositories.
 *
 * Everything here either returns the data the controller should send or throws
 * an `AppError`; no Express types and no HTTP statuses beyond the error's own,
 * so the same function can be called from a test or another service.
 */

export const createBlog = async ({
    userId,
    title,
    body,
    file,
}: {
    userId: UserId;
    title?: string;
    body?: string;
    file?: Express.Multer.File;
}) => {
    if (!title || !body) {
        throw AppError.badRequest("Title and Body are required !");
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    let uploadedPublicId: string | null = null;

    try {
        const user = await findUserById(userId, session, "-password");
        if (!user) {
            throw AppError.notFound("User not found");
        }

        let imageInfo: IImageInfo | undefined;

        if (file?.buffer) {
            const { secure_url, public_id, width, height, format } = await uploadBufferToCloudinary(
                file.buffer,
                file.originalname
            );
            uploadedPublicId = public_id;
            imageInfo = {
                url: secure_url,
                publicId: public_id,
                width,
                height,
                format,
            };
        }

        const userBlog = await saveNewBlog(
            {
                title,
                image: imageInfo ? imageInfo : undefined,
                body,
                authorDetails: {
                    username: user.username,
                    _id: user._id,
                    profilePicture: user.profilePicture?.url,
                },
            },
            session
        );

        user.userBlogs.push(userBlog._id);
        await user.save({ session });
        await session.commitTransaction();
        console.log("Blog created successfully ! : ", userBlog);
        return userBlog;
    } catch (error) {
        await session.abortTransaction();
        // The row was rolled back, so the upload it points at must go too.
        if (uploadedPublicId) {
            await destroyCloudinaryImage(uploadedPublicId);
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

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

export const deleteUserBlog = async ({ userId, blogId }: { userId: UserId; blogId: string }) => {
    const user = await findUserWithBlogs(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const ownsBlog = user.userBlogs.some((blog) => blog._id.toString() === blogId);
    if (!ownsBlog) {
        throw AppError.forbidden("You are not authorized to delete this blog");
    }

    const blog = await findBlogDocumentById(blogId);
    if (!blog) {
        throw AppError.notFound("Blog not found");
    }

    if (blog.image?.publicId) {
        await destroyCloudinaryImage(blog.image.publicId);
    }

    await deleteBlogById(blogId);

    user.userBlogs = user.userBlogs.filter((owned) => owned._id.toString() !== blogId);
    await saveUserDocument(user);
};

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

export const saveBlog = async ({ userId, blogId }: { userId: UserId; blogId: string }) => {
    if (!Types.ObjectId.isValid(blogId)) {
        throw AppError.badRequest("Invalid blog ID");
    }

    const user = await findUserById(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const blog = await findBlogDocumentById(blogId);
    if (!blog) {
        throw AppError.notFound("Blog not found");
    }

    if (user.saves.includes(new Types.ObjectId(blogId))) {
        throw AppError.conflict("Blog already saved");
    }

    user.saves.push(new Types.ObjectId(blogId));
    await saveUserDocument(user);

    return {
        blogId,
        savedAt: new Date(),
    };
};

export const unsaveBlog = async ({ userId, blogId }: { userId: UserId; blogId: string }) => {
    if (!Types.ObjectId.isValid(blogId)) {
        throw AppError.badRequest("Invalid blog ID");
    }

    const user = await findUserById(userId);
    if (!user) {
        throw AppError.notFound("User not found");
    }

    const blog = await findBlogDocumentById(blogId);
    if (!blog) {
        throw AppError.notFound("Blog not found");
    }

    if (!user.saves.includes(new Types.ObjectId(blogId))) {
        throw AppError.conflict("Blog is not saved by this user");
    }

    user.saves = user.saves.filter((id) => id.toString() !== blogId);
    await saveUserDocument(user);

    return {
        blogId,
        unsavedAt: new Date().toISOString(),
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

    const followLimit = Math.ceil(limitNum * 0.3);
    const randomLimit = limitNum - followLimit;
    const following: Types.ObjectId[] = [
        ...user.following,
        new Types.ObjectId(userId),
    ];

    const escapedQuery = query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
    const regexQuery = new RegExp(`\\b${escapedQuery}\\b`, "i");

    const followBlogs = await findBlogCardsByAuthors({
        authorIds: following,
        skip: (pageNum - 1) * followLimit,
        limit: followLimit,
        regex: regexQuery,
    });

    let randomBlogs: Awaited<ReturnType<typeof findRandomSearchBlogCards>> = [];
    if (pageNum === 1 || followBlogs.length < followLimit) {
        const actualRandomLimit = pageNum === 1 ? randomLimit : Math.max(0, limitNum - followBlogs.length);

        if (actualRandomLimit > 0) {
            randomBlogs = await findRandomSearchBlogCards({
                excludedAuthorIds: following,
                skip: (pageNum - 1) * actualRandomLimit,
                limit: actualRandomLimit,
                regex: regexQuery,
            });
        }
    }

    const blogs = [...followBlogs, ...randomBlogs];

    const totalFollowBlogs = await countBlogCardsByAuthors({
        authorIds: following,
        regex: regexQuery,
    });

    // Counted in "follow" slices on purpose: this is the number the search page
    // has always paged against, so it is kept as-is.
    const totalPages = Math.ceil(totalFollowBlogs / followLimit);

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
            total: totalFollowBlogs,
            totalPages,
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

export const likeBlog = async ({ userId, blogId }: { userId: UserId; blogId: string }) => {
    if (!Types.ObjectId.isValid(blogId)) {
        throw AppError.badRequest("Blog ID is not valid !");
    }

    const updatedBlog = await addLike(blogId, userId);

    if (!updatedBlog) {
        throw AppError.notFound("Blog not found !");
    }

    return { likesCount: updatedBlog.likes.length };
};

export const unlikeBlog = async ({ userId, blogId }: { userId: UserId; blogId: string }) => {
    // Checked here rather than left to the driver: a malformed id would otherwise
    // only fail once a query touches it, as a CastError with a driver message.
    if (!Types.ObjectId.isValid(blogId)) {
        throw AppError.badRequest("Blog ID is not valid !");
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const blog = await findLikedBlog(blogId, userId, session);

        if (!blog) {
            const exists = await blogExists(blogId);
            if (!exists) {
                throw AppError.notFound("Blog does not exist!");
            }

            throw AppError.conflict("Blog already unliked");
        }

        const updatedBlog = await removeLike(blogId, userId, session);
        await session.commitTransaction();

        return { likesCount: updatedBlog?.likes.length };
    } catch (error) {
        // Abort may itself fail (for example after a failed commit); the error
        // that got us here is the one worth reporting.
        await session.abortTransaction().catch(() => undefined);
        throw error;
    } finally {
        // Runs on the early returns too, so a 404/409 no longer leaves the
        // transaction and its session open.
        await session.endSession();
    }
};

export const commentOnBlog = async ({
    userId,
    blogId,
    commentBody,
}: {
    userId: UserId;
    blogId: string;
    commentBody?: string;
}) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const user = await findUserById(userId, session);
        if (!user) {
            throw AppError.notFound("User not found !");
        }

        const userComment: TUserComment = {
            commentAuthor: {
                _id: new Types.ObjectId(userId),
                profilePicture: user.profilePicture?.url ? user.profilePicture.url : "",
                username: user.username,
            },
            body: commentBody as string,
            date: new Date(),
        };

        const blog = await pushComment(blogId, userComment, session);
        if (!blog) {
            throw AppError.notFound("Blog not found !");
        }

        await session.commitTransaction();
        return userComment;
    } catch (error) {
        await session.abortTransaction().catch(() => undefined);
        throw error;
    } finally {
        await session.endSession();
    }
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
