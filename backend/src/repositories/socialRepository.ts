import { Types, type PipelineStage } from "mongoose";
import User from "../models/userModel";
import type { IUserSuggestion } from "../types";

/**
 * The public profile fields suggestion and search results return.
 *
 * Aggregations bypass the schema, so without this projection each pipeline
 * would send the password hash and the email along with the profile.
 */
export const PUBLIC_USER_PROJECTION: PipelineStage.Project["$project"] = {
    username: 1,
    bio: 1,
    profilePicture: 1,
    followers: 1,
    following: 1,
};

/** People followed by the people the user follows, minus those already followed. */
export const findMutualFollowSuggestions = async ({
    userId,
    excludedUserIds,
    limit,
}: {
    userId: Types.ObjectId;
    excludedUserIds: Types.ObjectId[];
    limit: number;
}): Promise<IUserSuggestion[]> => {
    const pipeline: PipelineStage[] = [
        { $match: { _id: userId } },
        {
            $lookup: {
                from: "users",
                localField: "following",
                foreignField: "_id",
                as: "followingUsers",
            },
        },
        { $unwind: "$followingUsers" },
        {
            $lookup: {
                from: "users",
                localField: "followingUsers.following",
                foreignField: "_id",
                as: "secondDegreeConnections",
            },
        },
        { $unwind: "$secondDegreeConnections" },
        {
            $match: {
                "secondDegreeConnections._id": { $nin: excludedUserIds },
            },
        },
        // Two people you follow can both follow the same user, which puts that
        // user in the pipeline more than once. Group by id to keep one entry.
        {
            $group: {
                _id: "$secondDegreeConnections._id",
                connection: { $first: "$secondDegreeConnections" },
            },
        },
        { $limit: limit },
        // Lift the second-degree connection to the root, so the projection
        // returns that user and not the current user.
        { $replaceRoot: { newRoot: "$connection" } },
        { $project: PUBLIC_USER_PROJECTION },
    ];

    return User.aggregate<IUserSuggestion>(pipeline);
};

/** Random people the user does not follow. */
export const findRandomFollowSuggestions = async ({
    excludedUserIds,
    size,
}: {
    excludedUserIds: Types.ObjectId[];
    size: number;
}): Promise<IUserSuggestion[]> => {
    const pipeline: PipelineStage[] = [
        { $match: { _id: { $nin: excludedUserIds } } },
        { $sample: { size } },
        { $project: PUBLIC_USER_PROJECTION },
    ];

    return User.aggregate<IUserSuggestion>(pipeline);
};

/** People the user does not follow, most followers first. */
export const findPopularUsers = async ({
    excludedUserIds,
    limit,
}: {
    excludedUserIds: Types.ObjectId[];
    limit: number;
}): Promise<IUserSuggestion[]> => {
    const pipeline: PipelineStage[] = [
        { $match: { _id: { $nin: excludedUserIds } } },
        { $addFields: { followersCount: { $size: { $ifNull: ["$followers", []] } } } },
        { $sort: { followersCount: -1, createdAt: -1 } },
        { $limit: limit },
        { $project: PUBLIC_USER_PROJECTION },
    ];

    return User.aggregate<IUserSuggestion>(pipeline);
};

export const findUsersByUsername = async ({
    regex,
    excludedUserId,
    skip,
    limit,
}: {
    regex: RegExp;
    excludedUserId: Types.ObjectId;
    skip: number;
    limit: number;
}): Promise<IUserSuggestion[]> => {
    const pipeline: PipelineStage[] = [
        { $match: { username: { $regex: regex }, _id: { $ne: excludedUserId } } },
        { $skip: skip },
        { $limit: limit },
        { $project: { ...PUBLIC_USER_PROJECTION, userBlogs: 1 } },
    ];

    return User.aggregate<IUserSuggestion>(pipeline);
};

export const countUsersByUsername = async ({
    regex,
    excludedUserId,
}: {
    regex: RegExp;
    excludedUserId: Types.ObjectId;
}): Promise<number> =>
    User.countDocuments({ username: { $regex: regex }, _id: { $ne: excludedUserId } });
