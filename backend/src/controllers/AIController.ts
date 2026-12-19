import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../lib/asyncHandler";
import { sendSuccess } from "../lib/response";
import { enhanceBlogContent } from "../services/aiService";

export const llmBlogProcessing = asyncHandler(async (req, res) => {
    const responseData = await enhanceBlogContent(req.body);

    return sendSuccess(res, {
        statusCode: StatusCodes.OK,
        msg: "Blog content enhanced successfully",
        data: responseData,
    });
});
