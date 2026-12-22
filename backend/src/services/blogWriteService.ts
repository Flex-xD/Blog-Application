import mongoose, { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../lib/cloudinary";
import {
    deleteBlogById,
    findBlogDocumentById,
    saveNewBlog,
} from "../repositories/blogRepository";
import {
    findUserById,
    findUserWithBlogs,
    saveUserDocument,
} from "../repositories/userRepository";
import type { IImageInfo } from "../models/blogModel";

type UserId = string | Types.ObjectId;

/**
 * Blog create and delete rules, with persistence delegated to the repositories.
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
