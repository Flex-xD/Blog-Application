import { Router } from "express"
import verifyToken from "../middleware/authMiddleware";
import {
    followPopularUsersSuggestion,
    followSuggestionForUser,
    llmTrendingTopics,
    searchUsersController,
    updateProfilePicture,
} from "../controllers/socialController";
import { upload } from "../middleware/multerMiddleware";

const socialRoutes = Router();

socialRoutes.get("/follow-suggestions", verifyToken, followSuggestionForUser);
socialRoutes.get("/popular-follow-suggestions", verifyToken, followPopularUsersSuggestion);

socialRoutes.get("/search-users" , verifyToken , searchUsersController);
socialRoutes.get("/trending-topics", verifyToken, llmTrendingTopics);
socialRoutes.post("/update-profile-picture" , verifyToken ,   upload.single('profilePicture'), updateProfilePicture);

export default socialRoutes;

