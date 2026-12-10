import { Router } from "express"
import verifyToken from "../middleware/authMiddleware";
import {
    followPopularUsersSuggestion,
    followSuggestionForUser,
    llmTrendingTopics,
    searchUsersController,
    updateProfilePicture,
} from "../controllers/socialController";
import { commentOnBlog, likeOnBlog, unlikeBlog } from "../controllers/blog";
import { upload } from "../middleware/multerMiddleware";

const socialRoutes = Router();

socialRoutes.get("/follow-suggestions", verifyToken, followSuggestionForUser);
socialRoutes.get("/popular-follow-suggestions", verifyToken, followPopularUsersSuggestion);

// ? LIKE , UNLIKE BLOG
socialRoutes.post("/:blogToBeLikedId/like", verifyToken, likeOnBlog);
socialRoutes.get("/search-users" , verifyToken , searchUsersController);
socialRoutes.get("/trending-topics", verifyToken, llmTrendingTopics);

socialRoutes.post("/:blogToUnlikeId/unlike", verifyToken, unlikeBlog);
socialRoutes.post("/:blogId/comment" , verifyToken ,  commentOnBlog);
socialRoutes.post("/update-profile-picture" , verifyToken ,   upload.single('profilePicture'), updateProfilePicture);

export default socialRoutes;

