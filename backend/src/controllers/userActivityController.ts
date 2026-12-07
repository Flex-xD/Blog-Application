import { StatusCodes } from "http-status-codes";
import { IAuthRequest } from "../middleware/authMiddleware";
import { Request, Response } from "express";
import User, { IUser } from "../models/userModel";
import mongoose from "mongoose";
import { isValidObjectId, logger } from "../utils";
import { AppError } from "../lib/AppError";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";

export const getUserInfo = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;

    const response = await User.findById(userId)
        .select("-password")
        .populate("userBlogs")
        .populate("saves")
        .populate({
            path: "following followers",
            select: "username bio profilePicture"
        }) as IUser;

    if (!response) {
        throw AppError.badRequest("There was an issue fetching user data !");
    }

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User data fetched successfully !",
        data: response
    });
});

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
    const param = req.params.userId;
    const userId = typeof param === "string" ? param : "";

    if (!userId || !isValidObjectId(userId)) {
        throw AppError.badRequest("Invalid user id");
    }

    const user = await User.findById(userId)
        .select("-password -email")
        .populate("userBlogs")
        .populate({
            path: "followers following",
            select: "username bio profilePicture"
        });

    if (!user) {
        throw AppError.notFound("User not found");
    }

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User fetched successfully !",
        data: user
    });
});

async function withTransactionRetry(
    fn: (session: mongoose.ClientSession) => Promise<any>,
    maxRetries = 3
) {
    const session = await mongoose.startSession();

    try {
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                session.startTransaction();
                const result = await fn(session);
                await session.commitTransaction();
                return result;
            } catch (err: any) {
                await session.abortTransaction();

                // Only retry for transient errors
                if (
                    !err.errorLabels?.includes("TransientTransactionError") ||
                    attempt === maxRetries - 1
                ) {
                    throw err;
                }
            }
        }
    } finally {
        await session.endSession();
    }
}

export const followOtherUsers = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    const userToFollowId = String(req.params.userToFollowId);

    if (!userToFollowId || !isValidObjectId(userToFollowId)) {
        throw AppError.notFound("User to follow ID is required!");
    }

    if (userId === userToFollowId) {
        throw AppError.conflict("You cannot follow yourself!");
    }

    // The transaction only mutates; the response is written once it committed,
    // so a rollback can never be followed by a success body.
    await withTransactionRetry(async (session) => {
        const [user, userToFollow] = await Promise.all([
            User.findById(userId).session(session),
            User.findById(userToFollowId).session(session),
        ]);

        if (!user || !userToFollow) {
            throw AppError.notFound("User not found");
        }

        if (user.following.some((id) => id.equals(userToFollow._id))) {
            throw AppError.conflict("Already following this user");
        }

        user.following.push(userToFollow._id as unknown as mongoose.Types.ObjectId);
        userToFollow.followers.push(user._id as unknown as mongoose.Types.ObjectId);

        await Promise.all([user.save({ session }), userToFollow.save({ session })]);

        logger.info(`User ${userId} followed user ${userToFollowId}`);
    });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User followed successfully!",
    });
});

export const unfollowOtherUsers = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    const userToUnfollowId = String(req.params.userToUnfollowId);

    if (!userToUnfollowId || !isValidObjectId(userToUnfollowId)) {
        throw AppError.notFound("User to unfollow ID is required!");
    }

    if (userId === userToUnfollowId) {
        throw AppError.conflict("You cannot unfollow yourself!");
    }

    await withTransactionRetry(async (session) => {
        const [user, userToUnfollow] = await Promise.all([
            User.findById(userId).session(session),
            User.findById(userToUnfollowId).session(session),
        ]);

        if (!user || !userToUnfollow) {
            throw AppError.notFound("User not found");
        }

        if (!user.following.some((id) => id.equals(userToUnfollow._id))) {
            throw AppError.conflict("You are not following this user");
        }

        user.following = user.following.filter((id) => !id.equals(userToUnfollow._id));
        userToUnfollow.followers = userToUnfollow.followers.filter((id) => !id.equals(user._id));

        await Promise.all([user.save({ session }), userToUnfollow.save({ session })]);

        logger.info(`User ${userId} unfollowed user ${userToUnfollowId}`);
    });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User unfollowed successfully!",
    });
});
