import { StatusCodes } from "http-status-codes";
import type { IAuthRequest } from "../middleware/authMiddleware";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";
import {
    followUser,
    getMyProfile,
    getPublicProfile,
    unfollowUser,
} from "../services/userService";

export const getUserInfo = asyncHandler<IAuthRequest>(async (req, res) => {
    const data = await getMyProfile(req.userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User data fetched successfully !",
        data,
    });
});

export const getUserById = asyncHandler<IAuthRequest>(async (req, res) => {
    const data = await getPublicProfile(req.params.userId);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User fetched successfully !",
        data,
    });
});

export const followOtherUsers = asyncHandler<IAuthRequest>(async (req, res) => {
    await followUser({
        userId: req.userId,
        targetUserId: String(req.params.userToFollowId),
    });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User followed successfully!",
    });
});

export const unfollowOtherUsers = asyncHandler<IAuthRequest>(async (req, res) => {
    await unfollowUser({
        userId: req.userId,
        targetUserId: String(req.params.userToUnfollowId),
    });

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "User unfollowed successfully!",
    });
});
