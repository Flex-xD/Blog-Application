import axios from "axios";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../lib/AppError";
import { describeAIError } from "../lib/aiError";
import { logger } from "../utils";
import Blog from "../models/blogModel";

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
