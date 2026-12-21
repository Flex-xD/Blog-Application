import { ClientSession, PipelineStage, Types } from "mongoose";
import Blog, { IBlog, TUserComment } from "../models/blogModel";
import type { IBlogWithAuthor } from "../types";

/** Weights behind the "popular" and "featured" ordering. */
export const POPULARITY_WEIGHTS = {
    likes: 1,
    comments: 1.5,
};

/**
 * The blog-card fields every list endpoint projects.
 *
 * Aggregations bypass the schema, so without this each pipeline would carry its
 * own copy of the field list and the feed, search, following and popular
 * responses could drift apart.
 */
export const BLOG_CARD_PROJECTION: PipelineStage.Project["$project"] = {
    title: 1,
    image: 1,
    body: 1,
    createdAt: 1,
    likes: 1,
    comments: 1,
    "authorDetails._id": 1,
    "authorDetails.username": 1,
    "authorDetails.profilePicture": 1,
};

const buildAuthorMatch = ({
    authorIds,
    regex,
}: {
    authorIds: Types.ObjectId[];
    regex?: RegExp;
}): PipelineStage.Match["$match"] => {
    const match: PipelineStage.Match["$match"] = {
        "authorDetails._id": { $in: authorIds },
        createdAt: { $lte: new Date() },
    };

    if (regex) {
        match.$or = [
            { title: { $regex: regex } },
            { body: { $regex: regex } },
        ];
    }

    return match;
};

export const findBlogCardsByAuthors = async ({
    authorIds,
    skip,
    limit,
    regex,
    nullImageFallback = false,
}: {
    authorIds: Types.ObjectId[];
    skip: number;
    limit: number;
    regex?: RegExp;
    nullImageFallback?: boolean;
}): Promise<IBlogWithAuthor[]> => {
    const project = nullImageFallback
        ? { ...BLOG_CARD_PROJECTION, image: { $ifNull: ["$image", null] } }
        : BLOG_CARD_PROJECTION;

    const pipeline: PipelineStage[] = [
        { $match: buildAuthorMatch({ authorIds, regex }) },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: project },
    ];

    return Blog.aggregate<IBlogWithAuthor>(pipeline);
};

export const countBlogCardsByAuthors = async ({
    authorIds,
    regex,
}: {
    authorIds: Types.ObjectId[];
    regex?: RegExp;
}): Promise<number> => Blog.countDocuments(buildAuthorMatch({ authorIds, regex }));

/** Random discovery slice used to top the feed up to a full page. */
export const findRandomFeedBlogCards = async ({
    excludedAuthorIds,
    size,
}: {
    excludedAuthorIds: Types.ObjectId[];
    size: number;
}): Promise<IBlogWithAuthor[]> => {
    const pipeline: PipelineStage[] = [
        {
            $match: {
                "authorDetails._id": { $nin: excludedAuthorIds },
                createdAt: { $lte: new Date() },
            },
        },
        { $sample: { size } },
        { $project: BLOG_CARD_PROJECTION },
    ];

    return Blog.aggregate<IBlogWithAuthor>(pipeline);
};

const buildSearchMatch = (regex: RegExp): PipelineStage.Match["$match"] => ({
    createdAt: { $lte: new Date() },
    $or: [
        { title: { $regex: regex } },
        { body: { $regex: regex } },
    ],
});

/** Search results across all authors: title matches first, then followed authors. */
export const findSearchBlogCards = async ({
    followingIds,
    regex,
    skip,
    limit,
}: {
    followingIds: Types.ObjectId[];
    regex: RegExp;
    skip: number;
    limit: number;
}): Promise<IBlogWithAuthor[]> => {
    const pipeline: PipelineStage[] = [
        { $match: buildSearchMatch(regex) },
        {
            $addFields: {
                titleMatch: { $regexMatch: { input: "$title", regex } },
                isFollowing: { $in: ["$authorDetails._id", followingIds] },
            },
        },
        { $sort: { titleMatch: -1, isFollowing: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: BLOG_CARD_PROJECTION },
    ];

    return Blog.aggregate<IBlogWithAuthor>(pipeline);
};

export const countSearchBlogCards = async (regex: RegExp): Promise<number> =>
    Blog.countDocuments(buildSearchMatch(regex));

export const findPopularBlogCards = async ({
    skip,
    limit,
}: {
    skip: number;
    limit: number;
}): Promise<IBlogWithAuthor[]> => {
    const pipeline: PipelineStage[] = [
        {
            $addFields: {
                likesCount: { $size: "$likes" },
                commentsCount: { $size: "$comments" },
            },
        },
        {
            $addFields: {
                popularityScore: {
                    $add: [
                        { $multiply: ["$likesCount", POPULARITY_WEIGHTS.likes] },
                        { $multiply: ["$commentsCount", POPULARITY_WEIGHTS.comments] },
                    ],
                },
            },
        },
        { $sort: { popularityScore: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        {
            $project: {
                title: 1,
                body: 1,
                image: { $ifNull: ["$image", { url: null, format: null, width: null, height: null }] },
                createdAt: 1,
                likes: 1,
                comments: 1,
                popularityScore: 1,
                "authorDetails._id": 1,
                "authorDetails.username": 1,
                "authorDetails.profilePicture": 1,
            },
        },
    ];

    return Blog.aggregate<IBlogWithAuthor>(pipeline);
};

export const countAllBlogs = async (): Promise<number> => Blog.countDocuments();

export const findFeaturedBlogCards = async (limit: number) => {
    const pipeline: PipelineStage[] = [
        {
            $addFields: {
                likesCount: {
                    $size: { $ifNull: ["$likes", []] },
                },
                commentsCount: {
                    $size: { $ifNull: ["$comments", []] },
                },
            },
        },
        {
            $addFields: {
                popularityScore: {
                    $add: [
                        { $multiply: ["$likesCount", POPULARITY_WEIGHTS.likes] },
                        { $multiply: ["$commentsCount", POPULARITY_WEIGHTS.comments] },
                    ],
                },
            },
        },
        {
            $sort: {
                popularityScore: -1,
                createdAt: -1,
            },
        },
        {
            $limit: limit,
        },
        {
            $project: {
                title: 1,
                body: 1,
                image: {
                    $ifNull: ["$image", { url: null }],
                },
                createdAt: 1,
                likesCount: 1,
                commentsCount: 1,
                "authorDetails._id": 1,
                "authorDetails.username": 1,
                "authorDetails.profilePicture": 1,
            },
        },
    ];

    return Blog.aggregate(pipeline);
};

export const findBlogById = async (blogId: string) =>
    Blog.findById(blogId).lean();

export const findBlogDocumentById = async (
    blogId: string,
    session?: ClientSession
): Promise<IBlog | null> => {
    const query = Blog.findById(blogId);
    return session ? query.session(session) : query;
};

export const blogExists = async (blogId: string): Promise<boolean> =>
    (await Blog.exists({ _id: blogId })) !== null;

export const findLikedBlog = async (
    blogId: string,
    userId: string | Types.ObjectId,
    session: ClientSession
): Promise<IBlog | null> =>
    Blog.findOne({ _id: blogId, likes: userId }).session(session);

export const addLike = async (blogId: string, userId: string | Types.ObjectId): Promise<IBlog | null> =>
    // $addToSet keeps a repeated like idempotent instead of duplicating the entry
    Blog.findByIdAndUpdate(
        blogId,
        { $addToSet: { likes: new Types.ObjectId(userId) } },
        { new: true, runValidators: true }
    );

export const removeLike = async (
    blogId: string,
    userId: string | Types.ObjectId,
    session: ClientSession
): Promise<IBlog | null> =>
    Blog.findByIdAndUpdate(
        blogId,
        { $pull: { likes: new Types.ObjectId(userId) } },
        { new: true, runValidators: true, session }
    );

export const pushComment = async (
    blogId: string,
    comment: TUserComment,
    session: ClientSession
): Promise<IBlog | null> =>
    Blog.findByIdAndUpdate(
        blogId,
        { $push: { comments: comment } },
        { new: true, session }
    );

export const deleteBlogById = async (blogId: string): Promise<IBlog | null> =>
    Blog.findByIdAndDelete(blogId);

export const saveNewBlog = async (
    blog: Partial<IBlog>,
    session: ClientSession
): Promise<IBlog> => {
    const document = new Blog(blog);
    await document.save({ session });
    return document;
};
