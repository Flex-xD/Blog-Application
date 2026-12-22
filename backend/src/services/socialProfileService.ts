import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../lib/cloudinary";
import { logger } from "../utils";
import type { IImageInfo } from "../models/blogModel";
import { findUserById, saveUserDocument } from "../repositories/userRepository";

type UserId = string | Types.ObjectId;

/**
 * Profile picture rules, with persistence delegated to the repositories.
 */

export const updateProfilePicture = async ({
    userId,
    file,
}: {
    userId?: UserId;
    file?: Express.Multer.File;
}) => {
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const user = await findUserById(userId, undefined, "-password");
    if (!user) {
        throw AppError.notFound("User not found");
    }

    let uploadedPublicId: null | string = null;
    let imageInfo: IImageInfo | undefined;

    try {
        if (file?.buffer) {
            // The old picture is removed only when the new upload starts, so a
            // failed upload does not leave the profile without an image.
            if (user.profilePicture?.publicId) {
                await destroyCloudinaryImage(user.profilePicture.publicId);
            }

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

            user.profilePicture = imageInfo;
            await saveUserDocument(user);
        }
    } catch (error) {
        // Clean up the upload that did not make it into the profile.
        if (uploadedPublicId) {
            await destroyCloudinaryImage(uploadedPublicId);
        }
        throw error;
    }

    logger.debug("Profile picture updated successfully", { imageInfo });

    return { profilePicture: imageInfo };
};
