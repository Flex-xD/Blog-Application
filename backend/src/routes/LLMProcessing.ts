import { Router } from "express"
import { llmBlogProcessing } from "../controllers/AIController";
import verifyToken from "../middleware/authMiddleware";
import { aiRateLimiter } from "../middleware/rateLimit";

const LLMRouter = Router();

LLMRouter.post("/ai-enhancing", verifyToken, aiRateLimiter, llmBlogProcessing);

export default LLMRouter;
