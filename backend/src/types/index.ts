import type { Types } from "mongoose";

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
export interface IBlogWithAuthor {
    _id: Types.ObjectId;
    title: string;
    image: string;
    body: string;
    createdAt: Date;
    likes: any[];
    comments: any[];
    authorDetails: {
        _id: Types.ObjectId;
        username: string;
        profilePicture?: string;
    };
}
