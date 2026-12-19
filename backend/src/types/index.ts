import type { Types } from "mongoose";
import type { TUserComment } from "../models/blogModel";

export type authControllerType = {
    email?: string,
    username?: string,
    password: string
}

export interface IFeedQuery {
    page?: string;
    limit?: string;
}

/**
 * The shape list endpoints return: a blog card with just the author fields the
 * feed renders, produced by the shared aggregation projections.
 */
/**
 * The user fields suggestion and search endpoints return, produced by the
 * shared aggregation projection in the social repository.
 */
export interface IUserSuggestion {
    _id: Types.ObjectId;
    username: string;
    bio?: string;
    profilePicture?: {
        url: string;
        publicId: string;
        width?: number;
        height?: number;
        format?: string;
    };
    followers: Types.ObjectId[];
    following: Types.ObjectId[];
    userBlogs?: Types.ObjectId[];
}

export interface IBlogWithAuthor {
    _id: Types.ObjectId;
    title: string;
    image: string;
    body: string;
    createdAt: Date;
    likes: Types.ObjectId[];
    comments: TUserComment[];
    authorDetails: {
        _id: Types.ObjectId;
        username: string;
        profilePicture?: string;
    };
}
