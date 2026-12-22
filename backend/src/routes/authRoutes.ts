import { Router } from "express";
import { loginController, logoutController, registerController } from "../controllers/authController";
import { authRateLimiter } from "../middleware/rateLimit";

const authRouter = Router();

authRouter.post("/register", authRateLimiter, registerController);
authRouter.post("/login", authRateLimiter, loginController);
authRouter.post("/logout", logoutController);

export default authRouter;
