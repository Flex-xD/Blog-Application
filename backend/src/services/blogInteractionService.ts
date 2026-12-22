import mongoose, { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import {
    addLike,
    blogExists,
    findBlogDocumentById,
    findLikedBlog,
    pushComment,
    removeLike,
} from "../repositories/blogRepository";
import { findUserById, saveUserDocument } from "../repositories/userRepository";
import type { TUserComment } from "../models/blogModel";

type UserId = string | Types.ObjectId;

/**
 * Blog save, like and comment rules, with persistence delegated to the
 * repositories.
 *
 * Everything here either returns the data the controller should send or throws
 * an `AppError`; no Express types, so the same function can be called from a
 * test or another service.
 */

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

    if (user.saves.some((id) => id.toString() === blogId)) {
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

    if (!user.saves.some((id) => id.toString() === blogId)) {
        throw AppError.conflict("Blog is not saved by this user");
    }

    user.saves = user.saves.filter((id) => id.toString() !== blogId);
    await saveUserDocument(user);

    return {
        blogId,
        unsavedAt: new Date().toISOString(),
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
