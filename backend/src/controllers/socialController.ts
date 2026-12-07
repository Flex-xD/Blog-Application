import { StatusCodes } from "http-status-codes";
import { IAuthRequest } from "../middleware/authMiddleware";
import { Response } from "express";
import User, { IUser } from "../models/userModel";
import mongoose, { Types } from "mongoose";
import { uploadBufferToCloudinary } from "./blogController";
import Blog from "../models/blogModel";
import axios from "axios";
import { logger } from "../utils";
import { AppError } from "../lib/AppError";
import { describeAIError } from "../lib/aiError";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";
import { sendResponse } from "../utils/helperFunction";

export const followSuggestionForUser = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    const user: IUser | null = await User.findById(userId);

        if (!user) {
            return sendResponse(res, {
                statusCode: StatusCodes.NOT_FOUND,
                success: false,
                msg: "User not found !"
            })
        }
        // Raw aggregation output includes the password hash and the email, so
        // only public profile fields are projected out of both pipelines.
        const publicUserProjection = {
            $project: {
                username: 1,
                bio: 1,
                profilePicture: 1,
                followers: 1,
                following: 1,
            },
        };

    const mutualSuggestionAggregationPipeline = [
        {
            $match: { _id: userId }
        },
        {
            $lookup: {
                from: "users",
                localField: "following",
                foreignField: "_id",
                as: "followingUsers"
            }
        },
        { $unwind: "$followingUsers" },
        {
            $lookup: {
                from: "users",
                localField: "followingUsers.following",
                foreignField: "_id",
                as: "secondDegreeConnections"
            }
        },
        { $unwind: "$secondDegreeConnections" },
        {
            $match: {
                "secondDegreeConnections._id": {
                    $nin: [...(user?.following || []), userId]
                }
            }
        },
        { $limit: 5 },
        publicUserProjection,
    ];

    const randomAggregationPipeline = [
        {
            $match: {
                _id: {
                    $ne: new mongoose.Types.ObjectId(userId as string),
                    $nin: [...(user?.following || [])]
                },

            }
        },
        {
            $lookup: {
                from: "blogs",
                localField: "userBlogs",
                foreignField: "_id",
                as: "userBlogs"
            }
        },
        { $sample: { size: 10 } },
        publicUserProjection,
    ]

    const [mutualFollowSuggestions, randomFollowSuggestions] = await Promise.all([
        User.aggregate(mutualSuggestionAggregationPipeline),
        User.aggregate(randomAggregationPipeline)
    ])

    const suggestedUsers = [...mutualFollowSuggestions, ...randomFollowSuggestions];

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Suggested Users fetched !",
        data: suggestedUsers
    });
})

export const followPopularUsersSuggestion = async (req: IAuthRequest, res: Response) => {
}

export const updateProfilePicture = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
        throw AppError.notFound("User not found");
    }

    let uploadedPublicId: null | string = null;
    let imageInfo: {
        url: string;
        publicId: string;
        width?: number;
        height?: number;
        format?: string;
    } | undefined;

    try {
        if (req.file && req.file.buffer) {
            if (user.profilePicture?.publicId) {
                await deleteFromCloudinary(user.profilePicture.publicId);
            }

            const { secure_url, public_id, width, height, format } = await uploadBufferToCloudinary(
                req.file.buffer,
                req.file.originalname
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
            await user.save();
        }
    } catch (error) {
        // Clean up the upload that did not make it into the profile.
        if (uploadedPublicId) {
            await deleteFromCloudinary(uploadedPublicId);
        }
        throw error;
    }

    console.log("Profile picture upated successfully : ", imageInfo);
    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: 'Profile picture updated successfully',
        data: {
            profilePicture: imageInfo,
        },
    });
});

async function deleteFromCloudinary(publicId: string) {
    const cloudinary = require('cloudinary').v2;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
    }

    interface TrendingTopic {
        name: string;
        postCount: number;
    }

    interface OpenRouterResponse {
        choices: Array<{
            message: {
                content: string;
            };
        }>;
    }
}

interface TrendingTopic {
    name: string;
    postCount: number;
}

interface OpenRouterResponse {
    choices: Array<{
        message: {
            content: string;
        };
    }>;
}

export const llmTrendingTopics = asyncHandler<IAuthRequest>(async (req, res) => {
    const blogs = await Blog.find().select("title body").lean();

    if (!blogs?.length) {
        logger.warn("No blogs found for trending topics analysis");
        throw AppError.notFound("No blogs available for analysis");
    }

    // Combine all blog content into one string
    const combinedText = blogs
        .map((blog) => `${blog.title ?? ""} ${blog.body ?? ""}`.trim())
        .filter(Boolean)
        .join("\n\n");

    // Truncate if too long (avoid token limits)
    const maxContentLength = 50000;
    const truncatedText =
        combinedText.length > maxContentLength
            ? combinedText.slice(0, maxContentLength)
            : combinedText;

    // Build prompt for AI
    const prompt = `
      You are an AI assistant tasked with identifying trending topics from blog content.
      Analyze the content below and extract the top 10 trending topics (words or short phrases).
      For each topic, include the approximate number of blogs it appears in.
      Return ONLY a JSON array in this exact format, without markdown or extra text:
      [
        { "name": "topic1", "postCount": 5 },
        { "name": "topic2", "postCount": 4 }
      ]
      Content to analyze:
      ${truncatedText}
    `;

    let response;
    try {
        // Call OpenRouter / OpenAI API
        response = await axios.post<OpenRouterResponse>(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "openai/gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are a helpful assistant." },
                    { role: "user", content: prompt },
                ],
                max_tokens: 500,
                temperature: 0.7,
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json",
                },
                timeout: 15000, // 15 seconds
            }
        );
    } catch (error) {
        logger.error("Error in llmTrendingTopics controller", {
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });

        const statusCode = axios.isAxiosError(error) ? StatusCodes.BAD_GATEWAY : StatusCodes.INTERNAL_SERVER_ERROR;
        throw new AppError(describeAIError(error), statusCode);
    }

    // Ensure valid response
    const aiContent = response.data?.choices?.[0]?.message?.content;
    if (!aiContent) {
        throw new AppError("No content returned from AI service", StatusCodes.INTERNAL_SERVER_ERROR);
    }

    logger.debug("Raw AI response content:", { aiContent });

    // Parse AI response
    let trendingTopics: TrendingTopic[] = [];
    try {
        let cleanContent = aiContent.replace(/```json\n?|```/g, "").trim();
        trendingTopics = JSON.parse(cleanContent);

        if (!Array.isArray(trendingTopics)) {
            throw new Error("Parsed AI response is not an array");
        }
    } catch (parseError) {
        logger.error("Failed to parse AI response", { aiContent, parseError });
        throw new AppError("Failed to parse AI response as JSON", StatusCodes.INTERNAL_SERVER_ERROR);
    }

    // Validate topic objects
    const validTopics = trendingTopics.filter(
        (topic): topic is TrendingTopic =>
            topic &&
            typeof topic.name === "string" &&
            typeof topic.postCount === "number"
    );

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Trending topics fetched successfully",
        data: validTopics,
    });
});

export const searchUsersController = asyncHandler<IAuthRequest>(async (req, res) => {
    const { userId } = req;
    const { query, page = "1", limit = "10" } = req.query as { query?: string; page?: string; limit?: string };

    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    if (!query || query.trim() === "") {
        throw AppError.badRequest("Search query is required");
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    if (isNaN(pageNum) || isNaN(limitNum) || pageNum < 1 || limitNum < 1) {
        throw AppError.badRequest("Invalid pagination parameters");
    }

        // Escape special characters in query for regex
        const escapedQuery = query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
        const regexQuery = new RegExp(escapedQuery, "i"); // Case-insensitive search

        // Username only: matching on email lets anyone probe which addresses are
        // registered, and the address is not returned anyway.
        const userPipeline = [
            {
                $match: {
                    username: { $regex: regexQuery },
                    _id: { $ne: new Types.ObjectId(userId) }, // Exclude current user
                },
            },
            { $skip: (pageNum - 1) * limitNum },
            { $limit: limitNum },
            {
                $project: {
                    username: 1,
                    profilePicture: 1,
                    followers: 1,
                    following: 1,
                    userBlogs: 1,
                },
            },
        ];

    const users = await User.aggregate(userPipeline);

        // Count total matching users for pagination
        const totalUsers = await User.countDocuments({
            username: { $regex: regexQuery },
            _id: { $ne: new Types.ObjectId(userId) },
        });

    const totalPages = Math.ceil(totalUsers / limitNum);

    if (users.length === 0) {
        return sendSuccess(res, {
            statusCode: StatusCodes.OK,
            msg: "No users found",
            data: {
                users: [],
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total: 0,
                    totalPages: 0,
                    hasMore: false,
                    nextPage: null,
                    prevPage: null,
                },
            },
        });
    }

    const responseData = {
        users,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total: totalUsers,
            totalPages,
            hasMore: pageNum < totalPages,
            nextPage: pageNum < totalPages ? pageNum + 1 : null,
            prevPage: pageNum > 1 ? pageNum - 1 : null,
        },
    };

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Search results fetched successfully",
        data: responseData,
    });
})
