import axios from "axios";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { AppError } from "../lib/AppError";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";
import { describeAIError } from "../lib/aiError";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../lib/cloudinary";
import { logger } from "../utils";
import Blog from "../models/blogModel";
import type { IImageInfo } from "../models/blogModel";
import {
    findUserById,
    findUserFollowing,
    saveUserDocument,
} from "../repositories/userRepository";
import {
    countUsersByUsername,
    findMutualFollowSuggestions,
    findPopularUsers,
    findRandomFollowSuggestions,
    findUsersByUsername,
} from "../repositories/socialRepository";

type UserId = string | Types.ObjectId;

/**
 * Social rules, with persistence delegated to the repositories.
 *
 * Everything here either returns the data the controller should send or throws
 * an `AppError`; no Express types, so the same function can be called from a
 * test or another service.
 */

const MUTUAL_SUGGESTION_LIMIT = 5;
const RANDOM_SUGGESTION_SIZE = 10;
const POPULAR_SUGGESTION_LIMIT = 5;

export const getFollowSuggestions = async (userId: UserId) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found !");
    }

    const excludedUserIds = [...user.following, user._id];

    const [mutualSuggestions, randomSuggestions] = await Promise.all([
        findMutualFollowSuggestions({
            userId: user._id,
            excludedUserIds,
            limit: MUTUAL_SUGGESTION_LIMIT,
        }),
        findRandomFollowSuggestions({
            excludedUserIds,
            size: RANDOM_SUGGESTION_SIZE,
        }),
    ]);

    // A random suggestion can also be a mutual one. Keep the first entry so the
    // client gets each user once.
    const seen = new Set<string>();
    return [...mutualSuggestions, ...randomSuggestions].filter((user) => {
        const id = String(user._id);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
};

export const getPopularUserSuggestions = async (userId: UserId) => {
    const user = await findUserFollowing(userId);
    if (!user) {
        throw AppError.notFound("User not found !");
    }

    return findPopularUsers({
        excludedUserIds: [...user.following, user._id],
        limit: POPULAR_SUGGESTION_LIMIT,
    });
};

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

export interface TrendingTopic {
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

export const getTrendingTopics = async () => {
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
        logger.error("Error in getTrendingTopics service", {
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });

        const statusCode = axios.isAxiosError(error)
            ? StatusCodes.BAD_GATEWAY
            : StatusCodes.INTERNAL_SERVER_ERROR;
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
        const cleanContent = aiContent.replace(/```json\n?|```/g, "").trim();
        trendingTopics = JSON.parse(cleanContent);

        if (!Array.isArray(trendingTopics)) {
            throw new Error("Parsed AI response is not an array");
        }
    } catch (parseError) {
        logger.error("Failed to parse AI response", { aiContent, parseError });
        throw new AppError("Failed to parse AI response as JSON", StatusCodes.INTERNAL_SERVER_ERROR);
    }

    // Validate topic objects
    return trendingTopics.filter(
        (topic): topic is TrendingTopic =>
            topic &&
            typeof topic.name === "string" &&
            typeof topic.postCount === "number"
    );
};

export const searchUsers = async ({
    userId,
    query,
    page,
    limit,
}: {
    userId?: UserId;
    query?: string;
    page?: string;
    limit?: string;
}) => {
    if (!userId) {
        throw AppError.unauthorized("You are unauthorized!");
    }

    if (!query || query.trim() === "") {
        throw AppError.badRequest("Search query is required");
    }

    const { page: pageNum, limit: limitNum } = parsePagination({ page, limit }, { strict: true });
    const excludedUserId = new Types.ObjectId(userId);

    // Escape special characters in query for regex
    const escapedQuery = query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
    const regexQuery = new RegExp(escapedQuery, "i"); // Case-insensitive search

    // Username only: matching on email lets anyone probe which addresses are
    // registered, and the address is not returned anyway.
    const users = await findUsersByUsername({
        regex: regexQuery,
        excludedUserId,
        skip: (pageNum - 1) * limitNum,
        limit: limitNum,
    });

    if (users.length === 0) {
        return {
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
        };
    }

    const totalUsers = await countUsersByUsername({ regex: regexQuery, excludedUserId });
    const totalPages = Math.ceil(totalUsers / limitNum);

    return {
        users,
        pagination: buildPaginationMeta({
            page: pageNum,
            limit: limitNum,
            total: totalUsers,
            totalPages,
        }),
    };
};
